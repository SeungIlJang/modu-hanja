# 사용 자료와 라이선스

이 앱은 "상공회의소 한자" 시험 기준에 맞춘 **비공식 연습 앱**이다. 대한상공회의소가 만들거나 승인한 앱이 아니다.

## 자료

| 이름 | 출처 | 라이선스·이용 조건 | 사용 위치 |
|---|---|---|---|
| 상공회의소 한자 배정한자(5~9급) | 대한상공회의소 자격평가사업단 시험문제 게시판 「배정한자 (1~9급).zip」 https://license.korcham.net/co/examguide02.do?cd=0401&mm=53 | 파일 안에 저작권 문구는 없다. 사이트 이용약관 제14조②는 "서비스를 이용함으로써 얻은 정보"를 사전승인 없이 복제·배포하지 못하게 한다. **대한상의에 사용 가능 여부를 문의할 예정(미확인)** | 급수별 한자 목록(`data-src/official.csv`) |
| 「초급한자 지침서」 9·8·7·6급 | 같은 게시판 「초급한자 지침서.zip」 | 위와 같음. 지침서의 해설·문제는 옮기지 않았고 배정한자 표의 대표 훈·음만 썼다 | 9~6급 훈·음 |
| 「상공회의소한자 시험 검정기준」(2014), 시험안내 | 같은 사이트 | 사실 정보(시험 구조)만 참고 | 시험 구조, 유형별 문항 수 |
| Unicode Unihan Database | https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip, CJKRadicals.txt | Unicode License V3 https://www.unicode.org/license.txt (고지문을 앱의 라이선스 화면에 넣는다) | 부수·획수(`data-src/unihan.csv`), 음 대조 |

공식 첨부파일 원본과 Unihan 원본은 `research/`에 두고 저장소와 앱에 넣지 않는다.

## 이 앱에서 새로 쓴 것

- 5급 150자의 대표 훈·음 (공식 자료 없음)
- 부수 이름 표 (`data-src/radicals.csv`)
- 글자의 짜임, 외우기 쉽게, 모양이 비슷한 한자 (`src/data/notes/`)
- 한자어의 쉬운 뜻 (`src/data/words/`), 반의어·상대어 짝 (`src/data/antonyms.json`), 성어의 쉬운 뜻 (`src/data/idioms.json`)
- 한자어 안에서 다르게 읽히는 음과 훈 (`src/data/word-sounds.json`, 例: 樂 노래 악)

문장은 모두 새로 썼다. 기출문제, 시중 교재, 다른 앱·웹사이트의 문장을 옮기지 않았다. 짜임 풀이는 『설문해자』 등 저작권이 없는 옛 풀이와 널리 알려진 사실을 바탕으로 했다.

## 참고만 하고 넣지 않은 자료

| 이름 | 라이선스 | 넣지 않은 이유 |
|---|---|---|
| Make Me a Hanzi | LGPL-3 / Arphic | 라이선스 조건, 중국 자형 기준 |
| CHISE IDS, cjkvi-ids | GPL-2 | 라이선스 조건 |
| KANJIDIC2 | CC BY-SA 4.0 | 일본 기준, 갱신 의무 |
| libhangul `data/hanja/hanja.txt` (Choe Hwanjin) | BSD 3-clause(파일 머리에 적힘) | 원본 파일은 앱에 넣지 않는다. 개발 PC에서 한자어 후보를 뽑고(`scripts/word-candidates.mjs`), 낱말이 있는지와 읽기를 대조(`scripts/check-words.mjs`)하는 데 쓴다. 사전에 틀린 읽기(녀자, 십월 등)도 있어 두음법칙 규칙 검사를 따로 한다. **앱에 들어가는 것**: 이 사전에서 앱 낱말과 읽기가 같은 낱말 954개의 한자 표기만 뽑은 목록(`src/data/homophones.json`, `scripts/build-homophones.mjs`). 독해 문제의 오답 보기가 실제 낱말이 되지 않게 막는 데만 쓰고 화면에 보여 주지 않는다. BSD 3-clause에 따라 저작권 표시와 조건을 앱의 "출처·라이선스" 화면에 싣는다 |
| 우리말샘, 한국어기초사전 | CC BY-SA 2.0 KR | 넣으면 그 자료를 같은 라이선스로 공개해야 함. 단어가 있는지와 읽기를 대조하는 데만 쓴다 |

## 라이브러리·글꼴

| 이름 | 출처 | 라이선스 | 사용 위치 |
|---|---|---|---|
| Noto Sans KR (가변) | https://github.com/google/fonts (modu-palja/fonts-src에서 복사) | SIL OFL 1.1. 원문 첫 줄에 예약 글꼴 이름 'Source'(Adobe)가 있다. 부분 글꼴의 이름은 Noto Sans KR 그대로이고 'Source'를 쓰지 않으므로 조건에 맞는다. 원문 licenses/Noto-Sans-KR-OFL.txt | 화면 글. 쓰는 글자만 남겨 public/fonts/NotoSansKR-VF.subset.woff2 |
| Noto Serif KR (가변) | https://github.com/google/fonts (modu-palja/fonts-src에서 복사) | SIL OFL 1.1, 예약 글꼴 이름 없음. 원문 licenses/Noto-Serif-KR-OFL.txt | 한자. 한글을 뺀 부분 글꼴 public/fonts/NotoSerifKR-VF.subset.woff2 |
| Noto Serif CJK KR Regular | https://github.com/notofonts/noto-cjk (Serif/OTF/Korean) | SIL OFL 1.1, 예약 글꼴 이름 없음. 원문 licenses/Noto-CJK-OFL.txt | 위 두 글꼴에 없는 구성 요소 한자 44자만 담은 "Hanja Extra"(public/fonts/HanjaExtra.subset.woff2) |
| Vue 3, vue-router, Vite | GitHub | MIT | UI, 빌드 |
| Capacitor 8 (@capacitor/core·android·ios) | https://capacitorjs.com | MIT | 앱 껍데기 |
| @capgo/capacitor-updater 8 | https://github.com/Cap-go/capacitor-updater | MPL-2.0(수정하지 않고 씀. 앱 화면에 소스 주소를 적음) | 라이브 업데이트 |
| @capacitor/assets (개발용) | GitHub | MIT | 앱 아이콘·시작 화면 만들기. 앱에 들어가지 않는다 |
| Lucide (lucide-vue-next) | https://github.com/lucide-icons/lucide | ISC | 아이콘 |

부분 글꼴은 OFL이 허용하는 수정(글자 줄이기)이며 글꼴 이름은 바꾸지 않았다(예약 이름 'Source'는 쓰지 않음). 만드는 방법은 scripts/subset-fonts.py.

효과음은 WebAudio로 앱 안에서 합성하므로 소리 파일이 없다.

## 앱 안의 고지

설정 → 출처·라이선스 화면이 `src/data/licenses.json`을 보여 준다(`node scripts/build-licenses.mjs`로 만든다). 글꼴 3종의 OFL 원문, Unicode License V3(`licenses/Unicode-License-V3.txt`, unicode.org/license.txt에서 받음), libhangul BSD 고지, Vue·Vue Router(MIT), Lucide(ISC), Capacitor(MIT), Capgo Updater(MPL-2.0) 원문을 싣는다. 라이브러리를 더하거나 올리면 다시 만든다.
