import logo480 from '../assets/home/logo-vong-bong-480.webp'
import logo960 from '../assets/home/logo-vong-bong-960.webp'
import scene1310 from '../assets/home/scene-1310.webp'
import scene2620 from '../assets/home/scene-2620.webp'
import scene3930 from '../assets/home/scene-3930.webp'
import { Lines } from '../components/Lines'
import { HeroIntro } from './HeroIntro'
import styles from './HeroSection.module.css'
import { useHeroIntro } from './useHeroIntro'
import { useHeroSound } from './useHeroSound'

const INTRO = [
  'Chào mừng bạn đến với VỌNG BÓNG – nơi những',
  'dấu ấn văn hóa từ quá khứ gặp gỡ nhịp sống hiện',
  'tại. Cùng khám phá, cảm nhận và lưu giữ những',
  'vẻ đẹp nghệ thuật truyền thống Việt Nam. Hãy',
  'cùng chúng tôi tìm về những giá trị xưa trong',
  'một diện mạo mới!',
]

export function HeroSection() {
  const { phase, wasSkipped, heroRef, finish, skip, play, canPlay } = useHeroIntro()
  const sound = useHeroSound({ heroRef, waiting: phase === 'gate', playing: phase === 'playing', wasSkipped, canPlay, play })
  const soundLabel = sound.on ? 'Tắt tiếng' : canPlay ? 'Xem lại mở màn có tiếng' : 'Nghe tiếng mở màn'

  return (
    <section ref={heroRef} className={styles.hero}>
      <div className={styles.content}>
        <h1 className={styles.logo}>
          <img
            src={logo960}
            srcSet={`${logo480} 480w, ${logo960} 960w`}
            sizes="(min-width: 1100px) 19vw, 72vw"
            width={960}
            height={676}
            alt="Vọng Bóng – Sự kiện trình diễn nghệ thuật"
          />
        </h1>
        <p className={styles.intro}>
          <Lines of={INTRO} />
        </p>
      </div>

      <img
        className={styles.scene}
        src={scene2620}
        srcSet={`${scene1310} 1310w, ${scene2620} 2620w, ${scene3930} 3930w`}
        sizes="137vw"
        width={2620}
        height={934}
        fetchPriority="high"
        alt="Thiếu nữ gảy đàn nguyệt, con rối múa quạt áo xanh, rối kéo nhị, rối đánh trống và ngựa trên nền vòng cung hồng, vàng"
        onAnimationEnd={finish}
      />
      {phase !== 'done' && (
        <>
          <HeroIntro />
          {/* Cả màn hình tối là nút, bấm đâu cũng lên đèn */}
          <button type="button" className={styles.gate} disabled={phase !== 'gate'} onClick={sound.perform}>
            <span>Lên đèn</span>
          </button>
        </>
      )}

      <div className={styles.controls}>
        {phase !== 'gate' && (
          <button
            type="button"
            aria-label={soundLabel}
            title={soundLabel}
            onClick={sound.on ? sound.silence : sound.perform}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
              <path d={sound.on ? 'M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11' : 'M16 9.5l5 5M21 9.5l-5 5'} />
            </svg>
          </button>
        )}
        {phase !== 'done' && (
          <button type="button" className={styles.skip} onClick={skip}>
            Bỏ qua
          </button>
        )}
      </div>
    </section>
  )
}
