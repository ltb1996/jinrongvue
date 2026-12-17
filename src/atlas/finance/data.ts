import endpoints from '@/mock/mock-index'

import { headers, type Snapshot } from './schema'
export type Point = { line: number; key: string; values: number[] }
export interface Panel {
  id: 'traffic' | 'clients' | 'trades' | 'loans' | 'radar' | 'products' | 'balances' | 'cash'
  title: string
  dimension: string
  columns: string[]
  source: string
  unit: string
  detail: string
  points: Point[]
  excel?: boolean
}

// Use the original local response factories, without intercepting the application's requests.
export function sample<T>(name: string): T {
  const item = endpoints.find((it) => it.url === '/bigscreen/' + name)
  if (!item) throw Error('未找到课程样本 ' + name)
  const response = (item.response as () => { success: boolean; data: T })()
  if (!response.success) throw Error('课程样本未就绪 ' + name)
  return response.data
}
const make = (keys: string[], ...columns: number[][]): Point[] =>
  keys.map((key, i) => ({ key, line: i + 1, values: columns.map((c) => c[i]) }))
type Series = { dateList: string[]; numList: number[]; numList2: number[] }
type Cash = {
  gatewayno: number
  createTime: string
  provinceName: string
  createtime: string
  terminalno: string
  alertdetail: string
}
export function samples(): Panel[] {
  const flow = sample<Series>('alarmNum')
  const clients = sample<Record<string, number>>('countDeviceNum')
  const trades = sample<Record<string, number>>('countUserNum')
  const loans = sample<{ category: string[]; barData: number[]; lineData: number[]; rateData: string[] }>(
    'installationPlan',
  )
  const radar = sample<Series>('righttopdatanew')
  const products = sample<{ name: string; value: number }[]>('ranking')
  const balances = sample<{ list: Cash[] }>('leftBottom')
  const cash = sample<{ list: Cash[] }>('rightBottom')
  const unit = '单位待核'
  return [
    {
      id: 'traffic',
      title: '流量样本对照',
      dimension: '日期',
      columns: ['序列 A', '序列 B'],
      source: 'alarmNum',
      unit,
      detail: '序列 A 取 numList，序列 B 取 numList2。按原顺序显示两列课堂随机数，刷新时重新生成。业务含义、采样频率和单位待核。',
      points: make(flow.dateList, flow.numList, flow.numList2),
    },
    {
      id: 'clients',
      title: '客户群体比较',
      dimension: '客户群',
      columns: ['原值'],
      source: 'countDeviceNum',
      unit,
      detail: '依次取 totalNum、onlineNum、offlineNum、alarmNum。分组可能重叠，不相加或换算占比。',
      points: make(
        ['高净值', '普通个人', '私人银行', '年轻客群'],
        [clients.totalNum, clients.onlineNum, clients.offlineNum, clients.alarmNum],
      ),
    },
    {
      id: 'trades',
      title: '交易分类构成',
      dimension: '交易类型',
      columns: ['原值'],
      source: 'countUserNum',
      unit: '金额或笔数待核',
      detail: `原图标题称金额，指标标为交易数。总量 totalNum 为 ${trades.totalNum}。对公取 totalNum − offlineNum − alarmNum。占比以三项之和为分母。`,
      points: make(['对公', '零售', '金融市场'], [trades.onlineNum, trades.offlineNum, trades.alarmNum]),
    },
    {
      id: 'loans',
      title: '放款情况统计',
      dimension: '月份',
      columns: ['贷款余额', '新增放款', '新增占比 (%)'],
      source: 'installationPlan',
      unit: '金额单位待核 / %',
      detail: '课件新增占比按新增放款 ÷ 贷款余额换算为百分比，四舍五入至整数。此处不能推断偿还额。',
      points: make(loans.category, loans.barData, loans.lineData, loans.rateData.map(Number)),
    },
    {
      id: 'radar',
      title: '金融科技发展能力',
      dimension: '维度',
      columns: ['2024 年', '2025 年'],
      source: 'righttopdatanew',
      unit,
      detail: '六个维度均按两年共同最大值设轴。未定义权重、评分方法或总分。',
      points: make(radar.dateList, radar.numList, radar.numList2),
    },
    {
      id: 'products',
      title: '产品户均贷款余额',
      dimension: '产品',
      columns: ['户均余额'],
      source: 'ranking',
      unit: '万元',
      detail: '按课件原顺序显示，条长相对本组最大值。未提供户数或总余额。',
      points: make(
        products.map((p) => p.name),
        products.map((p) => p.value),
      ),
    },
    {
      id: 'balances',
      title: '现金及等价物余额',
      dimension: '序号',
      columns: ['期末余额', '期初余额', '净增加额'],
      source: 'leftBottom',
      unit,
      detail:
        '数据统计图 · 依次取 gatewayno、createTime、provinceName。净增加额为给定字段，未按期末减期初重算。',
      points: balances.list.map((r, i) => ({
        line: i + 1,
        key: String(i + 1),
        values: [r.gatewayno, +r.createTime, +r.provinceName],
      })),
    },
    {
      id: 'cash',
      title: '经营活动现金',
      dimension: '日期',
      columns: ['与经营有关的现金', '购买商品等现金', '支付的各项税费', '经营活动现金流入小计'],
      source: 'rightBottom',
      unit,
      detail:
        '数据统计图 · 依次取 gatewayno、terminalno、provinceName、alertdetail。现金流入小计直接取源值。',
      points: cash.list.map((r, i) => ({
        line: i + 1,
        key: r.createtime,
        values: [r.gatewayno, +r.terminalno, +r.provinceName, +r.alertdetail],
      })),
    },
  ]
}
export function apply(base: Panel[], sheet: Snapshot | null): Panel[] {
  if (!sheet) return base
  return base.map((p) => {
    const flow = p.id === 'traffic',
      balance = p.id === 'balances'
    if (!flow && !balance && p.id !== 'cash') return p
    const indices = flow ? [0, 2] : balance ? [2, 5] : [5, 9]
    const rows = flow ? sheet.rows.slice(0, 6) : sheet.rows
    const detail = flow
      ? '按首表原序取前六条有效记录，日期取 createtime。序列 A 取 numone，序列 B 取 numtwo。'
      : balance
        ? '保留全部源行，不重算净增加额。'
        : '保留所有记录。日期取 createtime，小计沿用源值。'
    return {
      ...p,
      excel: true,
      source: sheet.file + ' / ' + sheet.sheet,
      detail: detail + ' 数值取 ' + headers.slice(indices[0] + 1, indices[1] + 1).join('、') + '。',
      points: rows.map((r) => ({
        line: r.line,
        key: balance ? String(r.line) : r.date,
        values: r.values.slice(...indices),
      })),
    }
  })
}
