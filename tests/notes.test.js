import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const hanja = JSON.parse(readFileSync('src/data/hanja.json', 'utf8'))
const all = new Set(hanja.map(item => item.h))
const KINDS = ['상형', '지사', '회의', '형성', null]
// 풀이를 다 쓴 급수. 나머지 급수의 풀이 파일을 더하면 여기에 넣는다.
const WRITTEN = [9, 8, 7, 6, 5].filter(level => existsSync(`src/data/notes/${level}.json`))
const sentences = text => text.split(/(?<=[.!?])\s+/).filter(Boolean).length

for (const level of WRITTEN) {
  const notes = JSON.parse(readFileSync(`src/data/notes/${level}.json`, 'utf8'))
  const chars = hanja.filter(item => item.level === level).map(item => item.h)

  test(`${level}급: 모든 한자에 풀이가 있고 다른 급수의 한자는 없다`, () => {
    assert.deepEqual(Object.keys(notes).sort(), [...chars].sort())
  })

  test(`${level}급: 풀이 형식 (짜임은 사실, 확실하지 않으면 비워 둠; 외우기 쉽게는 반드시 있음; 두세 문장 이내)`, () => {
    for (const [char, note] of Object.entries(notes)) {
      assert.ok(KINDS.includes(note.kind), `${char} kind`)
      assert.ok(note.structure === null || typeof note.structure === 'string', `${char} structure`)
      if (note.structure === null) assert.equal(note.kind, null, `${char}: 짜임 풀이가 없으면 종류도 정하지 않는다`)
      assert.ok(note.memo?.length > 5, `${char} memo`)
      for (const text of [note.structure, note.memo].filter(Boolean)) {
        assert.ok(sentences(text) <= 3, `${char}: 세 문장 이내 — ${text}`)
        assert.ok(text.length <= 120, `${char}: 너무 길다 — ${text}`)
      }
      assert.ok(Array.isArray(note.parts))
    }
  })

  test(`${level}급: 모양이 비슷한 한자는 배정한자 안의 다른 글자다`, () => {
    for (const [char, note] of Object.entries(notes)) {
      assert.ok(note.similar.length >= 1, `${char}에 모양이 비슷한 한자가 하나 이상 있어야 한다`)
      for (const other of note.similar) {
        assert.ok(all.has(other), `${char}의 비슷한 한자 ${other}는 배정한자가 아니다`)
        assert.notEqual(other, char)
      }
      assert.equal(new Set(note.similar).size, note.similar.length, `${char} 중복`)
    }
  })
}

test('풀이를 쓴 급수가 하나 이상 있다', () => assert.ok(WRITTEN.length >= 1))
