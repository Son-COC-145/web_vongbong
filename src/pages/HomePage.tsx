import { AboutSection } from '../sections/AboutSection'
import { ContactFooter } from '../sections/ContactFooter'
import { HeroSection } from '../sections/HeroSection'
import { ProgramSection } from '../sections/ProgramSection'
import { TicketsSection } from '../sections/TicketsSection'
import { TrailerSection } from '../sections/TrailerSection'

// Một trang dài, mỗi phần là một bản thiết kế trong image/web.pdf, nối tiếp nhau khi cuộn.
export function HomePage() {
  return (
    <>
      <main>
        <HeroSection />
        <AboutSection />
        <ProgramSection />
        <TrailerSection />
        <TicketsSection />
      </main>
      <ContactFooter />
    </>
  )
}
