# 앱 아이콘·시작 화면 원본(assets/)을 만든다. 그다음 `npx capacitor-assets generate`로 Android·iOS 크기별 파일을 만든다.
#   python scripts/make-app-icons.py
# 디자인: 크림색 바탕의 종이 패 위에 먹색 字, 오른쪽 아래 붉은 도장(級). 글꼴은 fonts-src의 Noto Serif KR(OFL).
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw

CREAM, PAPER, INK, LINE, STAMP = '#F7F1E6', '#FFFDF8', '#2A2622', '#D9CBB4', '#C2412B'
DARK_BG = '#1C1916'
# PIL의 글자 그리기는 획이 겹친 윤곽(명조체의 획 연결)에 틈을 남긴다. 그래서 글꼴의 윤곽선을 직접 다각형으로 바꿔
# 바깥 윤곽을 모두 칠한 뒤 안쪽 구멍만 바탕색으로 다시 칠한다(겹친 획이 합쳐진다). 4배로 그려 줄여서 가장자리를 부드럽게 한다.
FONT = TTFont('fonts-src/NotoSerifCJKkr-Regular.otf')
GLYPHS = FONT.getGlyphSet()
CMAP = FONT.getBestCmap()
UPM = FONT['head'].unitsPerEm


class PolygonPen(BasePen):
    def __init__(self):
        super().__init__(GLYPHS)
        self.contours, self.points = [], []
    def _moveTo(self, p): self.points = [p]
    def _lineTo(self, p): self.points.append(p)
    def _curveToOne(self, a, b, c):
        p0 = self.points[-1]
        for i in range(1, 13):
            t = i / 12
            u = 1 - t
            self.points.append((u**3 * p0[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t**3 * c[0],
                                u**3 * p0[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t**3 * c[1]))
    def _qCurveToOne(self, a, b):
        p0 = self.points[-1]
        for i in range(1, 13):
            t = i / 12
            u = 1 - t
            self.points.append((u * u * p0[0] + 2 * u * t * a[0] + t * t * b[0], u * u * p0[1] + 2 * u * t * a[1] + t * t * b[1]))
    def _closePath(self):
        if len(self.points) > 2: self.contours.append(self.points)
        self.points = []
    _endPath = _closePath


def area(points):
    return sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(points, points[1:] + points[:1])) / 2


def draw_char(img, box, char, fill, back, scale=0.82, bold=0.0):
    """box 안 가운데에 글자를 그린다(글자 윤곽의 실제 크기를 box의 scale배에 맞춤)"""
    pen = PolygonPen()
    GLYPHS[CMAP[ord(char)]].draw(pen)
    xs = [x for c in pen.contours for x, _ in c]
    ys = [y for c in pen.contours for _, y in c]
    w, h = max(xs) - min(xs), max(ys) - min(ys)
    side = (box[2] - box[0]) * scale
    k = side / max(w, h)
    ox = box[0] + ((box[2] - box[0]) - w * k) / 2 - min(xs) * k
    oy = box[1] + ((box[3] - box[1]) - h * k) / 2 + max(ys) * k
    shapes = [[(ox + x * k, oy - y * k) for x, y in c] for c in pen.contours]
    # 가장 큰 윤곽의 방향이 바깥 윤곽의 방향
    outer = 1 if area(max(pen.contours, key=lambda c: abs(area(c)))) > 0 else -1
    d = ImageDraw.Draw(img)
    thick = max(1, int(side * bold))   # 획을 바깥으로 조금 굵게(아이콘은 작게 보이므로)
    for c, shape in zip(pen.contours, shapes):
        if area(c) * outer > 0:
            d.polygon(shape, fill=fill)
            d.line(shape + shape[:1], fill=fill, width=thick, joint='curve')
    for c, shape in zip(pen.contours, shapes):
        if area(c) * outer < 0: d.polygon(shape, fill=back)

def tile(final, scale, background):
    """final×final 그림. scale: 패가 차지하는 비율(안드로이드 전경은 가장자리가 잘려 작게)."""
    size = final * 4
    img = Image.new('RGBA', (size, size), background)
    d = ImageDraw.Draw(img)
    w = size * scale
    x0 = (size - w) / 2
    box = (x0, x0, x0 + w, x0 + w)
    d.rounded_rectangle(box, radius=w * 0.16, fill=PAPER, outline=LINE, width=max(2, int(w * 0.018)))
    draw_char(img, (box[0], box[1] - w * 0.02, box[2], box[3] - w * 0.02), '字', INK, PAPER, 0.62, bold=0.022)
    s = w * 0.26
    sx, sy = box[2] - s - w * 0.07, box[3] - s - w * 0.07
    d.rounded_rectangle((sx, sy, sx + s, sy + s), radius=s * 0.12, fill=STAMP)
    draw_char(img, (sx, sy, sx + s, sy + s), '級', PAPER, STAMP, 0.72, bold=0.02)
    return img.resize((final, final), Image.LANCZOS)

tile(1024, 0.80, CREAM).convert('RGB').save('assets/icon-only.png')
tile(1024, 0.56, (0, 0, 0, 0)).save('assets/icon-foreground.png')
Image.new('RGB', (1024, 1024), CREAM).save('assets/icon-background.png')
for name, bg in (('splash.png', CREAM), ('splash-dark.png', DARK_BG)):
    canvas = Image.new('RGB', (2732, 2732), bg)
    canvas.paste(tile(720, 0.9, bg).convert('RGB'), ((2732 - 720) // 2, (2732 - 720) // 2))
    canvas.save(f'assets/{name}')
print('assets/: icon-only, icon-foreground, icon-background, splash, splash-dark')
