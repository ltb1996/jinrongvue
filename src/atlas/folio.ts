import { samples, apply } from './finance/data'
import { loanRate } from './finance/analysis'

// Use the same source factories and column mapping as the terminal. No workbook is opened here.
const base = samples()
const loans = base.find((p) => p.id === 'loans')!.points
const pair = ['2024-08', '2024-09'].map((date) => loans.find((p) => p.key === date)!)
const paths = apply(base, { file: '', sheet: '', rows: [] })
const names = ['流量', '客户', '交易', '放款', '科技', '产品', '余额', '经营']
export function lesson(i: number, alt: boolean) {
  const record = pair[+alt]
  const [balance, added] = record.values
  const rates = pair.map((r) => loanRate(r.values[0], r.values[1])!)
  const scale = alt ? 40 : 20
  const values = loans.map((r) => r.values[1])
  const n = values[values.length - 1]
  const connected = paths.map((p) => !!p.excel && alt)
  const diff = (rates[1].percent - rates[0].percent).toFixed(2)
  const zoom = rates.map((r) => (alt ? (Number(r.precise) - 48) * 100 : Number(r.integer)))
  const labels = [
    [
      record.key + '　/　课件原值 · 金额单位待核',
      added + ' ÷ ' + balance,
      '新增放款 / 贷款余额',
      alt ? '换到八月' : '换到九月',
    ],
    [
      alt ? '局部刻度　48% — 49%' : '完整刻度　0% — 100%',
      '8月 ' +
        (alt ? rates[0].precise : rates[0].integer) +
        '%　9月 ' +
        (alt ? rates[1].precise : rates[1].integer) +
        '%',
      alt ? '九月高出约 ' + diff + ' 个百分点' : '取整前相差约 ' + diff + ' 个百分点',
      alt ? '还原整数' : '放大差异',
    ],
    [
      '来源模拟　/　工作簿首表',
      connected.filter(Boolean).length + ' / ' + paths.length,
      alt ? names.filter((_, k) => connected[k]).join('、') + '改读首表' : '当前八项都来自课堂样本',
      alt ? '撤回演示' : '模拟导入',
    ],
    [
      '2024-04 — 09　/　新增放款',
      n + ' ÷ ' + scale + ' = ' + ((n / scale) * 100).toFixed(1).replace(/\.0$/, '') + '%',
      '九月柱高占整个量程的比例',
      alt ? '上限改回 20' : '上限改为 40',
    ],
  ][i]
  return {
    i,
    alt,
    labels,
    balance,
    added,
    values,
    scale,
    zoom,
    connected,
    names,
    legend: [
      ['内圈 · 新增 ' + added, '外圈 · 余额 ' + balance],
      pair.map((r, k) => (k ? '九月' : '八月') + '　' + r.values[1] + ' ÷ ' + r.values[0]),
      names,
      values.map((v, j) => j + 4 + '月 ' + v),
    ][i],
  }
}
export type Lesson = ReturnType<typeof lesson>
