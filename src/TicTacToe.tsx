import { useState } from 'react'
import { computerMove, emptyBoard, isFull, winner } from './engine/tictactoe'

export default function TicTacToe({ onWin }: { onWin: () => void }) {
  const [board, setBoard] = useState(emptyBoard)
  const result = winner(board)
  const over = result !== null || isFull(board)

  const play = (i: number) => {
    if (over || board[i]) return
    const next = [...board]
    next[i] = 'X'
    if (winner(next) === 'X') {
      setBoard(next)
      onWin()
      return
    }
    const reply = computerMove(next, Math.random)
    if (reply !== null) next[reply] = 'O'
    setBoard(next)
  }

  return (
    <div className="minigame">
      <p>You are X. The computer is O.</p>
      <div className="ttt">
        {board.map((cell, i) => (
          <button key={i} onClick={() => play(i)} disabled={over || cell !== null} aria-label={`Cell ${i + 1}`}>
            {cell}
          </button>
        ))}
      </div>
      {over && (
        <p>
          {result === 'O' ? 'The computer won.' : 'A draw.'}{' '}
          <button onClick={() => setBoard(emptyBoard())}>Play again</button>
        </p>
      )}
    </div>
  )
}
