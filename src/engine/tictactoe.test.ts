import { describe, expect, it } from 'vitest'
import { type TicTacToeBoard, computerMove, emptyBoard, isFull, winner } from './tictactoe'

const from = (s: string): TicTacToeBoard =>
  [...s].map((c) => (c === 'X' || c === 'O' ? c : null))

describe('tic-tac-toe', () => {
  it('detects wins and a full board', () => {
    expect(winner(emptyBoard())).toBeNull()
    expect(winner(from('XXX.O.O..'))).toBe('X')
    expect(winner(from('O..O..O..'))).toBe('O')
    expect(winner(from('X.O.XO..X'))).toBe('X')
    expect(isFull(from('XOXXOOOXX'))).toBe(true)
    expect(isFull(emptyBoard())).toBe(false)
  })

  it('takes a winning move even when the rng says to play badly', () => {
    expect(computerMove(from('OO.XX....'), () => 0.99)).toBe(2)
  })

  it('blocks the player when the rng allows it', () => {
    expect(computerMove(from('XX.O.....'), () => 0)).toBe(2)
  })

  it('can miss a block, so it is beatable', () => {
    expect(computerMove(from('XX.O.....'), () => 0.99)).not.toBe(2)
  })

  it('returns null when there is no move', () => {
    expect(computerMove(from('XOXXOOOXX'), () => 0)).toBeNull()
  })
})
