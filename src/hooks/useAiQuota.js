import { fetchAiQuota } from '../api/aiQuotaApi.js'
import { sampleAiQuota } from '../data/sampleAccount.js'
import { useMemberRequest } from './useMemberRequest.js'

const sample = () => sampleAiQuota

/**
 * 오늘 남은 AI 이용 횟수 { search?, fitting, placement } (각각 { limit, remaining }).
 * 아직 모르거나 못 불러왔으면 null이고, 이때 화면은 하루 한도만 안내한다. 한도를 넘으면 요청할 때 서버가 429로 막는다.
 * @param {string} [moment] 바뀌면 다시 불러온다 (예: 피팅이 끝났을 때)
 */
export function useAiQuota(moment = '') {
  return useMemberRequest({ moment }, fetchAiQuota, sample).data ?? null
}
