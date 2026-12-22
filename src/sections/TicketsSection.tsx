import puppetFace from '../assets/contact/puppet-face-210.webp'
import ticketFan1600 from '../assets/tickets/ticket-fan-1600.webp'
import ticketFan800 from '../assets/tickets/ticket-fan-800.webp'
import ticketGreen from '../assets/tickets/ticket-green-900.webp'
import ticketPink from '../assets/tickets/ticket-pink-900.webp'
import ticketYellow from '../assets/tickets/ticket-yellow-900.webp'
import ticketFanFull from '../assets/tickets/full/ticket-fan.webp'
import ticketGreenFull from '../assets/tickets/full/ticket-green.webp'
import ticketPinkFull from '../assets/tickets/full/ticket-pink.webp'
import ticketYellowFull from '../assets/tickets/full/ticket-yellow.webp'
import board from '../components/artboard.module.css'
import { Lines } from '../components/Lines'
import { ZoomImage } from '../components/ZoomImage'
import styles from './TicketsSection.module.css'

// Hạng vé và mã vé theo hình quạt vé (khách chốt), không theo phần chữ của PDF.
const TICKETS = [
  {
    id: 'green',
    tier: 'VB',
    code: 'BT — 003',
    includes: ['Thưởng thức trình diễn', 'nghệ thuật'],
    inline: true,
    image: ticketGreen,
    full: ticketGreenFull,
    height: 411,
    alt: 'Vé màu xanh in hình con rối múa quạt',
  },
  {
    id: 'pink',
    tier: 'VIP 1',
    code: 'BS — 003',
    includes: ['Trình diễn nghệ thuật', 'Không gian Văn hóa'],
    image: ticketPink,
    full: ticketPinkFull,
    height: 410,
    alt: 'Vé màu hồng in hình các thiếu nữ múa đèn lồng',
  },
  {
    id: 'yellow',
    tier: 'VIP 2',
    code: 'BT — 003',
    includes: ['Trình diễn nghệ thuật', 'Không gian Văn hóa', 'Hoạt động trải nghiệm'],
    image: ticketYellow,
    full: ticketYellowFull,
    height: 410,
    alt: 'Vé màu vàng in hình cô đồng',
  },
]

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

      {TICKETS.map(({ id, tier, code, includes, inline, image, full, height, alt }) => (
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
            <p className={inline ? styles.sentence : styles.list}>
              <Lines of={includes} />
            </p>
          </div>
          <ZoomImage
            full={full}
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
