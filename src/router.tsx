import { createRootRoute, createRoute, createRouter, lazyRouteComponent, redirect } from '@tanstack/react-router'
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

// Trang riêng, tải riêng: trang chủ không phải mang theo mã và hình của phần múa rối.
const puppetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/mua-roi',
  component: lazyRouteComponent(() => import('./puppet/PuppetPage'), 'PuppetPage'),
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
    puppetRoute,
    sectionRoute('/gioi-thieu', 'gioi-thieu'),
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
