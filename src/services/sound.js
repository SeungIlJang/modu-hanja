// 효과음은 WebAudio로 앱 안에서 합성한다(소리 파일 없음). 설정에서 끌 수 있다.
import { settings } from '../stores/settings.js'

let context = null
const audio = () => {
  const Context = window.AudioContext ?? window.webkitAudioContext
  if (!Context) return null
  context ??= new Context()
  if (context.state === 'suspended') context.resume()
  return context
}

function tone(ctx, { freq, start, length, type = 'sine', volume = 0.18 }) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  const at = ctx.currentTime + start
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(at)
  osc.stop(at + length + 0.02)
}

const SOUNDS = {
  // 맞힘: 짧게 올라가는 두 음
  right: [{ freq: 784, start: 0, length: 0.12 }, { freq: 1175, start: 0.08, length: 0.18 }],
  // 틀림: 낮고 부드러운 한 음(벌칙처럼 들리지 않게)
  wrong: [{ freq: 330, start: 0, length: 0.22, type: 'triangle', volume: 0.14 }],
  // 완전암기: 도장 찍는 듯한 세 음
  stamp: [{ freq: 523, start: 0, length: 0.12 }, { freq: 659, start: 0.09, length: 0.12 }, { freq: 1047, start: 0.18, length: 0.3 }]
}

export function play(name) {
  if (!settings.sound) return
  try {
    const ctx = audio()
    if (ctx) for (const note of SOUNDS[name] ?? []) tone(ctx, note)
  } catch { /* 소리를 못 내도 게임은 계속한다 */ }
}
