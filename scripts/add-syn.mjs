// 뜻이 거의 같아 한 문제의 보기에 함께 나오면 안 되는 낱말 짝을 syn에 양쪽으로 적는다(한자어 파일과 성어 파일).
//   node scripts/add-syn.mjs 上午:午前 便紙:片紙 ...     (없는 낱말은 알리고 건너뛴다)
//   node scripts/add-syn.mjs --remove 年長者:老人
import { readFileSync, writeFileSync } from 'node:fs'
const paths = [...[9, 8, 7, 6, 5].map(level => `src/data/words/${level}.json`), 'src/data/idioms.json']
const files = Object.fromEntries(paths.map(path => [path, JSON.parse(readFileSync(path, 'utf8'))]))
const find = w => paths.map(path => files[path].find(item => item.w === w)).find(Boolean)
const args = process.argv.slice(2)
const remove = args[0] === '--remove'
for (const pair of remove ? args.slice(1) : args) {
  const [a, b] = pair.split(':').map(find)
  if (!a || !b) { console.log(`건너뜀: ${pair}`); continue }
  for (const [x, y] of [[a, b], [b, a]]) {
    const set = new Set(x.syn ?? [])
    remove ? set.delete(y.w) : set.add(y.w)
    if (set.size) x.syn = [...set]
    else delete x.syn
  }
}
for (const path of paths) writeFileSync(path, '[\n' + files[path].map(item => JSON.stringify(item)).join(',\n') + '\n]\n')
