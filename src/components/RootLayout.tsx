import { Outlet, useLocation } from '@tanstack/react-router'
import { Header } from './Header'

export function RootLayout() {
  // Trang múa rối là một sân khấu kín màn hình, có nút về trang chủ riêng.
  const onStage = useLocation({ select: ({ pathname }) => pathname.replace(/\/$/, '') === '/mua-roi' })
  return (
    <>
      {!onStage && <Header />}
      <Outlet />
    </>
  )
}
