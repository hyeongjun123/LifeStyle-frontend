const wonFormat = new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW' })
export const won = (n) => wonFormat.format(n)
export const formatDate = (iso) => iso.replaceAll('-', '. ')

export const materialText = (product) => product.materials.map(([n, ratio]) => (ratio ? `${n} ${ratio}%` : n)).join(', ')
