import shadowNghe from '../assets/trailer/shadow-nghe.webp'
import shadowSac from '../assets/trailer/shadow-sac.webp'
import shadowThieng from '../assets/trailer/shadow-thieng.webp'
import styles from './ShadowTheatre.module.css'

/** Rạp rối bóng làm màn chờ của Trailer: Bóng Nghệ, Bóng Sắc, Bóng Thiêng lần lượt diễn sau màn vải. */
export function ShadowTheatre() {
  return (
    <div className={styles.cloth} aria-hidden="true">
      <div className={styles.lamp} />
      <i className={styles.ripple} />
      <div className={`${styles.act} ${styles.nghe}`}>
        <img src={shadowNghe} width={969} height={916} loading="lazy" alt="" />
      </div>
      <div className={`${styles.act} ${styles.sac}`}>
        <img src={shadowSac} width={800} height={589} loading="lazy" alt="" />
      </div>
      <div className={`${styles.act} ${styles.thieng}`}>
        <img src={shadowThieng} width={800} height={900} loading="lazy" alt="" />
      </div>
    </div>
  )
}
