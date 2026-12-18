// 실전 테스트: 문항 수·배점·시간이 시험 구조와 같은지, 모든 문제의 정답이 하나뿐인지 여러 번 만들어 확인한다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { buildExam, examContext, hunStem, hunsOf, eumsOf, scoreExam } from '../src/game/exam.js'
import { dueum } from '../src/game/dueum.js'
import { OPTION_COUNT } from '../src/game/quiz.js'
import { parseText } from '../src/game/reading.js'

const LEVELS = [9, 8, 7, 6, 5]
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const notes = Object.assign({}, ...LEVELS.map(level => read(`src/data/notes/${level}.json`)))
const radicalList = read('src/data/radicals.json')
const radicalOf = Object.fromEntries(radicalList.map(item => [item.n, item]))
const data = {
  hanja: read('src/data/hanja.json').map(item => ({ ...item, ...notes[item.h], radicalInfo: radicalOf[item.radical] })),
  radicals: radicalList,
  words: LEVELS.flatMap(level => read(`src/data/words/${level}.json`).map(item => ({ ...item, level }))),
  idioms: read('src/data/idioms.json'),
  antonyms: read('src/data/antonyms.json'),
  synonyms: read('src/data/synonyms.json'),
  sounds: read('src/data/word-sounds.json'),
  reading: readdirSync('src/data/reading').filter(name => /^\d\.json$/.test(name)).map(name => read(`src/data/reading/${name}`)),
  homophones: read('src/data/homophones.json')
}
const specs = Object.fromEntries(LEVELS.map(level => [level, read(`src/data/exams/${level}.json`)]))

// 시험지 수. 더 많이 돌려 보려면 EXAM_SHEETS=500 node --test tests/exam.test.js
const SHEETS = Number(process.env.EXAM_SHEETS ?? 40)

function seeded(seed) {
  let state = seed >>> 0
  return () => ((state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}

// 검사용으로 따로 쓴 판정(생성기 코드를 쓰지 않는다)
const stemSet = item => new Set([...hunsOf(item), ...hunsOf(item).map(hunStem)])
const eumSet = item => new Set([...eumsOf(item), ...eumsOf(item).map(dueum), ...(data.sounds[item.h] ?? []).map(sound => sound.eum)])
const wordSet = new Set([...data.words.map(item => item.w), ...data.idioms.map(item => item.w)])
const synonymGroups = data.synonyms.map(group => new Set(group))
const byChar = Object.fromEntries(data.hanja.map(item => [item.h, item]))

// 실제 낱말인지: 앱 낱말·성어, 그리고 개발 PC에 libhangul이 있으면 그 사전 전체(없으면 homophones.json)
const VARIANTS = { 豊: '豐', 畵: '畫' }
const realWords = new Set([...wordSet, ...data.homophones])
if (existsSync('research/libhangul/hanja.txt')) {
  for (const line of readFileSync('research/libhangul/hanja.txt', 'utf8').split('\n')) {
    if (!line || line.startsWith('#')) continue
    const word = line.split(':')[1]
    if (word) realWords.add(word.normalize('NFC').replace(/[豊畵]/g, char => VARIANTS[char]))
  }
}
const wordByW = new Map([...data.idioms, ...data.words].map(item => [item.w, item]))
const readingFiles = Object.fromEntries(data.reading.map(file => [file.level, file]))
// 문제 key(s7-12, p6-2#1)로 원래 문장을 찾고, 밑줄·빈칸·표시가 붙은 조각 → 원래 표시
function targetOf(question) {
  const [, kind, level, number] = question.key.split('#')[0].match(/^([sp])(\d)-(\d+)$/)
  const file = readingFiles[level]
  const segments = parseText((kind === 's' ? file.sentences : file.passages)[number - 1])
  assert.equal(segments.length, question.prompt.length, '표시 조각 수')
  const label = question.ask.match(/^([㉠-㉥])/)?.[1]
  const index = question.prompt.findIndex(piece => (label ? piece.label === label : piece.under || piece.blank))
  return segments[index]
}
const meaningsOf = word => new Set([word.m, ...(word.syn ?? []).map(w => wordByW.get(w)?.m)])

function countReading(question) {
  const { type, options, ask } = question
  if (type === 'sentenceWrong') {
    // 바르지 않은 표기(실제 낱말이 아닌 것)가 정답. 나머지는 문장에 표시한 낱말 그대로여야 한다.
    return options.filter(label => !realWords.has(label)).length
  }
  const target = targetOf(question)
  const word = wordByW.get(target.w)
  const kind = type !== 'passage' ? type
    : /바르게 쓴/.test(ask) ? 'spell' : /에 알맞은 한자/.test(ask) ? 'charOf' : /뜻으로 알맞은/.test(ask) ? 'sentenceMeaning' : 'sentencePhrase'
  switch (kind) {
    case 'sentenceEum': return options.filter(label => label === word.r).length
    case 'sentenceMeaning': return options.filter(label => meaningsOf(word).has(label)).length
    case 'sentenceBlank': case 'sentenceWord': case 'spell':
      if (options.length === OPTION_COUNT) assert.ok(options.includes(word.w), '정답 낱말이 보기에 없음')
      return options.filter(label => realWords.has(label)).length
    case 'charOf': {
      const syllable = ask.match(/'(.)'에 알맞은/)[1]
      const position = [...word.r].indexOf(syllable)
      return options.filter(label => realWords.has([...word.w].map((h, index) => (index === position ? label : h)).join(''))).length
    }
    default: {
      if ([...target.w].length === 1) {
        const mine = stemSet(byChar[target.w])
        return options.filter(label => label === target.w || synonymGroups.some(group => group.has(label) && group.has(target.w)) || [...stemSet(byChar[label])].some(stem => mine.has(stem))).length
      }
      return options.filter(label => label === word.w || (word.syn ?? []).includes(label)).length
    }
  }
}

function countRight(question, ctx) {
  const { type, options, prompt } = question
  if (question.area === 'reading') return countReading(question)
  const item = typeof prompt === 'string' ? byChar[prompt] : null
  const optionChar = label => byChar[label[0]]
  switch (type) {
    case 'strokes': case 'strokeOrder': {
      const target = byChar[prompt].strokes
      return options.filter(label => Number.parseInt(label, 10) === target).length
    }
    case 'radical':
      return options.filter(label => label[0] === radicalOf[item.radical].r).length
    case 'kind': {
      const kind = question.ask.match(/중 (.+)의 방법/)[1]
      assert.ok(options.every(label => byChar[label].kind), '짜임을 정하지 않은 글자가 보기에 있음')
      return options.filter(label => byChar[label].kind === kind).length
    }
    case 'eum':
      return options.filter(label => eumSet(item).has(label)).length
    case 'eum2h':
      return options.filter(label => eumSet(byChar[label]).has(prompt) || eumSet(byChar[label]).has(dueum(prompt))).length
    case 'sameEum':
      return options.filter(label => [...eumSet(byChar[label])].some(eum => eumSet(item).has(eum))).length
    case 'hun':
      return options.filter(label => stemSet(item).has(hunStem(label))).length
    case 'hun2h':
      return options.filter(label => stemSet(byChar[label]).has(hunStem(prompt))).length
    case 'synonym':
      return options.filter(label => synonymGroups.some(group => group.has(prompt) && group.has(label))).length
    case 'commonChar': {
      // 세 낱말 모두에 넣었을 때 읽기까지 맞는 보기
      return options.filter(label => prompt.every(word => {
        const position = [...word.text].indexOf('□')
        const syllable = [...word.reading][position]
        return eumSet(byChar[label]).has(syllable)
      })).length
    }
    case 'antonym': {
      const from = prompt.replace(/\(.*\)$/, '')
      return options.filter(label => data.antonyms.some(pair => (pair.a === from && pair.b === label) || (pair.b === from && pair.a === label))).length
    }
    case 'idiomBlank':
      return options.filter(label => wordSet.has(prompt.replace('□', label))).length
    default: {
      // 어휘 4유형과 성어 뜻: 정답 보기만 그 낱말의 것이고, 보기 사이에 같은 낱말이 없다
      const pool = type === 'idiomMeaning' || type === 'meaning2idiom' ? data.idioms : data.words
      const find = w => pool.find(entry => entry.w === w)
      if (type === 'sameReading') return options.filter(label => find(label)?.r === find(prompt).r).length
      if (type === 'r2w') return options.filter(label => find(label).r === prompt).length
      if (type === 'w2r') return options.filter(label => label === find(prompt).r).length
      // 뜻 → 낱말: 그 뜻의 낱말과, 뜻이 거의 같다고 표시한 낱말(syn)은 모두 맞는 것으로 센다
      if (type === 'm2w' || type === 'meaning2idiom') {
        const target = pool.find(entry => entry.m === prompt)
        return options.filter(label => label === target.w || (target.syn ?? []).includes(label)).length
      }
      const target = find(prompt)
      const synMeanings = new Set((target.syn ?? []).map(w => find(w)?.m))
      return options.filter(label => label === target.m || synMeanings.has(label)).length
    }
  }
}

for (const level of LEVELS) {
  test(`${level}급: 시험 구조대로 만들어지고 모든 문제의 정답이 하나뿐이다(시험지 ${SHEETS}장)`, () => {
    const spec = specs[level]
    const ctx = examContext(level, data)
    const pool = new Set(ctx.chars.map(item => item.h))
    for (let seed = 1; seed <= SHEETS; seed++) {
      const exam = buildExam(spec, ctx, seeded(seed * 97 + level))
      assert.equal(exam.partial, false)
      assert.equal(exam.minutes, spec.minutes)
      for (const area of spec.areas) {
        for (const { type, count } of area.types) {
          assert.equal(exam.questions.filter(question => question.area === area.key && question.type === type).length, count, `${type} 문항 수`)
        }
      }
      const targets = exam.questions.filter(question => question.target).map(question => question.target)
      assert.equal(new Set(targets).size, targets.length, `${level}급 ${seed}번 시험: 독해에서 같은 낱말을 두 번 물음`)
      const keys = new Set()
      for (const question of exam.questions) {
        const where = `${level}급 ${seed}번 시험 ${question.number}번 ${question.type} ${JSON.stringify(question.prompt)}`
        assert.equal(question.options.length, OPTION_COUNT, where)
        assert.equal(new Set(question.options).size, OPTION_COUNT, `${where}: 보기 겹침 ${question.options}`)
        assert.ok(question.answer >= 0 && question.answer < OPTION_COUNT, where)
        assert.ok(!keys.has(question.key), `${where}: 같은 글자·낱말이 두 번`)
        keys.add(question.key)
        if (question.optionKind === 'hanja' && question.type !== 'radical' && question.options[0].length === 1) {
          for (const label of question.options) assert.ok(pool.has(label), `${where}: 급수 밖 한자 ${label}`)
        }
        if (question.type === 'strokes' || question.type === 'strokeOrder') assert.ok(![140, 162, 163, 170].includes(byChar[question.prompt].radical), where)
        const right = countRight(question, ctx)
        assert.equal(right, 1, `${where}: 정답으로 볼 수 있는 보기 ${right}개 ${question.options}`)
        // 정답 번호가 가리키는 보기가 그 정답이어야 한다
        const answerLabel = question.options[question.answer]
        const onlyRight = question.options.filter((label, index) => index !== question.answer)
        assert.equal(countRight({ ...question, options: [answerLabel] }, ctx), 1, `${where}: 정답 번호가 틀림`)
        assert.equal(countRight({ ...question, options: onlyRight }, ctx), 0, where)
      }
    }
  })
}

test('시험 시간·만점·합격 점수', () => {
  const expected = { 9: [30, 140, 84], 8: [30, 250, 150], 7: [40, 360, 216], 6: [40, 480, 288], 5: [60, 580, 406] }
  for (const level of LEVELS) {
    const spec = specs[level]
    assert.deepEqual([spec.minutes, spec.total, spec.pass], expected[level])
    const sum = spec.areas.reduce((total, area) => total + area.points * area.types.reduce((count, type) => count + type.count, 0), 0)
    assert.equal(sum, spec.total)
  }
})

test('채점: 영역별 점수, 합계, 합격 판정(독해가 빠진 시험은 판정하지 않음)', () => {
  const spec = specs[9]
  const exam = buildExam(spec, examContext(9, data), seeded(5))
  const all = exam.questions.map(question => question.answer)
  const full = scoreExam(spec, exam, all)
  assert.equal(full.score, 140)
  assert.equal(full.pass, true)
  assert.deepEqual(full.areas.map(area => [area.name, area.score]), [['한자', 80], ['어휘', 60]])
  // 한자 20문제 중 14개, 어휘 10문제 중 0개 → 56점, 불합격. 빈 답은 틀린 것으로 센다.
  const some = exam.questions.map((question, index) => (question.area === 'hanja' && index < 14 ? question.answer : null))
  const partialScore = scoreExam(spec, exam, some)
  assert.equal(partialScore.score, 56)
  assert.equal(partialScore.pass, false)
  // 한자 20개 + 어휘 1개 = 86점
  const at84 = exam.questions.map((question, index) => (index < 21 ? question.answer : (question.answer + 1) % 5))
  assert.equal(scoreExam(spec, exam, at84).score, 20 * 4 + 1 * 6 - 0)
  // 독해 자료가 없으면 그 영역을 빼고 내고 판정하지 않는다
  const level8 = buildExam(specs[8], examContext(8, { ...data, reading: [] }), seeded(9))
  assert.equal(level8.partial, true)
  assert.equal(scoreExam(specs[8], level8, level8.questions.map(question => question.answer)).pass, null)
  assert.ok(level8.minutes < 30)
})

test('풀이 문장의 조사가 앞말 받침에 맞는다', async () => {
  const { josa } = await import('../src/game/exam.js')
  assert.equal(josa('番(차례 번)', '은/는'), '은')
  assert.equal(josa('母(어머니 모)', '은/는'), '는')
  assert.equal(josa('상형', '으로/로'), '으로')
  assert.equal(josa('회의', '으로/로'), '로')
  assert.equal(josa('길', '으로/로'), '로')
  assert.equal(josa('아이 아', '이에요/예요'), '예요')
  assert.equal(josa('水(물 수)', '과/와'), '와')
  assert.equal(josa('山(메 산)', '과/와'), '과')
})
