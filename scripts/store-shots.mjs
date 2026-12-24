// 스토어에 올릴 그림(화면 캡처, 대표 이미지, 512 아이콘)을 만든다.
// 쓰는 법: 개발 서버를 켠 뒤  node scripts/store-shots.mjs [주소] [크롬 경로]
// 새 크롬 프로필에서 열기 때문에 내 브라우저의 학습 기록은 건드리지 않는다.
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'

const BASE = process.argv[2] || 'http://localhost:5195/'
const CHROME = process.argv[3] || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const OUT = 'store-assets'
const PORT = 9333
const sleep = ms => new Promise(done => setTimeout(done, ms))

mkdirSync(OUT, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'hanja-shots-'))
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })

async function connect() {
  for (let i = 0; i < 40; i++) {
    try {
      const pages = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()
      const page = pages.find(item => item.type === 'page')
      if (page) return page.webSocketDebuggerUrl
    } catch { /* 아직 안 떴다 */ }
    await sleep(250)
  }
  throw new Error('크롬에 연결하지 못했어요')
}

const ws = new WebSocket(await connect())
await new Promise(done => ws.addEventListener('open', done))
let seq = 0
const waiting = new Map()
ws.addEventListener('message', event => {
  const msg = JSON.parse(event.data)
  if (msg.id && waiting.has(msg.id)) { waiting.get(msg.id)(msg); waiting.delete(msg.id) }
})
function send(method, params = {}) {
  const id = ++seq
  return new Promise((done, fail) => {
    waiting.set(id, msg => (msg.error ? fail(new Error(`${method}: ${msg.error.message}`)) : done(msg.result)))
    ws.send(JSON.stringify({ id, method, params }))
  })
}
async function run(expression) {
  const out = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (out.exceptionDetails) throw new Error(out.exceptionDetails.exception?.description || out.exceptionDetails.text)
  return out.result.value
}
async function size(width, height, scale) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: scale > 1 })
}
async function open(hash) {
  await send('Page.navigate', { url: BASE + '#' + hash })
  await sleep(900)
  await run('document.fonts.ready.then(() => true)')
  await sleep(300)
}
// 글자가 꼭 맞는 버튼을 누른다.
function click(text) {
  return run(`(() => { const el = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(text)} && !b.disabled); if (!el) return false; el.click(); return true })()`)
}
async function shot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(join(OUT, name), Buffer.from(data, 'base64'))
  console.log('만듦', name)
}

try {
  await send('Page.enable')
  await size(360, 640, 3)   // 1080x1920 (9:16)

  await open('/')
  await shot('phone-1-home.png')

  const plays = [
    ['/hanja', 'phone-2-hanja.png'],
    ['/games/build', 'phone-3-build.png'],
    ['/games/find', 'phone-4-find.png'],
    ['/games/match', 'phone-5-match.png'],
    ['/games/idiom', 'phone-6-idiom.png'],
    ['/words', 'phone-7-words.png']
  ]
  for (const [hash, name] of plays) {
    await open(hash)
    if (!(await click('시작하기'))) console.log('시작하기 버튼 없음:', hash)
    await sleep(900)
    await shot(name)
  }

  // 대표 이미지 1024x500: 앱의 글꼴과 색을 그대로 쓰려고 앱 화면 위에 그린다.
  await size(1024, 500, 1)
  await open('/')
  await run(`(() => {
    const tiles = ['合', '同', '目', '文', '反', '成']
    document.body.innerHTML = \`
      <div style="width:1024px;height:500px;background:var(--bg);display:flex;align-items:center;gap:44px;padding:0 64px;box-sizing:border-box;overflow:hidden">
        <img src="icons/icon-512.webp" style="width:200px;height:200px;border-radius:44px;box-shadow:0 4px 0 #E2D6C1,0 12px 30px #4A3A2226;flex:none">
        <div style="flex:1;min-width:0">
          <div style="font:800 58px/1.15 var(--font-sans);color:var(--ink);letter-spacing:-1px;white-space:nowrap">모두의 한자놀이</div>
          <div style="font:700 30px/1.3 var(--font-sans);color:var(--accent);margin-top:10px">9급~5급 한자 600자를 게임으로</div>
          <div style="display:flex;gap:10px;margin-top:26px">\${tiles.map(t => \`<span style="width:64px;height:64px;border-radius:14px;background:var(--surface);border:2px solid var(--line);box-shadow:0 2px 0 #E2D6C1;display:grid;place-items:center;font:700 38px/1 var(--font-hanja);color:var(--ink)">\${t}</span>\`).join('')}</div>
          <div style="font:500 18px/1.4 var(--font-sans);color:var(--muted);margin-top:22px">상공회의소 한자 시험 기준에 맞춘 비공식 연습 앱</div>
        </div>
      </div>\`
    document.body.style.margin = '0'
    return Promise.all([...document.images].map(img => img.decode().catch(() => {}))).then(() => document.fonts.ready).then(() => true)
  })()`)
  await sleep(500)
  await shot('feature-1024x500.png')

  await sharp('assets/icon-only.png').resize(512, 512).png().toFile(join(OUT, 'icon-512.png'))
  console.log('만듦 icon-512.png')
} finally {
  ws.close()
  chrome.kill()
  await sleep(500)
  try { rmSync(profile, { recursive: true, force: true }) } catch { /* 크롬이 아직 쥐고 있으면 둔다 */ }
}
