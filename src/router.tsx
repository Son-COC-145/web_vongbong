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

// Mọi phần nằm chung trong trang chủ; các đường dẫn này chỉ để chuyển tới đúng chỗ.
const sectionRoute = <T extends string>(path: T, hash: string) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path,
    beforeLoad: () => {
      throw redirect({ to: '/', hash })
    },
  })

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    homeRoute,
    sectionRoute('/gioi-thieu', 'gioi-thieu'),
    sectionRoute('/noi-dung', 'hang-muc'),
    sectionRoute('/hang-muc', 'hang-muc'),
    sectionRoute('/hoat-dong', 'hoat-dong'),
    sectionRoute('/dat-ve', 'dat-ve'),
    sectionRoute('/lien-he', 'lien-he'),
  ]),
  scrollRestoration: true,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
