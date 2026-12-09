// 회원 정보 입력 규칙 (F-MEM-02 가입 · F-MYP-02 수정 공통).
// 닉네임은 중복 불가(서버가 최종 확인, 409), 휴대전화는 형식만 검사하고 중복을 허용한다. 이메일은 중복 허용.
export const NICKNAME_MIN = 2
export const NICKNAME_MAX = 12
const takenNicknames = ['관리자', '운영자'] // 서버 중복 검사 전 화면 확인용 예시

export function validateProfile(v) {
  const e = {}
  const nickname = v.nickname.trim()
  if (!v.name.trim()) e.name = '이름을 입력해 주세요.'
  if (!nickname) e.nickname = '닉네임을 입력해 주세요.'
  else if (nickname.length < NICKNAME_MIN || nickname.length > NICKNAME_MAX) e.nickname = `닉네임은 ${NICKNAME_MIN}~${NICKNAME_MAX}자로 입력해 주세요.`
  else if (takenNicknames.includes(nickname)) e.nickname = '이미 쓰고 있는 닉네임이에요.'
  if (!v.email.trim()) e.email = '이메일을 입력해 주세요.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = '이메일 형식을 확인해 주세요.'
  if (!v.phone.trim()) e.phone = '휴대전화 번호를 입력해 주세요.'
  else if (!/^01[016789]-?\d{3,4}-?\d{4}$/.test(v.phone)) e.phone = '휴대전화 번호 형식을 확인해 주세요. 예) 010-1234-5678'
  if (!v.birthDate) e.birthDate = '생년월일을 입력해 주세요.'
  else if (v.birthDate > new Date().toLocaleDateString('sv-SE')) e.birthDate = '생년월일을 확인해 주세요.'
  return e
}
