import type { GameState, Mark, Player } from '../games/tictactoe/types'
import styles from './PlayersHeader.module.css'

function Seat({ player, mark }: { player: Player; mark: Mark }) {
  return (
    <span className={styles.seat}>
      {player.emoji} {player.name} · <span className={styles[mark]}>{mark}</span>
    </span>
  )
}

export function PlayersHeader({ players }: { players: GameState['players'] }) {
  return (
    <header className={styles.header}>
      <Seat player={players.X} mark="X" />
      <span className={styles.vs}>vs</span>
      {players.O && <Seat player={players.O} mark="O" />}
    </header>
  )
}
