import type { ReactNode } from 'react'
import logoArea75 from '../assets/contact/logo-area-75-white.svg'
import logoPartner from '../assets/contact/logo-partner-white.svg'
import puppetFace from '../assets/contact/puppet-face-210.webp'
import board from '../components/artboard.module.css'
import { Lines } from '../components/Lines'
import styles from './ContactFooter.module.css'

export function ContactFooter() {
  return (
    <footer id="lien-he" className={`${board.board} ${styles.contact}`}>
      <div className={styles.logos}>
        <img
          className={`${board.place} ${styles.partner}`}
          src={logoPartner}
          width={34}
          height={48}
          alt="Logo đơn vị đồng hành"
        />
        <img
          className={`${board.place} ${styles.area75}`}
          src={logoArea75}
          width={109}
          height={48}
          alt="Area 75 Art & Auction"
        />
      </div>

      {/* Các mục trợ giúp và điều khoản chưa có trang riêng nên chưa gắn liên kết. */}
      <Group className={styles.help} title="Trợ giúp:">
        <li>Cách đặt vé ?</li>
        <li>Câu hỏi thường gặp ?</li>
        <li>Hướng dẫn tham quan?</li>
      </Group>
      <Group className={styles.reach} title="Liên hệ:">
        <li>
          <strong>Hotline / Zalo:</strong> <a href="tel:0912061088">091.206.1088</a>
        </li>
        <li>
          <strong>Email:</strong> <a href="mailto:info@area75art.com">info@area75art.com</a>
        </li>
        <li>
          <strong>Website:</strong> <a href="https://area75art.com">area75art.com</a>
        </li>
      </Group>
      <Group className={styles.terms} title="Điều khoản:">
        <li>Chính sách vé</li>
        <li>Chính sách bảo mật</li>
        <li>Quy định tham quan</li>
      </Group>

      <p className={`${board.place} ${styles.thanks}`}>
        <span>
          Cảm ơn bạn đã đồng hành cùng <strong>“ VỌNG BÓNG ”.</strong> Hy vọng{' '}
        </span>
        <Lines
          of={['sự kiện sẽ mang đến cho bạn những trải nghiệm văn hoá', 'đáng nhớ và nhiều cảm xúc đẹp.']}
        />
      </p>
    </footer>
  )
}

function Group({ className, title, children }: { className: string; title: string; children: ReactNode }) {
  return (
    <div className={`${styles.group} ${className}`}>
      <img className={`${board.place} ${styles.face}`} src={puppetFace} width={210} height={190} loading="lazy" alt="" />
      <div className={`${board.place} ${styles.text}`}>
        <h2>{title}</h2>
        <ul>{children}</ul>
      </div>
    </div>
  )
}
