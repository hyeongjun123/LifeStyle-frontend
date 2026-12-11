import { describe, expect, it } from 'vitest'
import { profileFailure, validateProfile } from './profileRules.js'

// 모두 올바른 값. 각 테스트에서 확인할 값 하나만 바꿔 쓴다.
const valid = {
  name: '홍길동', nickname: '길동이', email: 'a@example.com', phone: '010-1234-5678', birthDate: '1995-01-01',
}
const errorsOf = (changes) => validateProfile({ ...valid, ...changes })

describe('회원 정보 입력 검사', () => {
  it('모두 올바르면 오류가 없다', () => {
    expect(validateProfile(valid)).toEqual({})
  })

  it('모두 비우면 칸마다 오류가 나온다', () => {
    const errors = errorsOf({ name: '', nickname: '', email: '', phone: '', birthDate: '' })
    expect(Object.keys(errors).sort()).toEqual(['birthDate', 'email', 'name', 'nickname', 'phone'])
  })

  it('이름에 공백만 넣으면 오류가 나온다', () => {
    expect(errorsOf({ name: '   ' }).name).toBe('이름을 입력해 주세요.')
  })

  it.each(['홍', '가'.repeat(13)])('닉네임 %s: 2~12자가 아니면 오류가 나온다', (nickname) => {
    expect(errorsOf({ nickname }).nickname).toBe('닉네임은 2~12자로 입력해 주세요.')
  })

  it.each(['홍길', '가'.repeat(12)])('닉네임 %s: 2자와 12자는 쓸 수 있다', (nickname) => {
    expect(errorsOf({ nickname })).toEqual({})
  })

  it.each(['010-1234-5678', '01012345678', '011-123-4567'])('휴대전화 %s: 쓸 수 있다', (phone) => {
    expect(errorsOf({ phone })).toEqual({})
  })

  it.each(['02-123-4567', '010-12-5678', '전화번호'])('휴대전화 %s: 오류가 나온다', (phone) => {
    expect(errorsOf({ phone }).phone).toContain('형식을 확인해 주세요')
  })

  it.each(['abc', 'a@b', 'a b@example.com'])('이메일 %s: 오류가 나온다', (email) => {
    expect(errorsOf({ email }).email).toBe('이메일 형식을 확인해 주세요.')
  })

  it('생년월일이 미래면 오류가 나온다', () => {
    expect(errorsOf({ birthDate: '2999-01-01' }).birthDate).toBe('생년월일을 확인해 주세요.')
  })
})

it('저장 실패는 고칠 수 있는 칸에, 나머지는 form에 담는다', () => {
  expect(profileFailure({ status: 409, code: 'DUPLICATE_NICKNAME' })).toHaveProperty('nickname')
  expect(profileFailure({ status: 400, errors: [{ field: 'email', message: '형식 오류' }] })).toEqual({ email: '형식 오류' })
  expect(profileFailure({ status: 502 }).form).toContain('확인하지 못했어요')
})
