import { api } from './client.js'

/** 서버의 배송지를 화면이 쓰는 이름으로 바꾼다 (주문서도 같이 쓴다) */
export const toAddress = (a) => ({
  addressId: a.addressId, label: a.addressName, recipient: a.recipientName, phone: a.recipientPhone,
  postalCode: a.postalCode, address: a.address, detailAddress: a.detailAddress ?? '', isDefault: a.isDefault,
})
// 빈 상세 주소("")도 보내야 서버가 지운다
const toBody = (a) => ({
  addressName: a.label, recipientName: a.recipient, recipientPhone: a.phone,
  postalCode: a.postalCode.trim(), address: a.address, detailAddress: a.detailAddress,
})

/** F-MYP-06 내 배송지 목록. 기본 배송지 먼저, 그다음 최근 등록 순 */
export const fetchAddresses = async (_query, options) => (await api.get('/addresses', options)).map(toAddress)

/** addressId가 있으면 수정, 없으면 등록. 기본 지정은 등록할 때만 같이 보낼 수 있어서 수정은 따로 한 번 더 부른다 */
export async function saveAddress(address, wasDefault) {
  if (!address.addressId) {
    await api.post('/addresses', { ...toBody(address), isDefault: address.isDefault })
    return
  }
  await api.patch(`/addresses/${address.addressId}`, toBody(address))
  if (address.isDefault && !wasDefault) await setDefaultAddress(address.addressId)
}

/** 기본 배송지를 지우면 서버가 남은 것 중 가장 최근 배송지를 기본으로 바꾼다 */
export const deleteAddress = (addressId) => api.delete(`/addresses/${addressId}`)
export const setDefaultAddress = (addressId) => api.put(`/addresses/${addressId}/default`)
