// 카카오(다음) 우편번호 서비스 (F-MYP-06, F-ORD-02). 키 없이 쓰는 무료 서비스다 — https://postcode.map.kakao.com/guide
const SCRIPT = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js'
let loading = null

/** 주소 검색 스크립트를 처음 쓸 때 한 번만 불러온다. 실패하면 다음에 다시 시도할 수 있다 */
export function loadPostcode() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      loading = null
      script.remove()
      reject(new Error('주소 검색을 불러오지 못했어요.'))
    }
    script.src = SCRIPT
    script.onload = () => (window.kakao?.Postcode ? resolve(window.kakao.Postcode) : fail())
    script.onerror = fail
    document.head.append(script)
  })
  return loading
}

/** 고른 검색 결과 → { postalCode, address }. 도로명 주소에는 동·건물 이름을 괄호로 붙인다 */
export function toAddress(data) {
  if (data.userSelectedType === 'J') return { postalCode: data.zonecode, address: data.jibunAddress || data.autoJibunAddress || data.address }
  const extra = [/[동로가]$/.test(data.bname ?? '') && data.bname, data.apartment === 'Y' && data.buildingName].filter(Boolean).join(', ')
  return { postalCode: data.zonecode, address: (data.roadAddress || data.address) + (extra && ` (${extra})`) }
}
