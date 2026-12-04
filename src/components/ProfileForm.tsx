import { useId, useState, type FormEvent } from 'react'
import type { Player } from '../games/tictactoe/types'
import { AVATARS, normalizeName, type Avatar } from '../profile'
import styles from './ProfileForm.module.css'

type Props = {
  submitLabel: string
  busy?: boolean
  onSubmit(player: Player): void
}

export function ProfileForm({ submitLabel, busy = false, onSubmit }: Props) {
  const nameId = useId()
  const [rawName, setRawName] = useState('')
  const [emoji, setEmoji] = useState<Avatar>(AVATARS[0])
  const name = normalizeName(rawName)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (name !== null && !busy) onSubmit({ name, emoji })
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <label className={styles.label} htmlFor={nameId}>
        Your name
      </label>
      <input
        id={nameId}
        className={styles.input}
        value={rawName}
        onChange={(event) => setRawName(event.target.value)}
        autoComplete="off"
        autoFocus
      />
      <fieldset className={styles.avatars}>
        <legend className={styles.label}>Your avatar</legend>
        {AVATARS.map((avatar) => (
          <button
            key={avatar}
            type="button"
            className={styles.avatar}
            aria-pressed={avatar === emoji}
            onClick={() => setEmoji(avatar)}
          >
            {avatar}
          </button>
        ))}
      </fieldset>
      <button className={styles.submit} type="submit" disabled={name === null || busy}>
        {submitLabel}
      </button>
    </form>
  )
}
