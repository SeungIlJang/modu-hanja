// CSV를 읽는다. 큰따옴표로 감싼 칸(안에 쉼표가 있는 칸)도 읽는다. '#'로 시작하는 줄은 설명이라 건너뛴다.
import { readFileSync } from 'node:fs'

function splitLine(line) {
  const cells = []
  let cell = ''
  let quoted = false
  for (let index = 0; index < line.length; index++) {
    const char = line[index]
    if (quoted) {
      if (char === '"' && line[index + 1] === '"') { cell += '"'; index++ }
      else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"') quoted = true
    else if (char === ',') { cells.push(cell); cell = '' }
    else cell += char
  }
  cells.push(cell)
  return cells
}

export function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line && !line.startsWith('#'))
  const header = splitLine(lines.shift())
  return lines.map(line => {
    const cells = splitLine(line)
    if (cells.length !== header.length) throw new Error(`칸 수가 맞지 않습니다: ${line}`)
    return Object.fromEntries(header.map((name, index) => [name, cells[index]]))
  })
}

export const readCsv = path => parseCsv(readFileSync(path, 'utf8'))
