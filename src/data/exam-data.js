// 실전 테스트에 쓰는 자료를 모은다.
import radicals from './radicals.json'
import idioms from './idioms.json'
import antonyms from './antonyms.json'
import synonyms from './synonyms.json'
import sounds from './word-sounds.json'
import homophones from './homophones.json'
import exam9 from './exams/9.json'
import exam8 from './exams/8.json'
import exam7 from './exams/7.json'
import exam6 from './exams/6.json'
import exam5 from './exams/5.json'
import { HANJA } from './index.js'
import { WORDS } from './words.js'
import { examContext } from '../game/exam.js'

// 4급 이상을 더할 때는 exams/<급수>.json을 만들고 여기에 더한다.
export const EXAMS = { 9: exam9, 8: exam8, 7: exam7, 6: exam6, 5: exam5 }
// 독해 문장·지문: reading/<급수>.json (급수가 파일의 level)
const reading = Object.values(import.meta.glob('./reading/*.json', { eager: true, import: 'default' }))
const data = { hanja: HANJA, radicals, words: WORDS, idioms, antonyms, synonyms, sounds, reading, homophones }
const contexts = {}
export const contextOf = level => (contexts[level] ??= examContext(level, data))
