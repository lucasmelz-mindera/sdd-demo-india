import type { Cell } from '../games/tictactoe/types'
import styles from './Board.module.css'

type Props = {
  board: Cell[]
  /** The winning line's cells, highlighted. */
  highlight?: readonly number[]
  canPlay(cell: number): boolean
  onPlay(cell: number): void
}

export function Board({ board, highlight = [], canPlay, onPlay }: Props) {
  return (
    <div className={styles.board} role="grid" aria-label="Board">
      {board.map((mark, cell) => (
        <button
          key={cell}
          type="button"
          className={[styles.cell, mark && styles[mark], highlight.includes(cell) && styles.win].filter(Boolean).join(' ')}
          aria-label={`Cell ${cell + 1}${mark ? `, ${mark}` : ''}`}
          disabled={!canPlay(cell)}
          onClick={() => onPlay(cell)}
        >
          {mark}
        </button>
      ))}
    </div>
  )
}
