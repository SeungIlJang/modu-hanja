// 한자어 고치기: 뜻 바꾸기와 지우기(지운 낱말을 syn에 둔 다른 낱말에서도 뺀다).
//   node scripts/edit-words.mjs '{"set":{"强弱":"강함과 약함"},"delete":["全容"]}'
import { readFileSync, writeFileSync } from 'node:fs'
const { set = {}, delete: remove = [] } = JSON.parse(process.argv[2])
const paths = [...[9, 8, 7, 6, 5].map(level => `src/data/words/${level}.json`), 'src/data/idioms.json']
const gone = new Set(remove)
const seen = new Set()
for (const path of paths) {
  let list = JSON.parse(readFileSync(path, 'utf8'))
  list = list.filter(item => { if (gone.has(item.w)) { seen.add(item.w); return false } return true })
  for (const item of list) {
    if (set[item.w]) { item.m = set[item.w]; seen.add(item.w) }
    if (item.syn) { item.syn = item.syn.filter(w => !gone.has(w)); if (!item.syn.length) delete item.syn }
  }
  writeFileSync(path, '[\n' + list.map(item => JSON.stringify(item)).join(',\n') + '\n]\n')
}
for (const w of [...remove, ...Object.keys(set)]) if (!seen.has(w)) console.log(`없음: ${w}`)
