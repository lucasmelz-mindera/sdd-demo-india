import styles from './StatusLine.module.css'

export function StatusLine({ text }: { text: string }) {
  return (
    <p className={styles.status} role="status">
      {text}
    </p>
  )
}
