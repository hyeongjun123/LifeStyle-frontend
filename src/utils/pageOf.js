/** 주소의 ?page= 값. 없거나 잘못된 값이면 1 */
export const pageOf = (params) => (/^[1-9]\d{0,5}$/.test(params.get('page') ?? '') ? Number(params.get('page')) : 1)
