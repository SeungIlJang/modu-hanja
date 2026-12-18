// 앱의 "출처·라이선스" 화면에 실을 고지문을 모은다.  node scripts/build-licenses.mjs → src/data/licenses.json
// 라이브러리를 더하거나 버전을 올리면 다시 돌린다. libhangul 고지문은 개발 PC의 research/libhangul/hanja.txt 머리에서 읽는다.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const text = path => readFileSync(path, 'utf8').replace(/\r\n/g, '\n').trim()
const pkg = name => JSON.parse(readFileSync(`node_modules/${name}/package.json`, 'utf8'))
const libhangul = existsSync('research/libhangul/hanja.txt')
  ? readFileSync('research/libhangul/hanja.txt', 'utf8').split('\n').filter(line => line.startsWith('#')).map(line => line.replace(/^# ?/, '')).join('\n').trim()
  : JSON.parse(readFileSync('src/data/licenses.json', 'utf8')).items.find(item => item.key === 'libhangul').text

const library = (key, name, use, packages) => {
  const first = pkg(packages[0])
  return { key, name, use, license: first.license, version: packages.map(p => `${p} ${pkg(p).version}`).join(', '), url: first.homepage ?? '', text: text(`node_modules/${packages[0]}/LICENSE`) }
}

const items = [
  { key: 'noto-sans', name: 'Noto Sans KR', use: '화면 글꼴(쓰는 글자만 남김)', license: 'SIL Open Font License 1.1', url: 'https://github.com/google/fonts', text: text('licenses/Noto-Sans-KR-OFL.txt') },
  { key: 'noto-serif', name: 'Noto Serif KR', use: '한자 글꼴(한자만 남김)', license: 'SIL Open Font License 1.1', url: 'https://github.com/google/fonts', text: text('licenses/Noto-Serif-KR-OFL.txt') },
  { key: 'noto-cjk', name: 'Noto Serif CJK KR', use: '부족한 한자 44자', license: 'SIL Open Font License 1.1', url: 'https://github.com/notofonts/noto-cjk', text: text('licenses/Noto-CJK-OFL.txt') },
  { key: 'unihan', name: 'Unicode Unihan Database', use: '한자의 부수와 획수', license: 'Unicode License V3', url: 'https://www.unicode.org/charts/unihan.html', text: text('licenses/Unicode-License-V3.txt') },
  { key: 'libhangul', name: 'libhangul 한자 사전(hanja.txt)', use: '독해 문제의 오답 보기가 실제 낱말이 되지 않게 거르는 낱말 목록', license: 'BSD 3-Clause', url: 'https://github.com/libhangul/libhangul', text: libhangul },
  library('vue', 'Vue', '화면', ['vue']),
  library('vue-router', 'Vue Router', '화면 이동', ['vue-router']),
  library('lucide', 'Lucide', '아이콘', ['lucide-vue-next']),
  library('capacitor', 'Capacitor', '앱 껍데기', ['@capacitor/core', '@capacitor/android', '@capacitor/ios']),
  { ...library('capgo-updater', 'Capacitor Updater (Capgo)', '앱 화면 업데이트', ['@capgo/capacitor-updater']), note: '소스 코드: https://github.com/Cap-go/capacitor-updater (수정하지 않고 씀)' }
]
writeFileSync('src/data/licenses.json', `${JSON.stringify({ items }, null, 1)}\n`)
console.log(items.map(item => `${item.name}: ${item.license}`).join('\n'))
