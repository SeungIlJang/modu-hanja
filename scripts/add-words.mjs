// 급수 파일에 낱말을 더하고 읽기 가나다순으로 다시 쓴다(한 줄에 하나).
//   node scripts/add-words.mjs <급수> '<JSON 배열>'
import { readFileSync, writeFileSync } from 'node:fs'
const [level, json] = process.argv.slice(2)
const path = `src/data/words/${level}.json`
const list = JSON.parse(readFileSync(path, 'utf8'))
for (const item of JSON.parse(json)) {
  if (list.some(entry => entry.w === item.w)) throw new Error(`${item.w} 이미 있음`)
  list.push(item)
}
list.sort((a, b) => a.r.localeCompare(b.r, 'ko') || a.w.localeCompare(b.w))
writeFileSync(path, '[\n' + list.map(item => JSON.stringify(item)).join(',\n') + '\n]\n')
console.log(`${level}급 ${list.length}개`)
