import { reactive } from 'vue'
import { wordsOfLevels } from '../data/words.js'
import { buildWordRound } from '../game/vocab.js'
import { progress } from './progress.js'

// 지금 하고 있는 어휘 놀이 한 판.
export const wordRound = reactive({ config: null, questions: [], answers: [], mastered: [], returned: [], streak: 0, bestStreak: 0 })

export function startWordRound(config) {
  const questions = buildWordRound({ words: wordsOfLevels(config.levels), type: config.type, count: config.count, progress })
  Object.assign(wordRound, { config: { ...config }, questions, answers: [], mastered: [], returned: [], streak: 0, bestStreak: 0 })
  return questions.length > 0
}
