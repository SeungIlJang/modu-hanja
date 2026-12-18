// 앱이 쓰는 한자 자료. hanja.json(급수·훈음·부수·획수)과 급수별 풀이(notes/*.json)를 합친다.
import hanjaList from './hanja.json'
import radicalList from './radicals.json'
import notes9 from './notes/9.json'
import notes8 from './notes/8.json'
import notes7 from './notes/7.json'
import notes6 from './notes/6.json'
import notes5 from './notes/5.json'

export const LEVELS = [9, 8, 7, 6, 5]
const notes = { ...notes9, ...notes8, ...notes7, ...notes6, ...notes5 }
const radicals = Object.fromEntries(radicalList.map(item => [item.n, item]))

export const HANJA = hanjaList.map(item => ({ ...item, ...notes[item.h], radicalInfo: radicals[item.radical] }))
export const BY_CHAR = Object.fromEntries(HANJA.map(item => [item.h, item]))
export const charsOfLevels = levels => HANJA.filter(item => levels.includes(item.level))
