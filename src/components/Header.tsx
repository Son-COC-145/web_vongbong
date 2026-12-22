import { linkOptions, useLinkProps } from '@tanstack/react-router'
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import logoArea75 from '../assets/home/logo-area-75.webp'
import logoPartner from '../assets/home/logo-partner.webp'
import logoVongBong from '../assets/home/logo-vong-bong-small.webp'
import styles from './Header.module.css'
import { useScrollHeader } from './useScrollHeader'

const NAV_ITEMS = [
  { id: '', label: 'Trang chủ' },
  { id: 'gioi-thieu', label: 'Giới thiệu' },
  { id: 'hang-muc', label: 'Hạng mục' },
  { id: 'hoat-dong', label: 'Hoạt động' },
  { id: 'dat-ve', label: 'Đặt vé' },
  { id: 'lien-he', label: 'Liên hệ' },
]

const SECTION_IDS = NAV_ITEMS.map(({ id }) => id).filter(Boolean)

type OnNavigate = (event: MouseEvent, id: string) => void

type NavLinkProps = {
  id: string
  children: ReactNode
  className?: string
  current?: boolean
  onNavigate: OnNavigate
}

// Không dùng <Link> vì nó tự gắn aria-current theo đường dẫn, còn ở đây tô theo phần đang xem.
function NavLink({ id, children, className, current = false, onNavigate }: NavLinkProps) {
  const props = useLinkProps({
    ...linkOptions({ to: '/', hash: id || undefined }),
    onClick: (event: MouseEvent) => onNavigate(event, id),
  })
  return (
    <a {...props} className={className} aria-current={current ? 'location' : undefined}>
      {children}
    </a>
  )
}

type MenuProps = {
  id: string
  label: string
  current: string | null
  hidden?: boolean
  onNavigate: OnNavigate
}

function Menu({ id, label, current, hidden = false, onNavigate }: MenuProps) {
  const [open, setOpen] = useState(false)

  if (hidden && open) setOpen(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={id}
        aria-label={open ? 'Đóng menu' : 'Mở menu'}
        onClick={() => setOpen((value) => !value)}
      >
        <span />
        <span />
        <span />
      </button>

      <nav id={id} className={styles.nav} data-open={open} aria-label={label}>
        <ul>
          {NAV_ITEMS.map((item) => (
            <li key={item.label}>
              <NavLink
                id={item.id}
                current={item.id === current}
                onNavigate={(event, target) => {
                  setOpen(false)
                  onNavigate(event, target)
                }}
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}

export function Header() {
  const { visible, current, onNavigate } = useScrollHeader(SECTION_IDS)

  return (
    <>
      {/* Thanh gọn, không có trong thiết kế: chỉ hiện khi cuộn lên ở giữa trang. */}
      <div className={styles.sticky}>
        <div className={styles.bar} data-visible={visible} inert={!visible}>
          <NavLink id="" className={styles.barLogo} onNavigate={onNavigate}>
            <img src={logoVongBong} width={420} height={296} alt="Vọng Bóng, về đầu trang" />
          </NavLink>
          <Menu id="bar-nav" label="Menu nhanh" current={current} hidden={!visible} onNavigate={onNavigate} />
        </div>
      </div>

      <header className={styles.header}>
        <div className={styles.logos}>
          <img className={styles.vongBong} src={logoVongBong} width={420} height={296} alt="Vọng Bóng" />
          <img className={styles.partner} src={logoPartner} width={141} height={198} alt="Logo đơn vị đồng hành" />
          <img className={styles.area75} src={logoArea75} width={446} height={197} alt="Area 75 Art & Auction" />
        </div>
        <Menu id="main-nav" label="Menu chính" current={current} onNavigate={onNavigate} />
      </header>
    </>
  )
}
