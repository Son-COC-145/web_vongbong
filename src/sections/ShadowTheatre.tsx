import dancer from '../assets/home/intro/fan-mono-large.webp'
import styles from './ShadowTheatre.module.css'

/** Rạp rối làm màn chờ của Trailer: đèn sáng lên, cô múa quạt đen trắng ra múa cạnh nút phát. */
export function ShadowTheatre() {
  return (
    <div className={styles.cloth} aria-hidden="true">
      <div className={styles.lamp} />
      <i className={styles.ripple} />
      <div className={styles.dancer}>
        <img src={dancer} width={969} height={916} loading="lazy" alt="" />
      </div>
    </div>
  )
}
