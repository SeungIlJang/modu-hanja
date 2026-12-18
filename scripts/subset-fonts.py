# 글꼴 줄이기: 이 앱이 쓰는 글자만 남긴 woff2를 public/fonts/에 만든다.
#   - Noto Sans KR(화면 글): 아스키, 문장부호, KS X 1001 한글 2,350자, src/와 index.html의 모든 글자
#   - Noto Serif KR(한자 표시용): 위 글자에서 한글을 뺀 것(한자 칸에 한글이 섞이면 Noto Sans KR로 보인다)
#   - Hanja Extra: 위 두 글꼴에 없는 한자(풀이에 나오는 구성 요소 丂·亼·㫃 등)만 Noto Serif CJK KR에서 가져온다
# 원본은 fonts-src/에 둔다(저장소에 넣지 않음). 라이선스는 모두 SIL OFL 1.1, licenses/에 원문이 있다.
# 사용법: python scripts/subset-fonts.py   (pip install fonttools brotli)
# 화면 글이나 자료에 새 글자가 들어가면 다시 돌린다. tests/fonts.test.js가 빠진 글자를 찾는다.
import json
import pathlib
from fontTools import subset
from fontTools.ttLib import TTFont

root = pathlib.Path(__file__).resolve().parent.parent
chars = set(chr(c) for c in range(0x20, 0x7F))
chars |= set('·…“”‘’「」『』《》〈〉—–→←↑↓✓★☆○●◎×※　、。！？～')
for lead in range(0xB0, 0xC9):
    for trail in range(0xA1, 0xFF):
        try:
            chars.add(bytes([lead, trail]).decode('euc-kr'))
        except UnicodeDecodeError:
            pass
for path in (root / 'src').rglob('*'):
    if path.is_file() and path.suffix in {'.js', '.json', '.vue', '.css'}:
        chars |= set(path.read_text(encoding='utf-8'))
chars |= set((root / 'index.html').read_text(encoding='utf-8'))
chars = {c for c in chars if c.isprintable()}


def is_han(c):
    code = ord(c)
    return 0x2E80 <= code <= 0x2FDF or 0x3400 <= code <= 0x4DBF or 0x4E00 <= code <= 0x9FFF or 0xF900 <= code <= 0xFAFF or 0x20000 <= code <= 0x3FFFF


def save(source, target, text):
    options = subset.Options()
    options.flavor = 'woff2'
    options.layout_features = ['*']
    options.name_IDs = ['*']
    options.notdef_outline = True
    font = subset.load_font(str(source), options)
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    subset.save_font(font, str(target), options)
    print(target.name, target.stat().st_size // 1024, 'KB')


out = root / 'public' / 'fonts'
out.mkdir(parents=True, exist_ok=True)
text = ''.join(sorted(chars))
save(root / 'fonts-src' / 'NotoSansKR-VF.ttf', out / 'NotoSansKR-VF.subset.woff2', text)
no_hangul = ''.join(c for c in text if not (0xAC00 <= ord(c) <= 0xD7A3 or 0x3130 <= ord(c) <= 0x318F or 0x1100 <= ord(c) <= 0x11FF))
save(root / 'fonts-src' / 'NotoSerifKR-VF.ttf', out / 'NotoSerifKR-VF.subset.woff2', no_hangul)

serif = TTFont(root / 'fonts-src' / 'NotoSerifKR-VF.ttf').getBestCmap()
sans = TTFont(root / 'fonts-src' / 'NotoSansKR-VF.ttf').getBestCmap()
extra = sorted(c for c in chars if is_han(c) and (ord(c) not in serif or ord(c) not in sans))
cjk = TTFont(root / 'fonts-src' / 'NotoSerifCJKkr-Regular.otf').getBestCmap()
missing = [c for c in extra if ord(c) not in cjk]
if missing:
    raise SystemExit('어느 글꼴에도 없는 글자: ' + ' '.join(missing))
save(root / 'fonts-src' / 'NotoSerifCJKkr-Regular.otf', out / 'HanjaExtra.subset.woff2', ''.join(extra))
(out / 'coverage.json').write_text(json.dumps({'all': text, 'extra': ''.join(extra)}, ensure_ascii=False) + '\n', encoding='utf-8')
print(len(chars), '글자,', len(extra), '자는 Hanja Extra에서')
