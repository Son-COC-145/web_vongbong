import fiddlerLarge from '../assets/home/intro/fiddle-large.webp'
import fiddlerSmall from '../assets/home/intro/fiddle-small.webp'
import logo480 from '../assets/home/logo-vong-bong-480.webp'
import logo960 from '../assets/home/logo-vong-bong-960.webp'
import back1310 from '../assets/home/scene-back-1310.webp'
import back2620 from '../assets/home/scene-back-2620.webp'
import back3930 from '../assets/home/scene-back-3930.webp'
import front333 from '../assets/home/scene-front-333.webp'
import front666 from '../assets/home/scene-front-666.webp'
import front999 from '../assets/home/scene-front-999.webp'
import { Lines } from '../components/Lines'
import { HeroIntro } from './HeroIntro'
import styles from './HeroSection.module.css'
import { keepInStep } from './rocking'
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

      {/* Từ sau ra trước: nền cảnh, rối kéo nhị luôn lắc nhẹ, rối đánh trống cùng vòng cung che phía trước */}
      <div
        className={styles.scene}
        role="img"
        aria-label="Thiếu nữ gảy đàn nguyệt, con rối múa quạt áo xanh, rối kéo nhị, rối đánh trống và ngựa trên nền vòng cung hồng, vàng"
        onAnimationEnd={finish}
      >
        <img
          className={styles.back}
          src={back2620}
          srcSet={`${back1310} 1310w, ${back2620} 2620w, ${back3930} 3930w`}
          sizes="137vw"
          width={2620}
          height={934}
          fetchPriority="high"
          alt=""
        />
        <img
          ref={keepInStep}
          className={`${styles.fiddler} ${styles.rocking}`}
          src={fiddlerLarge}
          srcSet={`${fiddlerSmall} 272w, ${fiddlerLarge} 567w`}
          sizes="24vw"
          width={567}
          height={750}
          alt=""
        />
        <img
          className={styles.front}
          src={front666}
          srcSet={`${front333} 333w, ${front666} 666w, ${front999} 999w`}
          sizes="35vw"
          width={666}
          height={532}
          alt=""
        />
      </div>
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
