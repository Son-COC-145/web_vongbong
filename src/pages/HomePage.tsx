import { AboutSection } from '../sections/AboutSection'
import { HeroSection } from '../sections/HeroSection'

// Một trang dài, mỗi phần là một bản thiết kế trong image/pageN, nối tiếp nhau khi cuộn.
export function HomePage() {
  return (
    <main>
      <HeroSection />
      <AboutSection />
    </main>
  )
}
