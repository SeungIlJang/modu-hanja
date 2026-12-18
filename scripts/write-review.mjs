// 한문을 아는 사람이 검토할 수 있게 한자 자료와 풀이를 급수별로 한 문서(docs/READINGS_REVIEW.md)에 모은다.
// 사용법: node scripts/write-review.mjs   (자료를 고친 뒤 다시 돌린다. 문서를 직접 고치지 않는다)
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const hanja = JSON.parse(readFileSync('src/data/hanja.json', 'utf8'))
const radicals = Object.fromEntries(JSON.parse(readFileSync('src/data/radicals.json', 'utf8')).map(item => [item.n, item]))
const cell = text => (text ?? '').replaceAll('|', '\\|')

const lines = [
  '# 풀이 검토 문서',
  '',
  '> 이 문서는 `node scripts/write-review.mjs`가 앱 자료에서 만든다. 고칠 것은 문서에 적어 주시면 자료 파일에 반영한다.',
  '',
  '## 읽는 법',
  '',
  '- **훈·음**: 9~6급은 대한상공회의소 「초급한자 지침서」의 배정한자 표 그대로다. **5급은 공식 자료가 없어 앱이 정했다(★ 표시).** 5급 음은 공식 배정한자 목록의 가나다 배열과 어긋나지 않음을 테스트로 확인했고, 훈은 검토가 필요하다.',
  '- **다른 훈**: 9급 지침서가 6~8급 지침서와 다르게 적은 훈. 앱은 이것도 정답으로 인정한다.',
  '- **부수·획수**: Unicode Unihan(kRSUnicode, kTotalStrokes)에서 가져왔다. 最·章·萬·視는 강희자전의 부수로 바로잡았다.',
  '- **짜임 종류**: 상형·지사·회의·형성. 학설이 갈리는 글자는 "—"로 두고 실전의 짜임 문제에 내지 않는다.',
  '- **글자의 짜임**: 사실에 맞게 쓴 풀이. 앱 화면에는 "글자의 짜임"으로 나온다. 확실히 알 수 없는 글자는 비워 둔다.',
  '- **외우기 쉽게**: 외우기를 돕는 지어낸 이야기. 앱 화면에 "지어낸 이야기"라고 표시한다.',
  '- **비슷한 한자**: 오답 보기를 만들 때 쓰는 모양이 비슷한 배정한자.',
  ''
]

for (const level of [9, 8, 7, 6, 5]) {
  const items = hanja.filter(item => item.level === level)
  const path = `src/data/notes/${level}.json`
  const notes = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null
  lines.push(`## ${level}급 (${items.length}자)`, '')
  if (!notes) lines.push('_풀이를 아직 쓰지 않았다._', '')
  lines.push('| 한자 | 훈·음 | 부수 · 획수 | 짜임 종류 | 글자의 짜임 | 외우기 쉽게 (지어낸 이야기) | 비슷한 한자 |', '|---|---|---|---|---|---|---|')
  for (const item of items) {
    const note = notes?.[item.h]
    const reading = [`${item.hun} ${item.eum}${item.source === 'app' ? ' ★' : ''}`]
    if (item.note && !item.altHun?.includes(item.note)) reading.push(`(${item.note})`)
    if (item.other) reading.push(`다른 음: ${item.other.join(', ')}`)
    if (item.altHun) reading.push(`다른 훈: ${item.altHun.join(', ')}`)
    const radical = radicals[item.radical]
    lines.push(`| ${item.h} | ${cell(reading.join('<br>'))} | ${radical.r}(${radical.name}) · ${item.strokes}획 | ${note ? note.kind ?? '—' : ''} | ${cell(note?.structure ?? (note ? '— (확실하지 않아 쓰지 않음)' : ''))} | ${cell(note?.memo)} | ${note?.similar.join(' ') ?? ''} |`)
  }
  lines.push('')
}

writeFileSync('docs/READINGS_REVIEW.md', lines.join('\n'))
console.log('docs/READINGS_REVIEW.md를 썼습니다')
