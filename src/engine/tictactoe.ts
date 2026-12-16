import { type Rng, pick } from './rng'

export type Cell = 'X' | 'O' | null
export type TicTacToeBoard = Cell[]

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

export const emptyBoard = (): TicTacToeBoard => Array<Cell>(9).fill(null)

export function winner(board: TicTacToeBoard): 'X' | 'O' | null {
  for (const [a, b, c] of LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a]
  }
  return null
}

export const isFull = (board: TicTacToeBoard) => board.every((c) => c !== null)

/** The empty cell that would complete a line for `who`, if there is one. */
function completingMove(board: TicTacToeBoard, who: 'X' | 'O'): number | null {
  for (const line of LINES) {
    const marks = line.filter((i) => board[i] === who).length
    const empty = line.filter((i) => board[i] === null)
    if (marks === 2 && empty.length === 1) return empty[0]
  }
  return null
}

/**
 * The computer plays O. It always takes a win, usually blocks, sometimes takes the centre,
 * and otherwise plays at random, so a human can beat it.
 */
export function computerMove(board: TicTacToeBoard, rng: Rng): number | null {
  const empty = board.flatMap((c, i) => (c === null ? [i] : []))
  if (empty.length === 0) return null
  const win = completingMove(board, 'O')
  if (win !== null) return win
  const block = completingMove(board, 'X')
  if (block !== null && rng() < 0.7) return block
  if (board[4] === null && rng() < 0.5) return 4
  return pick(rng, empty)
}
