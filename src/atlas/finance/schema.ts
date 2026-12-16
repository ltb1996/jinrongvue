export const headers = [
  'createtime',
  'numone',
  'numtwo',
  'leftnumone',
  'leftnumtwo',
  'leftnumthree',
  'gatewayno',
  'terminalno',
  'provinceName',
  'alertdetail',
] as const
export type RecordRow = { line: number; date: string; values: number[]; raw: (number | string)[] }
export interface Snapshot {
  file: string
  sheet: string
  rows: RecordRow[]
}
