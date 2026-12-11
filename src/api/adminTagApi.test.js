import { afterEach, expect, it, vi } from 'vitest'
import { fetchTagGroups, renameTag, setTagEnabled } from './adminTagApi.js'

afterEach(() => vi.unstubAllGlobals())
const reply = (body) => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })

it('태그 목록을 의류·가구·공용 갈래로 나눌 수 있게 바꾼다', async () => {
  const group = (tagGroupId, categoryId, tags = []) => ({ tagGroupId, categoryId, categoryName: '', groupName: `분류${tagGroupId}`, tags })
  vi.stubGlobal('fetch', async () => reply([
    group(1, 1, [{ tagId: 5, tagGroupId: 1, tagName: '캐주얼', enabled: false, productCount: 12 }]), group(5, 2), group(8, 3),
  ]))
  const groups = await fetchTagGroups({})
  expect(groups.map((g) => g.scope)).toEqual(['clothes', 'furniture', 'common'])
  expect(groups[0]).toEqual({ groupId: 1, scope: 'clothes', name: '분류1', tags: [{ tagId: 5, name: '캐주얼', enabled: false, used: 12 }] })
})

it('수정은 바꿀 값만 보낸다', async () => {
  const sent = []
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method, body }) => {
    sent.push([method, url, JSON.parse(body)])
    return reply({ tag: {}, affectedProducts: 12, vectorSyncRequested: 3 })
  })
  expect(await renameTag(5, '편한 옷')).toEqual({ affected: 12, resync: 3 })
  await setTagEnabled(5, false)
  expect(sent).toEqual([
    ['PATCH', '/api/admin/tags/5', { tagName: '편한 옷' }],
    ['PATCH', '/api/admin/tags/5', { enabled: false }],
  ])
})
