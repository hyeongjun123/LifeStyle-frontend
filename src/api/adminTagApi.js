import { api } from './client.js'

// 분류가 속한 상품군 번호 (API 명세에 정해진 값: 의류 1 · 가구 2 · 전체(공용) 3)
const scopeOf = { 1: 'clothes', 2: 'furniture', 3: 'common' }

/** F-ADM-14 태그를 분류별로 묶은 목록. used는 태그가 붙은 상품 수(삭제 상품 제외) */
export async function fetchTagGroups(_query, options) {
  const groups = await api.get('/admin/tags', options)
  return groups.map((g) => ({
    groupId: g.tagGroupId, scope: scopeOf[g.categoryId], name: g.groupName,
    tags: g.tags.map((t) => ({ tagId: t.tagId, name: t.tagName, enabled: t.enabled, used: t.productCount })),
  }))
}

/** 같은 분류에 같은 이름이 있으면 409 DUPLICATE_TAG */
export const createTag = (tagGroupId, tagName) => api.post('/admin/tags', { tagGroupId, tagName })

// 이름이나 사용 여부를 바꾸면 { affected: 붙어 있는 상품 수, resync: 그중 AI 검색 데이터를 다시 만들 상품 수 }를 돌려준다
const updateTag = async (tagId, patch) => {
  const result = await api.patch(`/admin/tags/${tagId}`, patch)
  return { affected: result.affectedProducts, resync: result.vectorSyncRequested }
}
export const renameTag = (tagId, tagName) => updateTag(tagId, { tagName })
export const setTagEnabled = (tagId, enabled) => updateTag(tagId, { enabled })
