import { reactive } from 'vue'
import { BY_CHAR, charsOfLevels } from '../data/index.js'
import { buildRound, buildReviewRound } from '../game/round.js'
import { progress } from './progress.js'

// 지금 하고 있는 한자 놀이 한 판. 게임 화면과 결과 화면이 함께 본다.
export const round = reactive({
  config: null,       // { levels, direction, count, review, chars? } chars: 기록 화면의 "자주 틀리는 한자"처럼 정해 둔 글자만 낼 때
  questions: [],      // [{ h, dir, review }]
  notice: null,
  answers: [],        // [{ h, dir, review, correct, chosen }]
  mastered: [],       // 이번 판에 완전암기로 간 한자
  returned: [],       // 이번 판에 완전암기에서 돌아온 한자
  streak: 0,
  bestStreak: 0
})

// 새 판을 만든다. 문제가 하나도 없으면 false.
export function startRound(config) {
  const chars = config.chars ? config.chars.map(h => BY_CHAR[h]).filter(Boolean) : charsOfLevels(config.levels)
  let questions
  let notice = null
  if (config.review) questions = buildReviewRound({ chars, direction: config.direction, count: config.count, progress })
  else ({ questions, notice } = buildRound({ chars, direction: config.direction, count: config.count, progress }))
  Object.assign(round, { config: { ...config }, questions, notice, answers: [], mastered: [], returned: [], streak: 0, bestStreak: 0 })
  return questions.length > 0
}
