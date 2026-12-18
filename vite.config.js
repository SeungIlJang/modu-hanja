import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 상대 경로(base './')라서 같은 빌드가 GitHub Pages(/modu-hanja/)와 앱 안(https://localhost/)에서 모두 돈다.
// 사이트 주소는 스토어 앱이 새 번들(ota/latest.json)을 찾는 곳이다. 주소가 바뀌면 SITE_URL로 덮어쓴다.
const { homepage, liveUpdate } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const siteUrl = (process.env.SITE_URL || homepage).replace(/\/?$/, '/')

// 번들의 이름표(ota-version.json): 앱에 들어가는 모든 파일의 해시. 같은 소스면 같은 값이라 갓 설치한 앱이 같은 번들을 다시 받지 않는다.
function versionFile() {
  let outDir
  return {
    name: 'ota-version',
    apply: 'build',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir) },
    closeBundle() {
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile())
        .map(entry => relative(outDir, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
        .filter(path => !path.startsWith('ota/') && path !== 'ota-version.json')
        .sort()
      const hash = createHash('sha256')
      for (const path of files) hash.update(path).update(readFileSync(join(outDir, path)))
      writeFileSync(join(outDir, 'ota-version.json'), `${JSON.stringify({ version: hash.digest('hex').slice(0, 16), nativeApi: liveUpdate.nativeApi, built: new Date().toISOString() })}\n`)
    }
  }
}

export default defineConfig({ base: './', define: { __SITE_URL__: JSON.stringify(siteUrl) }, plugins: [vue(), versionFile()] })
