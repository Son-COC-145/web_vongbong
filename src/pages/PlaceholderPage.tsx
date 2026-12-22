import { Link } from '@tanstack/react-router'
import styles from './PlaceholderPage.module.css'

interface PlaceholderPageProps {
  title: string
  message?: string
}

export function PlaceholderPage({
  title,
  message = 'Nội dung đang được cập nhật.',
}: PlaceholderPageProps) {
  return (
    <main className={styles.page}>
      <h1>{title}</h1>
      <p>{message}</p>
      <Link to="/">Về trang chủ</Link>
    </main>
  )
}
