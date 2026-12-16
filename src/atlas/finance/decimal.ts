// Subtract the displayed decimal numbers as scaled integers to avoid artefacts such as 0.3 - 0.1.
function parts(n: number) {
  const [mantissa, e] = String(n).split('e')
  const [whole, fraction = ''] = mantissa.split('.')
  return { digits: BigInt(whole + fraction), scale: fraction.length - Number(e || 0) }
}
export function delta(x: number, y: number) {
  const a = parts(x),
    b = parts(y),
    scale = Math.max(0, a.scale, b.scale)
  const n = a.digits * 10n ** BigInt(scale - a.scale) - b.digits * 10n ** BigInt(scale - b.scale)
  const str = String(n < 0n ? -n : n).padStart(scale + 1, '0')
  const decimal = scale ? str.slice(-scale).replace(/0+$/, '') : ''
  return (
    (n > 0n ? '+' : n < 0n ? '−' : '') + str.slice(0, str.length - scale) + (decimal ? '.' + decimal : '')
  )
}
