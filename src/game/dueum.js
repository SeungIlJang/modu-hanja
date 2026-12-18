// 두음법칙과 한자어 읽기 규칙. 자료 검사(tests, scripts)에서 쓴다.
const BASE = 0xAC00
const split = syllable => {
  const code = syllable.charCodeAt(0) - BASE
  return { first: Math.floor(code / 588), vowel: Math.floor((code % 588) / 28), last: code % 28 }
}
const join = ({ first, vowel, last }) => String.fromCharCode(BASE + first * 588 + vowel * 28 + last)

const R = 5, N = 2, O = 11                      // 첫소리 ㄹ, ㄴ, ㅇ
const Y_VOWELS = new Set([2, 6, 7, 12, 17, 20])  // ㅑ ㅕ ㅖ ㅛ ㅠ ㅣ

// 낱말 첫머리에서 바뀌는 꼴. 바뀌지 않으면 그대로 돌려준다. 例: 력→역, 로→노, 녀→여
export function dueum(syllable) {
  const parts = split(syllable)
  if (parts.first === R) return join({ ...parts, first: Y_VOWELS.has(parts.vowel) ? O : N })
  if (parts.first === N && Y_VOWELS.has(parts.vowel) && parts.vowel !== 2 && parts.vowel !== 7) return join({ ...parts, first: O })
  return syllable
}

// 소리대로 적는 예외 읽기(사전의 표준 읽기). 여기 없는 것은 글자의 음 규칙을 따라야 한다.
export const IRREGULAR = {
  十月: '시월', 六月: '유월', 五六月: '오뉴월', 初八日: '초파일', 十方: '시방', 木瓜: '모과',
  // 한글 맞춤법 제30항: 한자어 사이시옷 여섯 낱말 중 하나
  數字: '숫자'
}

// 낱말의 읽기가 글자 음 규칙에 맞는지. 맞지 않는 자리 번호 목록을 돌려준다(빈 배열이면 맞음).
// eumsOf(char) → 그 글자의 음 목록(대표 음과 다른 음)
export function readingProblems(word, reading, eumsOf) {
  if (IRREGULAR[word]) return IRREGULAR[word] === reading ? [] : [-1]
  const chars = [...word]
  const syllables = [...reading]
  const bad = []
  // 두음법칙은 낱말 첫머리에, 네 글자 성어는 뒤쪽 두 글자의 첫머리에도 적용된다(남녀노소, 진퇴양난).
  const heads = chars.length === 4 ? [0, 2] : [0]
  chars.forEach((char, index) => {
    const eums = eumsOf(char)
    const syllable = syllables[index]
    const ok = heads.includes(index)
      // 첫머리: 두음법칙이 적용되는 음이면 바뀐 꼴만 맞다(녀자 ×, 여자 ○)
      ? eums.some(eum => dueum(eum) === syllable)
      // 가운데: 본음. 렬·률은 모음이나 ㄴ 뒤에서 열·율(비율, 규율)
      : eums.some(eum => eum === syllable || (/^[렬률]$/.test(eum) && dueum(eum) === syllable && precedesYeol(syllables[index - 1])))
    if (!ok) bad.push(index)
  })
  return bad
}

function precedesYeol(previous) {
  const { last } = split(previous)
  return last === 0 || last === 4  // 받침 없음 또는 ㄴ
}
