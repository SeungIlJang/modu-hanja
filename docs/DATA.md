# 한자 자료

## 파일

| 파일 | 내용 | 만드는 법 |
|---|---|---|
| `data-src/official.csv` | 공식 배정한자 600자(급수, 원문 코드)와 9~6급 지침서의 훈·음, 보조 뜻, 다른 음, 9급 지침서의 다른 훈 | 공식 첨부파일에서 뽑은 `research/official/extracted.csv`를 정리함 |
| `data-src/level5-hun-eum.csv` | 5급 150자의 훈·음 | 앱이 정함(비공식) |
| `data-src/unihan.csv` | 부수 번호, 부수, 나머지 획수, 총획수, Unihan 한국 음 | `npm run data:unihan` |
| `data-src/radical-overrides.csv` | 강희자전과 다른 Unihan 부수 값 바로잡기(最·章·萬·視) | 직접 |
| `data-src/radicals.csv` | 부수 이름, 변형 모양과 이름 | 직접 |
| `src/data/hanja.json`, `src/data/radicals.json` | 앱이 읽는 자료 | `npm run data:hanja` |
| `src/data/notes/<급수>.json` | 짜임 종류, 구성 요소, 글자의 짜임, 외우기 쉽게, 비슷한 한자 | 직접 |
| `docs/READINGS_REVIEW.md` | 검토 문서 | `npm run review` |
| `src/data/words/<급수>.json` | 한자어: 낱말, 읽기, 쉬운 뜻, 뜻이 비슷해 함께 내지 않는 낱말(syn) | 직접. 후보와 대조는 libhangul(`npm run data:words`, 개발 PC 전용) |
| `src/data/reading/<급수>.json` | 독해 문장(sentences)과 지문(passages). 표기: `[漢字語]`는 자료의 한자어, `<우리말\|漢字>`는 우리말과 그 뜻의 한자(어). 검사 `node scripts/check-reading.mjs` | 직접(도우미와 함께 새로 씀, 기출·교재 문장 쓰지 않음). 안내 `research/reading-brief.md` |
| `src/data/homophones.json` | 앱 낱말과 읽기가 같은 실제 낱말(오답 보기 거르기용) | libhangul에서 뽑음(`node scripts/build-homophones.mjs`). 낱말 자료를 바꾸면 다시 만든다 |
| `src/data/word-sounds.json` | 낱말 안에서 다르게 읽히는 음과 훈(樂 악, 不 부 등) | 앱이 정함 |
| `src/data/antonyms.json`, `src/data/idioms.json` | 반의어·상대어 짝, 성어(5급용) | 직접 |
| `src/data/synonyms.json` | 뜻이 비슷한 한자 묶음 63개(5급 '뜻이 비슷한 한자', 오답 거르기) | 직접. 훈이 같은 글자 중 동음이의(새 鳥·新 등)는 뺐다 |
| `src/data/exams/<급수>.json` | 시험 구조(영역, 유형별 문항 수, 배점, 시간, 합격 점수) | 직접(`docs/EXAM.md`) |
| `data-src/words-allow.csv` | 사전·규칙 검사의 예외(지금은 비어 있음) | 직접 |
| `docs/WORDS_REVIEW.md` | 한자어·반의어·성어 검토 문서 | `npm run review:words` |

한자어 수(급수별, 그 급수에서 새로 배우는 한자가 들어간 낱말): 9급 98 · 8급 211 · 7급 309 · 6급 334 · 5급 365, 모두 1,317개. 반의어·상대어 71쌍(한 글자 53, 낱말 18), 성어 85개.

## 확인한 것 (테스트: `npm test`)

- 급수별 한자 수 50/100/150/150/150, 중복 없음, 공식 목록과 순서까지 같음.
- 9~6급 훈·음이 지침서 값과 같음.
- 음이 모두 Unihan의 한국 음 가운데 하나.
- **5급 음 검증**: 공식 목록은 급수마다 가나다순이다. 600자의 음을 목록 순서대로 놓으면 가나다 순서가 어긋나지 않는다. 어긋나는 다섯 자는 공식 목록이 다른 자리에 둔 글자다(六 육, 兩 양, 勞 노, 不 부, 復 부).
- 원문의 호환 한자 8자(車 金 樂 六 兩 復 宅 勞)를 통합 한자로 바꿨고 원래 코드를 `sourceCode`에 남겼다.
- 600자 모두 Noto Serif KR에 있음(fontTools로 확인).

## 확인하지 못한 것

- 한자어 뜻: 새로 쓴 문장이다. 독립 검토(다른 작업자가 전체를 읽음)로 고쳤지만 한문을 아는 분의 검토가 필요하다. 자세한 목록은 `docs/WORDS_REVIEW.md`.

- 5급 훈: 공식 자료가 없다. 검토가 필요하다.
- 획수: Unihan 값이다. 초두머리(艹)를 4획, 책받침(辶)을 4획으로 세는 한국 교재 방식과 같은지 草·道·花·近으로만 확인했다. 실전의 획수 문제에 쓰기 전에 검토 목록을 따로 만든다.
- 짜임 풀이: 사람의 검토가 필요하다. 600자 중 짜임 종류를 정하지 않은 글자 149자, 짜임 풀이를 쓰지 않은 글자 31자.
- 글꼴: Noto KR에 없는 구성 요소 44자(丂, 亼, 㫃 등)는 Noto Serif CJK KR에서 뽑은 보충 글꼴(Hanja Extra)로 보인다(2단계). 확장 B 영역 글자(𠂤, 𠬝 등)는 문장과 구성 요소에서 뺐다.

## 두음법칙과 음

낱자의 음은 지침서대로 본음(六 륙, 兩 량, 勞 로, 老 로)을 쓴다. 한자어 읽기는 실제 발음(육십, 노인)을 쓴다. 문제에서는 두음 형태도 정답으로 인정하고, 본음과 두음이 한 문제의 보기에 함께 나오지 않게 한다.
