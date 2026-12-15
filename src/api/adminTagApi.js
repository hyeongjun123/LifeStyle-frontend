import { api } from './client.js'
import { fetchCategories } from './productApi.js'

// 분류가 속한 상품군 번호 (API 명세에 정해진 값: 의류 1 · 가구 2 · 전체(공용) 3)
const scopeOf = { 1: 'clothes', 2: 'furniture', 3: 'common' }
const categoryIdOf = { clothes: 1, furniture: 2, common: 3 }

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

// ── 분류 추가·이름 수정 (POST·PATCH /api/admin/tag-groups). 분류 이름은 의류·가구·공용 전체에서 하나만 → 겹치면 409 DUPLICATE_TAG_GROUP ──

export const createTagGroup = (scope, groupName) => api.post('/admin/tag-groups', { categoryId: categoryIdOf[scope], groupName })
export const renameTagGroup = (tagGroupId, groupName) => api.patch(`/admin/tag-groups/${tagGroupId}`, { groupName })

// ── F-ADM-15 필수 분류: 하위 카테고리(티셔츠·소파 등)마다 지정한다 ──

const scopeOfType = { CLOTHING: 'clothes', FURNITURE: 'furniture' }

/** 하위 카테고리마다 지정된 분류와 필수 여부 → [{ categoryId, name, scope, groups: [{ groupId, required }] }] */
export async function fetchCategoryGroups(_query, options) {
  const roots = await fetchCategories()
  const subs = roots.filter((r) => scopeOfType[r.categoryType])
    .flatMap((r) => r.children.map((c) => ({ categoryId: c.categoryId, name: c.categoryName, scope: scopeOfType[r.categoryType] })))
  return Promise.all(subs.map(async (c) => {
    const groups = await api.get(`/admin/categories/${c.categoryId}/tag-groups`, options)
    return { ...c, groups: groups.map((g) => ({ groupId: g.tagGroupId, required: g.isRequired })) }
  }))
}

/** 한 분류의 필수 여부만 바꾼다. 서버는 목록을 통째로 바꾸므로 이미 지정된 다른 분류도 그대로 다시 보낸다 */
export async function setGroupRequired(category, groupId, required) {
  const groups = category.groups.some((g) => g.groupId === groupId)
    ? category.groups.map((g) => (g.groupId === groupId ? { ...g, required } : g))
    : [...category.groups, { groupId, required }]
  await api.put(`/admin/categories/${category.categoryId}/tag-groups`, groups.map((g) => ({ tagGroupId: g.groupId, isRequired: g.required })))
}

/** 문서(F-ADM-15)대로 상품군 단위로 정한다: 고른 하위 카테고리 모두에 같은 필수 여부를 저장한다 */
export async function setGroupRequiredAll(categories, groupId, required) {
  await Promise.all(categories.map((c) => setGroupRequired(c, groupId, required)))
}
