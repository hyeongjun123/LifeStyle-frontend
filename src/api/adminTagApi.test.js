import { afterEach, expect, it, vi } from 'vitest'
import {
  createTagGroup, fetchCategoryGroups, fetchTagGroups, renameTag, renameTagGroup, setGroupRequired, setGroupRequiredAll, setTagEnabled,
} from './adminTagApi.js'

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

it('분류 추가는 갈래를 상품군 번호로 바꿔 보내고, 이름 수정은 이름만 보낸다', async () => {
  const sent = []
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method, body }) => {
    sent.push([method, url, JSON.parse(body)])
    return reply({ tagGroupId: 20, categoryId: 3, categoryName: '전체', groupName: '디자인 특징', tags: [] })
  })
  await createTagGroup('common', '디자인 특징')
  await createTagGroup('furniture', '형태')
  await renameTagGroup(20, '디테일')
  expect(sent).toEqual([
    ['POST', '/api/admin/tag-groups', { categoryId: 3, groupName: '디자인 특징' }],
    ['POST', '/api/admin/tag-groups', { categoryId: 2, groupName: '형태' }],
    ['PATCH', '/api/admin/tag-groups/20', { groupName: '디테일' }],
  ])
})

it('하위 카테고리마다 지정된 분류와 필수 여부를 불러온다 (공용 최상위는 뺀다)', async () => {
  vi.stubGlobal('fetch', async (url) => {
    if (url === '/api/categories') {
      return reply([
        { categoryId: 1, categoryName: '의류', categoryType: 'CLOTHING', children: [{ categoryId: 5, categoryName: '셔츠', categoryType: 'TOP' }] },
        { categoryId: 2, categoryName: '가구', categoryType: 'FURNITURE', children: [{ categoryId: 10, categoryName: '소파', categoryType: 'FURNITURE' }] },
        { categoryId: 3, categoryName: '전체', categoryType: 'COMMON', children: [] },
      ])
    }
    if (url === '/api/admin/categories/5/tag-groups') return reply([{ tagGroupId: 1, groupName: '스타일', isRequired: true, tags: [] }, { tagGroupId: 3, groupName: '핏', isRequired: false, tags: [] }])
    if (url === '/api/admin/categories/10/tag-groups') return reply([])
    throw new Error(url)
  })
  expect(await fetchCategoryGroups()).toEqual([
    { categoryId: 5, name: '셔츠', scope: 'clothes', groups: [{ groupId: 1, required: true }, { groupId: 3, required: false }] },
    { categoryId: 10, name: '소파', scope: 'furniture', groups: [] },
  ])
})

it('필수 여부를 바꿀 때 지정된 다른 분류도 함께 보내고, 지정되지 않은 분류는 뒤에 더한다', async () => {
  const sent = []
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method, body }) => { sent.push([method, url, JSON.parse(body)]); return reply([]) })
  const shirt = { categoryId: 5, groups: [{ groupId: 1, required: true }, { groupId: 3, required: false }] }
  await setGroupRequired(shirt, 1, false)
  await setGroupRequired(shirt, 4, true)
  expect(sent).toEqual([
    ['PUT', '/api/admin/categories/5/tag-groups', [{ tagGroupId: 1, isRequired: false }, { tagGroupId: 3, isRequired: false }]],
    ['PUT', '/api/admin/categories/5/tag-groups', [{ tagGroupId: 1, isRequired: true }, { tagGroupId: 3, isRequired: false }, { tagGroupId: 4, isRequired: true }]],
  ])
})

it('상품군 전체에 같은 필수 여부를 카테고리마다 저장한다', async () => {
  const sent = []
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { body }) => { sent.push([url, JSON.parse(body)]); return reply([]) })
  await setGroupRequiredAll([{ categoryId: 4, groups: [] }, { categoryId: 5, groups: [{ groupId: 1, required: true }] }], 1, false)
  expect(sent).toEqual([
    ['/api/admin/categories/4/tag-groups', [{ tagGroupId: 1, isRequired: false }]],
    ['/api/admin/categories/5/tag-groups', [{ tagGroupId: 1, isRequired: false }]],
  ])
})
