import type { Panel, Point } from './data'
import { delta } from './decimal'
import { headers } from './schema'

export function loanRate(balance: number, added: number) {
  if (balance <= 0) return null
  const percent = (added / balance) * 100
  return { percent, precise: percent.toFixed(2), integer: percent.toFixed(0) }
}
export const fmt = (n: number) => (Number.isInteger(n) ? n.toLocaleString('en-US') : String(n))
export function columnKeys(panel: Panel, i: number) {
  if (panel.excel) {
    const start = panel.id === 'traffic' ? 1 : panel.id === 'balances' ? 3 : 6
    return [
      panel.id === 'balances' ? 'Excel 行号' : headers[0],
      ...headers.slice(start, start + panel.columns.length),
    ]
  }
  return {
    traffic: ['dateList', 'numList', 'numList2'],
    clients: ['课件分组', ['totalNum', 'onlineNum', 'offlineNum', 'alarmNum'][i]],
    trades: ['课件分类', ['onlineNum', 'offlineNum', 'alarmNum'][i]],
    loans: ['category', 'barData', 'lineData', 'rateData（计算）'],
    radar: ['dateList', 'numList', 'numList2'],
    products: ['name', 'value'],
    balances: ['序号', 'gatewayno', 'createTime', 'provinceName'],
    cash: ['createtime', 'gatewayno', 'terminalno', 'provinceName', 'alertdetail'],
  }[panel.id]
}
export const sourceType = (p: Panel) =>
  p.excel ? '首表导入' : p.id === 'traffic' ? '随机模拟' : p.id === 'cash' ? '模拟记录' : '课件样本'
export const rowName = (p: Panel, x: Point) =>
  p.id === 'balances'
    ? '第 ' + x.line + ' 行'
    : p.id === 'cash'
      ? x.key + ' · #' + x.line
      : p.id === 'loans'
        ? Number(x.key.slice(5)) + ' 月'
        : x.key
export function maxIndex(points: Point[], key = 0) {
  return points.reduce((best, x, i) => (x.values[key] > points[best].values[key] ? i : best), 0)
}
export function initialPair(p: Panel, index?: number): [number, number] {
  const items = p.points,
    n = items.length
  const last =
    index ??
    (p.id === 'radar'
      ? maxIndex(items.map((x) => ({ ...x, values: [x.values[1] - x.values[0]] })))
      : p.id === 'trades' || p.id === 'balances'
        ? 0
        : p.id === 'traffic' || p.id === 'products' || p.id === 'clients'
          ? maxIndex(items)
          : n - 1)
  const first =
    p.id === 'traffic' && last === 0 && items.length > 1
      ? 1
      : p.id === 'products'
        ? items.reduce((j, x, i) => (x.values[0] < items[j].values[0] ? i : j), 0)
        : Math.max(0, last - 1)
  return [first === last ? Math.min(n - 1, last + 1) : first, last]
}
export function study(p: Panel, pair: [number, number], key: number) {
  const [i, j] = pair,
    a = p.points[i],
    b = p.points[j],
    x = a.values[key],
    y = b.values[key],
    one = i === j
  const name = (r: Point) => rowName(p, r),
    change = delta(y, x)
  const vs = one ? name(b) : name(a) + ' → ' + name(b)
  const compared = one ? '只有一条，不能比较变化。' : vs + '，后选减先选为 ' + change + '。'
  const total = p.points.reduce((n, x) => n + x.values[0], 0)
  const basic = {
    rows: one ? [j] : [i, j],
    fields: [key],
    unit: p.unit,
    number: fmt(y),
    sub: name(b),
    calc: one ? fmt(y) : fmt(y) + ' − ' + fmt(x) + ' = ' + change,
    conclusion: compared,
  }
  switch (p.id) {
    case 'loans': {
      const before = loanRate(a.values[0], a.values[1])!,
        after = loanRate(b.values[0], b.values[1])!
      const equal = after.integer === before.integer
      const diff = after.percent - before.percent
      return {
        ...basic,
        fields: [0, 1],
        number: after.integer + '%',
        unit: '课件新增占比',
        sub: vs,
        question:
          equal && a.values[1] !== b.values[1]
            ? (b.values[1] > a.values[1]
                ? '新增放款更多了，占比怎么还是 '
                : '新增放款少了，占比怎么还是 ') +
              after.integer +
              '%？'
            : '新增放款占余额的比例怎么变了？',
        calc: '新增放款 ÷ 贷款余额 × 100，四舍五入到整数。',
        conclusion:
          '新增放款 ' +
          delta(b.values[1], a.values[1]) +
          '，贷款余额 ' +
          delta(b.values[0], a.values[0]) +
          '。取整前相差约 ' +
          Math.abs(diff).toFixed(2) +
          ' 个百分点，' +
          (equal
            ? '取整后都是 ' + after.integer + '%。'
            : '显示值从 ' + before.integer + '% 变为 ' + after.integer + '%。'),
        note: '课件以当月余额作分母，金额单位待核。',
      }
    }
    case 'traffic': {
      const peak = maxIndex(p.points, key)
      return {
        ...basic,
        rows: [...new Set([...basic.rows, peak])],
        question: p.columns[key] + ' 在哪条记录达到峰值？',
        number: fmt(p.points[peak].values[key]),
        unit: p.columns[key] + ' 峰值',
        sub: name(p.points[peak]),
        note: '按表中顺序连线。两列的业务含义、单位待核，不能推断客流量。',
        conclusion: '第 ' + p.points[peak].line + ' 行达到本列最大值。' + compared,
      }
    }
    case 'clients':
      return {
        ...basic,
        question: '四类客户能直接相加吗？',
        unit: '群体记录值',
        note: '未说明客户是否跨组，也未提供客户总数。',
        conclusion: compared + '分组可能重叠，只比较各组大小，不能据此计算总人数。',
      }
    case 'trades':
      return {
        ...basic,
        rows: [1, 2, 0],
        number: ((100 * y) / total).toFixed(2) + '%',
        unit: b.key + '占比',
        question: '对公的数值是怎么来的？',
        sub: '三项合计 ' + fmt(total),
        calc:
          fmt(total) +
          ' − ' +
          fmt(p.points[1].values[0]) +
          ' − ' +
          fmt(p.points[2].values[0]) +
          ' = ' +
          fmt(p.points[0].values[0]),
        conclusion:
          b.key +
          ' ' +
          fmt(y) +
          ' ÷ ' +
          fmt(total) +
          ' ≈ ' +
          ((100 * y) / total).toFixed(2) +
          '%。对公由课件总量扣除另两项得到。',
        note: '课件把金额和笔数混用，份额只表示三项之间的数值关系。',
      }
    case 'radar':
      return {
        ...basic,
        rows: [j],
        fields: [0, 1],
        number: delta(b.values[1], b.values[0]),
        unit: b.key + ' · 两年差值',
        sub: '2024 → 2025',
        question: '哪个维度的增量最大？',
        calc: fmt(b.values[1]) + ' − ' + fmt(b.values[0]) + ' = ' + delta(b.values[1], b.values[0]),
        conclusion:
          '增量最大的是' +
          p.points[initialPair(p)[1]].key +
          '。' +
          b.key +
          '从 ' +
          b.values[0] +
          ' 变到 ' +
          b.values[1] +
          '。',
        note: '六项共用一个尺度，权重和评分方法未知，不能合成总分。',
      }
    case 'products':
      return {
        ...basic,
        unit: '户均余额 · 万元',
        question: '两款产品的户均余额差多少？',
        conclusion: vs + '，相差 ' + fmt(Math.abs(y - x)) + ' 万元。',
        note: '按户均余额排序，保留源序号。没有户数和贷款总额，不能反推规模。',
      }
    case 'balances': {
      const [end, start, given] = b.values,
        net = delta(end, start),
        same = net === delta(given, 0)
      return {
        ...basic,
        rows: [j],
        fields: [0, 1, 2],
        number: same ? '相符' : '有差异',
        unit: '净增加额核对',
        question: '期末减期初，等于给定的净增加额吗？',
        calc: fmt(end) + ' − ' + fmt(start) + ' = ' + net,
        conclusion:
          '计算差额 ' +
          net +
          '，给定净增加额 ' +
          fmt(given) +
          '，两者' +
          (same ? '一致。' : '不同。请核对原表口径。'),
        note: '只做算术核对，保留三个原始字段。',
      }
    }
    case 'cash':
      return {
        ...basic,
        unit: p.columns[key],
        sub: '第 ' + b.line + ' 行',
        question: '这笔小计能从其他列算出来吗？',
        conclusion:
          '流入小计由源表直接给出。' +
          (one ? '只有一行。' : '所选两行的「' + p.columns[key] + '」相差（后选减先选）' + change + '。'),
        note: '各列收支性质不同。按源行比较同一列，同日记录也分别保留。',
      }
  }
}
