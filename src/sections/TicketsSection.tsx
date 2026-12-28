import puppetFace from '../assets/contact/puppet-face-210.webp'
import ticketFan1600 from '../assets/tickets/ticket-fan-1600.webp'
import ticketFan800 from '../assets/tickets/ticket-fan-800.webp'
import ticketFanFull from '../assets/tickets/full/ticket-fan.webp'
import { BookingButton } from '../booking/BookingButton'
import { formatMoney, TICKETS } from '../booking/tickets'
import board from '../components/artboard.module.css'
import { Lines } from '../components/Lines'
import { ZoomImage } from '../components/ZoomImage'
import styles from './TicketsSection.module.css'

export function TicketsSection() {
  return (
    <section id="dat-ve" className={`${board.board} ${styles.tickets}`}>
      <h2 className={`${board.place} ${styles.title}`}>Đặt vé liền tay</h2>
      <ZoomImage
        full={ticketFanFull}
        tone="pink"
        className={`${board.place} ${styles.fan}`}
        src={ticketFan1600}
        srcSet={`${ticketFan800} 800w, ${ticketFan1600} 1600w`}
        sizes="(min-width: 1100px) 43vw, (min-width: 700px) 70vw, 100vw"
        width={1600}
        height={1247}
        loading="lazy"
        alt="Ba vé VB, VIP 1 và VIP 2 xoè hình quạt, mỗi vé có mã QR"
      />
      <BookingButton className={`${board.place} ${styles.book}`} />

      {TICKETS.map(({ id, tier, code, price, includes, image, full, front, height, alt }) => (
        <article key={id} className={`${styles.ticket} ${styles[id]}`}>
          <img
            className={`${board.place} ${styles.face}`}
            src={puppetFace}
            width={210}
            height={190}
            loading="lazy"
            alt=""
          />
          <div className={`${board.place} ${styles.text}`}>
            <h3>Hạng vé {tier}:</h3>
            <p>Mã vé: {code}</p>
            <h4>Nội dung tham dự:</h4>
            <p className={styles.list}>
              <Lines of={includes} />
            </p>
          </div>
          <ZoomImage
            full={full}
            // Chỉ mặt trước VIP 1 trùng màu nền hồng nên mới cần viền
            otherSide={{ src: front, alt: `Mặt trước vé ${tier}: mã vé ${code} và mã QR`, edged: id === 'pink' }}
            aside={
              <>
                <h2>Vé {tier}</h2>
                <p>{formatMoney(price)}</p>
              </>
            }
            tone="pink"
            turned
            className={`${board.place} ${styles.image}`}
            src={image}
            width={900}
            height={height}
            loading="lazy"
            alt={alt}
          />
        </article>
      ))}
    </section>
  )
}
