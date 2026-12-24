// 라이브 업데이트 판단과 안내 문구
import test from 'node:test'
import assert from 'node:assert/strict'
import { isStoreApp, updateDecision, updateMessage, updateNote, updateVersions, versionLabel } from '../src/game/liveUpdate.js'

const own = { version: 'aaa', nativeApi: 1 }
const url = 'https://example.com/ota/bundle-bbb.zip'
const checksum = 'c'.repeat(64)

test('같은 앱 껍데기용으로 만든 다른 번들일 때만 바꾼다', () => {
  assert.deepEqual(updateDecision(own, { version: 'bbb', nativeApi: 1, url, checksum }), { update: true, reason: 'newer' })
  assert.equal(updateDecision(own, { version: 'aaa', nativeApi: 1, url, checksum }).reason, 'same')
  assert.equal(updateDecision(own, { version: 'bbb', nativeApi: 2, url, checksum }).reason, 'native-mismatch')
})

test('버전 파일이 없거나 덜 갖춰졌으면 바꾸지 않는다', () => {
  assert.equal(updateDecision(null, { version: 'bbb', nativeApi: 1, url, checksum }).update, false)
  assert.equal(updateDecision(own, null).reason, 'no-latest')
  assert.equal(updateDecision(own, { version: 'bbb', nativeApi: 1, checksum }).reason, 'no-latest')
  assert.equal(updateDecision(own, { version: 'bbb', nativeApi: 1, url }).reason, 'no-checksum')
})

test('안내 문구: 받는 중·바꾸는 중·다음에 바뀜, 할 일이 없으면 빈 문자열', () => {
  assert.equal(updateMessage({ status: 'idle', percent: null }), '')
  assert.match(updateMessage({ status: 'downloading', percent: 41.6 }), /42%/)
  for (const percent of [null, undefined, NaN, -5, 250]) assert.equal(updateMessage({ status: 'downloading', percent }), '업데이트 중입니다…')
  assert.match(updateMessage({ status: 'applying' }), /^업데이트 중입니다/)
  assert.match(updateMessage({ status: 'ready' }), /다음에 앱을 열 때/)
  assert.equal(updateVersions({ version: '0123456789abcdef', next: 'fedcba9876543210' }), '지금 버전 01234567 → 새 버전 fedcba98')
  assert.equal(updateVersions({ version: '0123456789abcdef', next: null }), '지금 버전 01234567')
  assert.equal(updateVersions({ version: null, next: null }), '')
  for (const status of ['checking', 'current', 'downloading', 'applying', 'ready', 'failed']) assert.ok(updateNote({ status, error: '' }))
  for (const error of ['no-own', 'no-latest', 'no-checksum', 'native-mismatch', 'unknown']) assert.ok(updateNote({ status: 'blocked', error }))
  assert.equal(updateNote({ status: 'idle' }), '')
})

test('버전 줄과 스토어 앱 판별', () => {
  assert.equal(versionLabel({ version: null }), '')
  assert.match(versionLabel({ version: '0123456789abcdef', built: '2026-12-18T08:00:00Z', native: '0.1.0' }), /^화면 01234567 · 2026\. 12\. 1[89]\. 만듦 · 앱 0\.1\.0$/)
  assert.equal(isStoreApp({}), false)
  assert.equal(isStoreApp({ androidBridge: {} }), true)
  assert.equal(isStoreApp({ webkit: { messageHandlers: { bridge: {} } } }), true)
})
