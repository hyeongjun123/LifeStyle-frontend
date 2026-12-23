import { afterEach, expect, it, vi } from 'vitest'
import { fetchAiPolicies, updateAiPolicies } from './adminAiPolicyApi.js'

afterEach(() => vi.unstubAllGlobals())
const reply = (body) => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
const placement = (policyValue) => ({ policyCode: 'DAILY_LIMIT_PLACEMENT', policyValue, unitName: '회', min: 0, max: 200, updatedAt: null })

it('정책을 화면 이름과 범위로 바꾼다', async () => {
  vi.stubGlobal('fetch', async () => reply([placement(20)]))
  expect(await fetchAiPolicies({})).toEqual([
    { code: 'DAILY_LIMIT_PLACEMENT', label: '가구 배치 (사진으로 방 만들기)', value: 20, unit: '회', min: 0, max: 200, updatedAt: null },
  ])
})

it('바꿀 정책만 배열로 보낸다', async () => {
  let sent
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method, body }) => { sent = [method, url, JSON.parse(body)]; return reply([placement(50)]) })
  expect((await updateAiPolicies({ DAILY_LIMIT_PLACEMENT: 50 }))[0].value).toBe(50)
  expect(sent).toEqual(['PUT', '/api/admin/ai-policy', [{ policyCode: 'DAILY_LIMIT_PLACEMENT', policyValue: 50 }]])
})
