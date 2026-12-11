import { api } from './client.js'

export const providerLabel = { KAKAO: '카카오', GOOGLE: '구글' }

/** 화면의 입력칸은 빈 값이 ''이라서 서버의 null을 바꾼다 */
const toInfo = (m) => ({
  email: m.email ?? '', name: m.name ?? '', nickname: m.nickname ?? '', phone: m.phone ?? '', birthDate: m.birthDate ?? '',
  marketingAgreed: m.marketingAgreed, provider: m.provider, joinedAt: m.joinedAt.slice(0, 10),
})

/** F-MYP-01 내 정보. 연동 계정이 없으면 provider가 null */
export const fetchMyInfo = async (_query, options) => toInfo(await api.get('/members/me', options))

/** F-MYP-02 내 정보 수정. 소셜 계정은 바꿀 수 없다. 닉네임이 겹치면 409 */
export const updateMyInfo = async ({ email, name, nickname, phone, birthDate, marketingAgreed }) =>
  toInfo(await api.patch('/members/me', { email, name, nickname, phone, birthDate, marketingAgreed }))

/** F-MYP-05 탈퇴. 진행 중인 주문이 있거나 관리자면 409. 성공하면 서버가 로그인도 끝낸다 */
export const withdrawMember = () => api.delete('/members/me')
