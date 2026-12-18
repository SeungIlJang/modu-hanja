// 한 판에 낼 한자와 방향을 고른다.
import { DIRS, dirDone, isMastered } from './mastery.js'
import { shuffle } from './quiz.js'

export const COUNTS = [10, 20, 30, 40, 50, 60, 70, 80, 90]
export const REVIEW_SHARE = 0.1

// 이 한자를 이 설정에서 어느 방향으로 낼지. 낼 필요가 없으면 null.
function dirFor(progress, h, direction, rng) {
  if (direction !== 'mix') return dirDone(progress, h, direction) ? null : direction
  const open = DIRS.filter(dir => !dirDone(progress, h, dir))
  return open.length ? open[Math.floor(rng() * open.length)] : null
}

// notice: null | { type: 'fewer', available, requested } | { type: 'done' }
export function buildRound({ chars, direction, count, progress, rng = Math.random }) {
  const learning = []
  const mastered = []
  for (const item of chars) {
    if (isMastered(progress, item.h)) mastered.push(item)
    else {
      const dir = dirFor(progress, item.h, direction, rng)
      if (dir) learning.push({ h: item.h, dir, review: false })
    }
  }
  if (!learning.length) return { questions: [], notice: { type: 'done' }, masteredCount: mastered.length }

  // 복습은 한 판의 10% 이내. 복습 r개와 새 문제 n개일 때 r ≤ (n + r) × 0.1, 곧 r ≤ n ÷ 9.
  const wantedReviews = Math.min(mastered.length, Math.floor(count * REVIEW_SHARE))
  const newCount = Math.min(learning.length, count - wantedReviews)
  const reviewCount = Math.min(wantedReviews, Math.floor(newCount / 9))
  const picked = shuffle(learning, rng).slice(0, newCount)
  const reviews = shuffle(mastered, rng).slice(0, reviewCount).map(item => ({
    h: item.h,
    dir: direction === 'mix' ? DIRS[Math.floor(rng() * 2)] : direction,
    review: true
  }))
  const notice = newCount + reviewCount < count
    ? { type: 'fewer', available: newCount + reviewCount, requested: count, learning: learning.length }
    : null
  return { questions: shuffle([...picked, ...reviews], rng), notice, masteredCount: mastered.length }
}

// 다 외운 급수를 복습만 하는 판. 틀리면 완전암기에서 빠진다.
export function buildReviewRound({ chars, direction, count, progress, rng = Math.random }) {
  const mastered = chars.filter(item => isMastered(progress, item.h))
  return shuffle(mastered, rng).slice(0, count).map(item => ({
    h: item.h,
    dir: direction === 'mix' ? DIRS[Math.floor(rng() * 2)] : direction,
    review: true
  }))
}
