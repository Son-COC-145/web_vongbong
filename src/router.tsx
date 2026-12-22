import { createRootRoute, createRoute, createRouter, redirect } from '@tanstack/react-router'
import { RootLayout } from './components/RootLayout'
import { HomePage } from './pages/HomePage'
import { PlaceholderPage } from './pages/PlaceholderPage'

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: () => (
    <PlaceholderPage title="Không tìm thấy trang" message="Đường dẫn này không tồn tại." />
  ),
})

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: HomePage,
})

// Phần giới thiệu nằm trong trang chủ, đường dẫn này chỉ để chuyển tới đúng chỗ.
const aboutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/gioi-thieu',
  beforeLoad: () => {
    throw redirect({ to: '/', hash: 'gioi-thieu' })
  },
})

// Các phần dưới đây chưa có thiết kế. Khi có, dựng thành section trong HomePage như phần giới thiệu.
const contentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/noi-dung',
  component: () => <PlaceholderPage title="Nội dung" />,
})

const activitiesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/hoat-dong',
  component: () => <PlaceholderPage title="Hoạt động" />,
})

const ticketsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/dat-ve',
  component: () => <PlaceholderPage title="Đặt vé" />,
})

const contactRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/lien-he',
  component: () => <PlaceholderPage title="Liên hệ" />,
})

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    homeRoute,
    aboutRoute,
    contentRoute,
    activitiesRoute,
    ticketsRoute,
    contactRoute,
  ]),
  scrollRestoration: true,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
