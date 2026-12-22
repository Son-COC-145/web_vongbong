import logo480 from '../assets/home/logo-vong-bong-480.webp'
import logo960 from '../assets/home/logo-vong-bong-960.webp'
import left1400 from '../assets/home/scene-left-1400.webp'
import left2200 from '../assets/home/scene-left-2200.webp'
import left800 from '../assets/home/scene-left-800.webp'
import right1400 from '../assets/home/scene-right-1400.webp'
import right2200 from '../assets/home/scene-right-2200.webp'
import right800 from '../assets/home/scene-right-800.webp'
import styles from './HeroSection.module.css'

export function HeroSection() {
  return (
    <section className={styles.hero}>
      <div className={styles.content}>
        <h1 className={styles.logo}>
          <img
            src={logo960}
            srcSet={`${logo480} 480w, ${logo960} 960w`}
            sizes="(min-width: 1100px) 19vw, 260px"
            width={960}
            height={676}
            alt="Vọng Bóng – Sự kiện trình diễn nghệ thuật"
          />
        </h1>
        <p className={styles.intro}>
          Chào mừng bạn đến với VỌNG BÓNG – nơi những dấu ấn văn hóa từ quá khứ gặp gỡ nhịp sống hiện
          tại. Cùng khám phá, cảm nhận và lưu giữ những vẻ đẹp nghệ thuật truyền thống Việt Nam. Hãy
          cùng chúng tôi tìm về những giá trị xưa trong một&nbsp;diện mạo mới!
        </p>
      </div>

      <div className={styles.scene}>
        <img
          className={styles.right}
          src={right1400}
          srcSet={`${right800} 800w, ${right1400} 1400w, ${right2200} 2200w`}
          sizes="(min-width: 700px) 58vw, 100vw"
          width={1400}
          height={1124}
          alt="Các con rối kéo nhị, đánh trống và ngựa trên nền vòng cung hồng, vàng"
        />
        <img
          className={styles.left}
          src={left1400}
          srcSet={`${left800} 800w, ${left1400} 1400w, ${left2200} 2200w`}
          sizes="(min-width: 700px) 54vw, 100vw"
          width={1400}
          height={1246}
          fetchPriority="high"
          alt="Con rối múa quạt trong tà áo xanh, phía sau là thiếu nữ gảy đàn nguyệt"
        />
      </div>
    </section>
  )
}
