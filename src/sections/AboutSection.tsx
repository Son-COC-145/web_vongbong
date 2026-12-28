import figureNghe400 from '../assets/about/figure-nghe-400.webp'
import figureNghe800 from '../assets/about/figure-nghe-800.webp'
import figureSac400 from '../assets/about/figure-sac-400.webp'
import figureSac800 from '../assets/about/figure-sac-800.webp'
import figureThieng400 from '../assets/about/figure-thieng-400.webp'
import figureThieng800 from '../assets/about/figure-thieng-800.webp'
import posterNghe400 from '../assets/about/poster-nghe-400.webp'
import posterNghe800 from '../assets/about/poster-nghe-800.webp'
import posterSac400 from '../assets/about/poster-sac-400.webp'
import posterSac800 from '../assets/about/poster-sac-800.webp'
import posterThieng400 from '../assets/about/poster-thieng-400.webp'
import posterThieng800 from '../assets/about/poster-thieng-800.webp'
import figureNgheFull from '../assets/about/full/figure-nghe.webp'
import figureSacFull from '../assets/about/full/figure-sac.webp'
import figureThiengFull from '../assets/about/full/figure-thieng.webp'
import posterNgheFull from '../assets/about/full/poster-nghe.webp'
import posterSacFull from '../assets/about/full/poster-sac.webp'
import posterThiengFull from '../assets/about/full/poster-thieng.webp'
import motionNgheTall from '../assets/about/motion/nghe-tall.mp4'
import motionNghe from '../assets/about/motion/nghe.mp4'
import motionSacTall from '../assets/about/motion/sac-tall.mp4'
import motionSac from '../assets/about/motion/sac.mp4'
import motionThiengTall from '../assets/about/motion/thieng-tall.mp4'
import motionThieng from '../assets/about/motion/thieng.mp4'
import { Lines } from '../components/Lines'
import { ZoomImage } from '../components/ZoomImage'
import styles from './AboutSection.module.css'

// Các mảng dòng chữ ngắt đúng như bản thiết kế trên desktop; màn hình nhỏ hơn thì chữ chảy tự nhiên.
const LEAD_REST = [
  'thuật hướng đến việc tái hiện và lan',
  'tỏa những giá trị truyền thống',
  'thông qua các loại hình nghệ thuật',
  'biểu diễn, mỹ thuật và tín ngưỡng',
  'dân gian.',
]

const LAYERS_INTRO = [
  'Thông qua ba mạch nội dung Bóng',
  'Nghệ, Bóng Sắc và Bóng Thiêng, sự',
  'kiện mở ra hành trình khám phá đa',
  'chiều về nghệ thuật trình diễn dân',
  'gian, vẻ đẹp văn hóa Hà Thành và',
  'tín ngưỡng truyền thống.',
]

// motion: chuyển động của hình, cắt từ TVC bằng tvc-figures.py
const LAYERS = [
  {
    id: 'nghe',
    title: 'Bóng Nghệ',
    subtitle: 'Nghệ thuật biểu diễn xưa',
    lines: [
      'Nơi rối cạn và ca trù cất lời,',
      'đánh thức những thanh',
      'âm nghệ thuật xưa giữa',
      'nhịp sống hôm nay.',
    ],
    poster: { small: posterNghe400, large: posterNghe800, full: posterNgheFull },
    figure: {
      small: figureNghe400,
      large: figureNghe800,
      full: figureNgheFull,
      height: 745,
      motion: {
        wide: { src: motionNghe, ratio: 16 / 9 },
        tall: { src: motionNgheTall, ratio: 912 / 1080 },
      },
      alt: 'Con rối múa quạt áo xanh, đào nương ca trù và hai con rối kéo nhị, đánh trống',
    },
  },
  {
    id: 'sac',
    title: 'Bóng Sắc',
    subtitle: 'Vẻ đẹp văn hóa Hà Thành',
    lines: [
      'Nét duyên thiếu nữ, phong',
      'thái thanh lịch và tinh hoa',
      'mỹ thuật truyền thống lưu',
      'dấu trong từng đường nét.',
    ],
    poster: { small: posterSac400, large: posterSac800, full: posterSacFull },
    figure: {
      small: figureSac400,
      large: figureSac800,
      full: figureSacFull,
      height: 589,
      motion: {
        wide: { src: motionSac, ratio: 16 / 9 },
        tall: { src: motionSacTall, ratio: 1036 / 1080 },
      },
      alt: 'Bốn thiếu nữ múa đèn lồng, hai bên là người gảy đàn nguyệt và người thổi sáo',
    },
  },
  {
    id: 'thieng',
    title: 'Bóng Thiêng',
    subtitle: 'Tín ngưỡng truyền thống',
    lines: [
      'Không gian của nghi lễ,',
      'sắc màu và những giá trị',
      'tín ngưỡng dân gian được',
      'tiếp nối qua thời gian.',
    ],
    poster: { small: posterThieng400, large: posterThieng800, full: posterThiengFull },
    figure: {
      small: figureThieng400,
      large: figureThieng800,
      full: figureThiengFull,
      height: 900,
      motion: {
        wide: { src: motionThieng, ratio: 16 / 9 },
        tall: { src: motionThiengTall, ratio: 816 / 1080 },
      },
      alt: 'Cô đồng trong trang phục hầu đồng bên ngựa giấy và lầu vàng mã',
    },
  },
]

export function AboutSection() {
  return (
    <section id="gioi-thieu" className={styles.about}>
      <div className={styles.top}>
        <div className={styles.frame}>
          <div className={styles.info}>
            <h2>Về chúng tôi</h2>
            <p className={`${styles.lines} ${styles.lead}`}>
              <span>
                <strong>Vọng Bóng</strong> là sự kiện văn hóa nghệ{' '}
              </span>
              <Lines of={LEAD_REST} />
            </p>
            <div className={styles.when}>
              <p className={styles.time}>
                <span>Thời gian</span> <span>18:00 - 21:00</span>
              </p>
              <p className={styles.date}>
                07
                <svg viewBox="0 0 16 16" role="img" aria-label=" đến ">
                  <path d="M1 1l13 13M14 4v10H4" />
                </svg>
                09.01.2027
              </p>
              <p>75 Hàng Bồ. Hoàn Kiếm. TP Hà Nội</p>
            </div>
          </div>

          <ul className={styles.posters}>
            {LAYERS.map(({ id, title, poster }) => (
              <li key={id}>
                <ZoomImage
                  full={poster.full}
                  tone="pink"
                  src={poster.large}
                  srcSet={`${poster.small} 400w, ${poster.large} 800w`}
                  sizes="(min-width: 1100px) 16vw, (min-width: 700px) 30vw, 62vw"
                  width={800}
                  height={1084}
                  loading="lazy"
                  alt={`Áp phích ${title}`}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={styles.bottom}>
        <div className={styles.frame}>
          <div className={styles.layersHead}>
            <h2 className={styles.layersTitle}>
              Ba lớp <span>“Bóng”</span>
            </h2>
            <p className={`${styles.lines} ${styles.layersIntro}`}>
              <Lines of={LAYERS_INTRO} />
            </p>
          </div>

          <div className={styles.layers}>
            {LAYERS.map(({ id, title, subtitle, lines, figure }) => (
              <article key={id} className={styles[id]}>
                <div className={styles.layerText}>
                  <h3>{title}</h3>
                  <p className={styles.subtitle}>{subtitle}</p>
                  <p className={styles.lines}>
                    <Lines of={lines} />
                  </p>
                </div>
                <ZoomImage
                  full={figure.full}
                  motion={figure.motion}
                  src={figure.large}
                  srcSet={`${figure.small} 400w, ${figure.large} 800w`}
                  sizes="(min-width: 1100px) 20vw, (min-width: 700px) 30vw, 80vw"
                  width={800}
                  height={figure.height}
                  loading="lazy"
                  alt={figure.alt}
                />
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
