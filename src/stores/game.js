import { reactive } from 'vue'
import { GAME_DATA } from '../data/games.js'
import { buildGame } from '../game/minigames.js'

// 지금 하고 있는 게임 한 판.
export const game = reactive({ kind: null, levels: [], questions: [] })

export function startGame(kind, levels) {
  Object.assign(game, { kind, levels: [...levels], questions: buildGame(kind, levels, GAME_DATA) })
  return game.questions.length > 0
}
