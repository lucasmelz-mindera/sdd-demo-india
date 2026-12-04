import { Link } from 'react-router-dom'
import styles from './Notice.module.css'

/** A dead end the player can act on: a plain message and a way back to the game picker. */
export function Notice({ message }: { message: string }) {
  return (
    <div className={styles.notice}>
      <p className={styles.message} role="alert">
        {message}
      </p>
      <Link className={styles.home} to="/">
        Back to home
      </Link>
    </div>
  )
}
