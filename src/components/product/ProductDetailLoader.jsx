import { useEffect, useState } from 'react'
import { isBackendOff } from '../../api/client.js'
import { fetchProduct } from '../../api/productApi.js'
import { Empty } from '../common/Empty.jsx'
import { ProductDetail } from './ProductDetail.jsx'
import { getSampleDetail } from '../../data/sampleProductDetail.js'
import { findSampleByNo } from '../../data/sampleProducts.js'

const fromSample = (id) => {
  const d = id && getSampleDetail(id)
  return d ? { ...d, sampleId: d.id } : null
}

// 실제 상품에 아직 샘플인 기능을 이어 줄 샘플 id를 붙인다. 이름까지 같아야 같은 상품으로 본다.
async function loadProduct(productId, signal) {
  const product = await fetchProduct(productId, { signal })
  const sample = findSampleByNo(productId)
  return { ...product, sampleId: sample?.name === product.name ? sample.id : null }
}

export function ProductDetailLoader({ productId }) {
  const isNumber = /^\d+$/.test(productId)
  // 숫자가 아닌 주소는 관리자 샘플에서 새로 만든 상품이다
  const [state, setState] = useState(() => (isNumber ? { status: 'loading' } : { status: 'ready', product: fromSample(productId) }))
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!isNumber) return undefined
    const controller = new AbortController()
    loadProduct(productId, controller.signal)
      .then((product) => setState({ status: 'ready', product }))
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error.status === 404) setState({ status: 'ready', product: null })
        else if (isBackendOff(error)) setState({ status: 'ready', product: fromSample(findSampleByNo(productId)?.id), offline: true })
        else setState({ status: 'error' })
      })
    return () => controller.abort()
  }, [productId, isNumber, attempt])

  if (state.status === 'loading') return <div className="cart-page pd-page"><p className="muted pd-loading" role="status">상품을 불러오는 중이에요…</p></div>
  if (state.status === 'error') {
    return (
      <div className="cart-page">
        <Empty title="상품을 불러오지 못했어요" desc="잠시 후 다시 시도해 주세요.">
          <button type="button" className="btn secondary" onClick={() => { setState({ status: 'loading' }); setAttempt((n) => n + 1) }}>다시 시도</button>
        </Empty>
      </div>
    )
  }
  return <ProductDetail product={state.product} offline={state.offline} />
}
