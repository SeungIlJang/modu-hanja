import { reactive, watch } from 'vue'
import { EXAMS, contextOf } from '../data/exam-data.js'
import { buildExam, scoreExam } from '../game/exam.js'
import { progress } from './progress.js'
import { recordDay } from '../game/storage.js'

// 풀고 있는 시험. 앱을 닫았다 열어도 이어서 풀 수 있게 따로 저장한다(시간은 계속 흐른다).
const KEY = 'modu-hanja-exam'
const REVIEW_KEEP = 10   // 문제와 답까지 남겨 두는 최근 시험 수

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return saved?.version === 1 ? saved : null
  } catch {
    return null
  }
}

export const current = reactive({ exam: load() })

watch(() => current.exam, value => {
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value))
    else localStorage.removeItem(KEY)
  } catch { /* 저장 공간이 없으면 이번 실행에만 */ }
}, { deep: true })

export function startExam(level) {
  const spec = EXAMS[level]
  const paper = buildExam(spec, contextOf(level))
  const now = Date.now()
  current.exam = { version: 1, level, paper, answers: paper.questions.map(() => null), index: 0, startedAt: now, endsAt: now + paper.minutes * 60_000 }
}

// 제출: 채점해서 기록에 남기고 결과 id를 돌려준다. 실전 답은 완전암기에 반영하지 않는다.
export function submitExam() {
  const { level, paper, answers, startedAt, endsAt } = current.exam
  const result = scoreExam(EXAMS[level], paper, answers)
  const now = Date.now()
  const id = `${now}`
  const entry = {
    id, level, date: now, partial: paper.partial, minutes: paper.minutes,
    usedSec: Math.round((Math.min(now, endsAt) - startedAt) / 1000),
    ...result,
    review: { questions: paper.questions, answers }
  }
  const tests = [...(progress.tests ?? []), entry]
  // 오래된 시험은 점수만 남기고 문제는 지운다
  tests.forEach((test, index) => { if (index < tests.length - REVIEW_KEEP) delete test.review })
  progress.tests = tests.slice(-200)
  recordDay(progress)
  current.exam = null
  return id
}

export function abandonExam() {
  current.exam = null
}
