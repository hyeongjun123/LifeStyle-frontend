// 이름 뒤에 붙는 조사를 받침에 맞게 고른다: particle('티셔츠', '을/를') → '를', particle('배송 중', '으로/로') → '으로'
const DIGIT_WORDS = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구']
const HANGUL_START = 0xac00
const RIEUL = 8 // 'ㄹ' 받침. '으로/로'에서는 받침이 없는 것처럼 '로'를 쓴다 (서울로, 1로)

/**
 * pair는 '받침 있을 때/없을 때' 순서('을/를', '은/는', '으로/로', '이에요/예요').
 * 닫는 괄호·따옴표는 건너뛰고 마지막 글자로 정한다. 영어처럼 읽는 법을 알 수 없으면 '을(를)' 모양으로 둘 다 보여 준다
 */
export function particle(word, pair) {
  const [withFinal, without] = pair.split('/')
  const last = String(word).match(/[\p{L}\p{N}](?=[^\p{L}\p{N}]*$)/u)?.[0]
  const syllable = /[0-9]/.test(last ?? '') ? DIGIT_WORDS[last] : last
  if (!/[가-힣]/.test(syllable ?? '')) return pair === '으로/로' ? '(으)로' : `${withFinal}(${without})`
  const final = (syllable.charCodeAt(0) - HANGUL_START) % 28
  return final === 0 || (pair === '으로/로' && final === RIEUL) ? without : withFinal
}
