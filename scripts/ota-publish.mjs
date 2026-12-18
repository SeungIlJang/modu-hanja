// 스토어 앱이 받을 번들을 사이트에 올릴 준비를 한다.
//   node scripts/ota-publish.mjs <앱 번들 폴더> <사이트 폴더>
// <사이트>/ota/bundle-<버전>.zip 과 <사이트>/ota/latest.json 을 만든다. 앱은 실행할 때 latest.json을 읽는다.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const [appDir, siteDir] = process.argv.slice(2).map(dir => resolve(dir))
const { homepage } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const siteUrl = (process.env.SITE_URL || homepage).replace(/\/?$/, '/')
const { version, nativeApi } = JSON.parse(readFileSync(join(appDir, 'ota-version.json'), 'utf8'))

rmSync(join(appDir, 'ota'), { recursive: true, force: true })
mkdirSync(join(siteDir, 'ota'), { recursive: true })
const name = `bundle-${version}.zip`
const zipPath = join(siteDir, 'ota', name)
rmSync(zipPath, { force: true })
// index.html이 압축 파일의 맨 위에 있어야 한다
if (process.platform === 'win32') execFileSync('C:/Windows/System32/tar.exe', ['-a', '-c', '-f', zipPath, '-C', appDir, '.'])
else execFileSync('zip', ['-r', '-q', '-X', zipPath, '.'], { cwd: appDir })

// 업데이트 플러그인은 검증 값(압축 파일의 SHA-256) 없는 번들을 받지 않는다
const checksum = createHash('sha256').update(readFileSync(zipPath)).digest('hex')
const latest = { version, nativeApi, url: `${siteUrl}ota/${name}`, checksum, size: statSync(zipPath).size }
writeFileSync(join(siteDir, 'ota', 'latest.json'), `${JSON.stringify(latest, null, 2)}\n`)
console.log(latest)
