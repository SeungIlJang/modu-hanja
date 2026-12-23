// 게임 6종이 쓰는 자료.
import idioms from './idioms.json'
import antonyms from './antonyms.json'
import { HANJA } from './index.js'
import { WORDS } from './words.js'
import { gameData } from '../game/minigames.js'

export const GAME_DATA = gameData({ chars: HANJA, words: WORDS, idioms, antonyms })
