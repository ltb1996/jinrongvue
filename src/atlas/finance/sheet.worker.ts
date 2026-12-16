import * as XLSX from 'xlsx'
import { unzipSync } from 'fflate'
import { headers, type RecordRow } from './schema'

function date(value: unknown, epoch: boolean) {
  if (typeof value === 'number') {
    const parsed = XLSX.SSF.parse_date_code(value, { date1904: epoch })
    if (!parsed || parsed.d === 0 || (!epoch && Math.floor(value) === 60)) throw Error('日期序号无效')
    return [parsed.y, parsed.m, parsed.d].map((n) => String(n).padStart(2, '0')).join('-')
  }
  const parts =
    typeof value === 'string' &&
    /^(\d{4})[-/](\d\d?)[-/](\d\d?)(?:[ T](?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?Z?)?$/.exec(
      value.trim(),
    )
  if (!parts) throw Error('请用年-月-日或 Excel 日期')
  const [y, m, d] = parts.slice(1).map(Number),
    check = new Date(Date.UTC(y, m - 1, d))
  if (y < 1900 || m < 1 || m > 12 || d < 1 || check.getUTCMonth() !== m - 1) throw Error('日期不存在')
  return check.toISOString().slice(0, 10)
}
function number(v: unknown) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (
    typeof v === 'string' &&
    /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v.trim()) &&
    Number.isFinite(Number(v)) &&
    v
      .trim()
      .replace(/^[+\-0.]*/, '')
      .replace('.', '').length <= 15
  )
    return Number(v)
  throw Error('需要有效数值，请检查空值、文本或超长数字')
}
let issue: { line: number; field: string } | undefined
function parse(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer)
  if (bytes[0] === 80 && bytes[1] === 75) {
    let total = 0,
      files = 0
    unzipSync(bytes, {
      filter: (file) => {
        total += file.originalSize
        if (++files > 500 || total > 32 * 1024 * 1024) throw Error('解压后文件过大或分卷过多')
        return false
      },
    })
  } else if (![208, 207, 17, 224, 161, 177, 26, 225].every((v, i) => v === bytes[i]))
    throw Error('请使用真正的 Excel 工作簿，文件已损坏或格式不符。')
  const book = XLSX.read(buffer, { type: 'array', sheets: 0, sheetRows: 10002, cellFormula: true })
  const sheet = book.SheetNames[0],
    ws = book.Sheets[sheet]
  if (!ws?.['!ref']) throw Error('首张表为空，请检查工作表顺序。')
  const range = XLSX.utils.decode_range(ws['!fullref'] || ws['!ref'])
  if (range.e.r > 10000 || range.e.c >= 100) throw Error('最多导入 10000 行数据、100 列。')
  const cell = (r: number, c: number): XLSX.CellObject | undefined =>
    ws[XLSX.utils.encode_cell({ r, c })]
  self.postMessage({ phase: 1 })
  const keys = Array.from({ length: range.e.c + 1 }, (_, c) => cell(0, c)?.v)
  const missing = headers.filter((k) => !keys.includes(k))
  if (missing.length) issue = { line: 1, field: missing[0] }
  if (missing.length) throw Error('首行缺少字段 ' + missing.join('、'))
  const duplicate = headers.find((h) => keys.indexOf(h) !== keys.lastIndexOf(h))
  if (duplicate) {
    issue = { line: 1, field: duplicate }
    throw Error('首行有重复字段 ' + duplicate)
  }
  const indexes = headers.map((h) => keys.indexOf(h))
  self.postMessage({ phase: 2 })
  const rows: RecordRow[] = []
  for (let i = 1; i <= range.e.r; i++) {
    if (keys.every((_, c) => cell(i, c)?.v == null && !cell(i, c)?.f)) continue
    const raw: (string | number)[] = [],
      values: number[] = []
    let day = ''
    indexes.forEach((c, n) => {
      const entry = cell(i, c)
      try {
        if (entry?.f || entry?.t === 'e') throw Error('请将公式或错误单元格替换为值')
        const v = entry?.v
        if (typeof v !== 'number' && typeof v !== 'string') throw Error('单元格为空或类型有误')
        if (n === 0) day = date(v, !!book.Workbook?.WBProps?.date1904)
        else values.push(number(v))
        raw.push(v)
      } catch (e) {
        issue = { line: i + 1, field: headers[n] }
        throw Error(
          '第 ' + (i + 1) + ' 行 · ' + headers[n] + '　' + (e instanceof Error ? e.message : '格式错误'),
        )
      }
    })
    rows.push({ line: i + 1, date: day, values, raw })
  }
  if (!rows.length) throw Error('首表没有数据行。')
  return { sheet, rows }
}
self.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
  try {
    issue = undefined
    self.postMessage(parse(data))
  } catch (e) {
    self.postMessage({
      issue,
      error:
        e instanceof Error && /[\u4e00-\u9fff]/.test(e.message)
          ? e.message.slice(0, 260)
          : '工作簿损坏、加密或格式不受支持。',
    })
  }
}
