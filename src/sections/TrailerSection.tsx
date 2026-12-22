import drummer from '../assets/trailer/drummer-600.webp'
import fiddler from '../assets/trailer/fiddler-600.webp'
import ring from '../assets/trailer/ring-800.webp'
import board from '../components/artboard.module.css'
import styles from './TrailerSection.module.css'

export function TrailerSection() {
  return (
    <section id="hoat-dong" className={`${board.board} ${styles.trailer}`}>
      <h2 className={`${board.place} ${styles.title}`}>Trailer</h2>
      <div className={styles.stage}>
        <img className={`${board.place} ${styles.ring}`} src={ring} width={800} height={1126} loading="lazy" alt="" />
        {/* Khung trailer: thiết kế để trống. Khi có video, đặt <video> hoặc <iframe> vào đây. */}
        <div className={`${board.place} ${styles.screen}`} />
        <img
          className={`${board.place} ${styles.drummer}`}
          src={drummer}
          width={600}
          height={685}
          loading="lazy"
          alt="Con rối đánh trống"
        />
        <img
          className={`${board.place} ${styles.fiddler}`}
          src={fiddler}
          width={600}
          height={769}
          loading="lazy"
          alt="Con rối kéo nhị"
        />
      </div>
    </section>
  )
}
