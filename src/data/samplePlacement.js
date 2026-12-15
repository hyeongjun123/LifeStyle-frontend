// 가구 배치(F-03/F-04) 샘플. 서버 응답(GET /api/placements/products)을 상품별로 묶은 모양과 같다.
// 샘플에는 배치 이미지가 따로 없어서 대표 사진을 쓰고, 보이는 가구는 모두 배치해 볼 수 있다고 본다.
import { toSizeCheck } from '../api/placementApi.js'
import { getSampleDetail } from './sampleProductDetail.js'
import { productPath, sampleProducts } from './sampleProducts.js'

export const SPACE_MAX_MM = 100000

const toPlacementProduct = (d) => {
  const options = d.options.map((o) => ({
    optionId: o.optionId, label: o.label, price: d.price + o.extraPrice, soldOut: d.soldOut || o.stock <= 0,
    widthMm: o.widthMm, depthMm: o.depthMm, heightMm: o.heightMm, imageUrl: d.imageUrl, modelUrl: null,
    sample: { productId: d.id, option: o.label, extraPrice: o.extraPrice, stock: o.stock }, // 샘플 장바구니에 담을 때
  }))
  return {
    id: d.id, productNo: d.productNo, detailPath: productPath(d), name: d.name, brand: d.brand, type: d.type, imageUrl: d.imageUrl, options,
    price: Math.min(...options.map((o) => o.price)), soldOut: options.every((o) => o.soldOut),
  }
}

export const samplePlacementCatalog = () => sampleProducts
  .filter((p) => p.category === 'furniture' && !p.hidden)
  .map((p) => getSampleDetail(p.id))
  .filter(Boolean)
  .map(toPlacementProduct)

// 상품 상세에서는 DB 상품 번호로, 고르기 목록에서는 샘플 id로 들어온다
export const samplePlacementProduct = ({ productId }) => samplePlacementCatalog()
  .find((p) => String(p.id) === String(productId) || String(p.productNo) === String(productId)) ?? null

// 서버와 같은 규칙: 공간 - 가구가 모두 0 이상이면 FIT, 하나라도 음수면 OVER, 규격이 없으면 UNKNOWN
export function sampleSizeCheck({ optionId, space }) {
  const option = samplePlacementCatalog().flatMap((p) => p.options).find((o) => o.optionId === optionId)
  if (!option?.widthMm) return Promise.resolve(toSizeCheck({ result: 'UNKNOWN' }))
  const margin = (key, size) => Number(space[key]) - size
  const r = {
    furnitureWidth: option.widthMm, furnitureDepth: option.depthMm, furnitureHeight: option.heightMm,
    widthMargin: margin('width', option.widthMm), depthMargin: margin('depth', option.depthMm), heightMargin: margin('height', option.heightMm),
  }
  const fits = r.widthMargin >= 0 && r.depthMargin >= 0 && r.heightMargin >= 0
  return Promise.resolve(toSizeCheck({ ...r, result: fits ? 'FIT' : 'OVER' }))
}
