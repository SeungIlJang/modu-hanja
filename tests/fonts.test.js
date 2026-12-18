// 화면에 나올 수 있는 글자가 모두 부분 글꼴에 들어 있는지 본다. 실패하면 python scripts/subset-fonts.py를 다시 돌린다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const coverage = JSON.parse(readFileSync('public/fonts/coverage.json', 'utf8'))
const covered = new Set(coverage.all)

function files(dir) {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : /\.(js|json|vue|css)$/.test(name) ? [path] : []
  })
}

test('src와 index.html의 모든 글자가 글꼴에 들어 있다', () => {
  const missing = new Set()
  for (const path of [...files('src'), 'index.html']) {
    for (const char of readFileSync(path, 'utf8')) {
      if (/[\p{L}\p{N}\p{P}\p{S}]/u.test(char) && !covered.has(char)) missing.add(`${char}(${path})`)
    }
  }
  assert.deepEqual([...missing], [])
})

test('보충 글꼴(Hanja Extra)의 글자는 모두 한자다', () => {
  for (const char of coverage.extra) assert.match(char, /\p{Script=Han}/u)
})
