import { Link } from 'react-router-dom'
import styles from './HomePage.module.css'

export function HomePage() {
  return (
    <main>
      <h1>Pick a game</h1>
      <div className={styles.games}>
        <Link className={styles.game} to="/tictactoe">
          Tic-Tac-Toe
        </Link>
        <button className={styles.game} type="button" disabled aria-describedby="checkers-soon">
          Checkers <span id="checkers-soon" className={styles.soon}>coming soon</span>
        </button>
      </div>
    </main>
  )
}
