import { Link, linkOptions } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import logoArea75 from '../assets/home/logo-area-75.webp'
import logoPartner from '../assets/home/logo-partner.webp'
import logoVongBong from '../assets/home/logo-vong-bong-small.webp'
import styles from './Header.module.css'

const NAV_ITEMS = linkOptions([
  { to: '/', label: 'Trang chủ' },
  { to: '/', hash: 'gioi-thieu', label: 'Giới thiệu' },
  { to: '/', hash: 'hang-muc', label: 'Hạng mục' },
  { to: '/', hash: 'hoat-dong', label: 'Hoạt động' },
  { to: '/', hash: 'dat-ve', label: 'Đặt vé' },
  { to: '/', hash: 'lien-he', label: 'Liên hệ' },
])

export function Header() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <header className={styles.header}>
      <div className={styles.logos}>
        <img className={styles.vongBong} src={logoVongBong} width={420} height={296} alt="Vọng Bóng" />
        <img className={styles.partner} src={logoPartner} width={141} height={198} alt="Logo đơn vị đồng hành" />
        <img className={styles.area75} src={logoArea75} width={446} height={197} alt="Area 75 Art & Auction" />
      </div>

      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls="main-nav"
        aria-label={open ? 'Đóng menu' : 'Mở menu'}
        onClick={() => setOpen((value) => !value)}
      >
        <span />
        <span />
        <span />
      </button>

      <nav id="main-nav" className={styles.nav} data-open={open} aria-label="Menu chính">
        <ul>
          {NAV_ITEMS.map(({ label, ...link }) => (
            <li key={label}>
              <Link {...link} activeOptions={{ exact: true, includeHash: true }} onClick={() => setOpen(false)}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
