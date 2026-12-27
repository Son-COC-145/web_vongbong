import lutePlayer1200 from '../assets/program/lute-player-1200.webp'
import lutePlayer600 from '../assets/program/lute-player-600.webp'
import performance1440 from '../assets/program/performance-1440.webp'
import performance720 from '../assets/program/performance-720.webp'
import rings from '../assets/program/rings-618.webp'
import spaceConcert from '../assets/program/space-concert-600.webp'
import spaceGallery from '../assets/program/space-gallery-600.webp'
import spaceLanterns from '../assets/program/space-lanterns-600.webp'
import spacePainting from '../assets/program/space-painting-600.webp'
import spacePuppets from '../assets/program/space-puppets-600.webp'
import workshop1200 from '../assets/program/workshop-1200.webp'
import workshop600 from '../assets/program/workshop-600.webp'
import lutePlayerFull from '../assets/program/full/lute-player.webp'
import performanceDancers from '../assets/program/full/performance-dancers.webp'
import performanceMusicians from '../assets/program/full/performance-musicians.webp'
import performancePuppets from '../assets/program/full/performance-puppets.webp'
import spaceConcertFull from '../assets/program/full/space-concert.webp'
import spaceGalleryFull from '../assets/program/full/space-gallery.webp'
import spaceLanternsFull from '../assets/program/full/space-lanterns.webp'
import spacePaintingFull from '../assets/program/full/space-painting.webp'
import spacePuppetsFull from '../assets/program/full/space-puppets.webp'
import workshopEmbroidery from '../assets/program/full/workshop-embroidery-1600.webp'
import workshopPaintings from '../assets/program/full/workshop-paintings-1600.webp'
import workshopStage from '../assets/program/full/workshop-stage-1600.webp'
import workshopStone from '../assets/program/full/workshop-stone-1600.webp'
import workshopFull from '../assets/program/full/workshop.webp'
import board from '../components/artboard.module.css'
import { Lines } from '../components/Lines'
import { ZoomImage } from '../components/ZoomImage'
import styles from './ProgramSection.module.css'

const PERFORMANCE = ['Nét đẹp, bóng hình', 'Hà thành xưa qua', 'các tiết mục biểu', 'diễn chuyên nghiệp']

/* Từng khung tròn, giữ viền hồng (performance-photos.py) */
const PHOTO_RATIO = 1262 / 1152
const PERFORMANCE_PHOTOS = [
  { src: performancePuppets, alt: 'Rối kéo nhị và rối đánh trống', ratio: PHOTO_RATIO },
  { src: performanceMusicians, alt: 'Ba nghệ nhân chơi nhạc cụ', ratio: PHOTO_RATIO },
  { src: performanceDancers, alt: 'Rối múa quạt trước khán giả', ratio: PHOTO_RATIO },
]

const WORKSHOP = [
  'Trực tiếp tham gia',
  'các hoạt động sáng',
  'tạo, khám phá và',
  'cảm nhận văn hóa',
  'truyền thống qua trải',
  'nghiệm thực tế.',
]

/* Ảnh chụp khách đưa 28/12/2026, theo thứ tự 1 đến 4 */
const WORKSHOP_PHOTOS = [
  { src: workshopEmbroidery, alt: 'Cô gái mặc áo dài vàng được hướng dẫn thêu trên khung vải', ratio: 2048 / 1365 },
  { src: workshopStone, alt: 'Bàn tay viết chữ trắng lên viên đá màu xanh', ratio: 2048 / 1365 },
  { src: workshopStage, alt: 'Khán giả ngồi xem bốn người biểu diễn dưới khung tre', ratio: 2048 / 1345 },
  { src: workshopPaintings, alt: 'Hai cô gái ngắm dãy tranh treo tường', ratio: 2048 / 1365 },
]

const SPACE = [
  'Không gian lưu giữ',
  'và giới thiệu những',
  'dấu ấn nghệ thuật,',
  'mỹ thuật và nét',
  'đẹp văn hóa xưa.',
]

export function ProgramSection() {
  return (
    <section id="hang-muc" className={`${board.board} ${styles.program}`}>
      {/* Nền hồng, kem và hai vòng tròn: đường nét lấy từ PDF */}
      <svg className={styles.backdrop} viewBox="0 0 1920 1080" aria-hidden="true">
        <path fill="var(--pink)" d="M0 0H893V1080H0Z" />
        <g fill="var(--cream-warm)">
          <path
            fillOpacity="0.2"
            d="M1352 -2V1082H745V1079H574.5C416.8 1040.5 299.6 898.3 299.6 728.7C299.6 563.3 411.2 423.9 563.1 381.7C560.4 363.8 559 345.5 559 326.8C559 182.4 644 57.8 766.7 .4L772 -2Z"
          />
          <path
            fillOpacity="0.2"
            d="M1386 -2V1082H781V1079H610.1C452.7 1040.5 335.8 898.3 335.8 728.7C335.8 563.3 447.1 423.9 598.8 381.7C596 363.8 594.6 345.5 594.6 326.8C594.6 182.4 679.4 57.8 801.9 .4L807 -2Z"
          />
          <path d="M1436 -2V1082H674L660 1078.8C502.6 1040.5 385.7 898.6 385.7 729.4C385.7 564.2 497 425.1 648.7 382.9C645.9 365 644.5 346.8 644.5 328.2C644.5 184 729.4 59.6 851.8 2.3L861 -2Z" />
        </g>
        <image href={rings} x="262.9" y="-0.2" width="1088.5" height="1083.3" opacity="0.06" />
      </svg>

      <h2 className={`${board.place} ${styles.title}`}>Hạng mục</h2>
      <ZoomImage
        full={lutePlayerFull}
        className={`${board.place} ${styles.lutePlayer}`}
        src={lutePlayer1200}
        srcSet={`${lutePlayer600} 600w, ${lutePlayer1200} 1200w`}
        sizes="(min-width: 1100px) 31vw, (min-width: 700px) 56vw, 84vw"
        width={1200}
        height={1620}
        loading="lazy"
        alt="Thiếu nữ gảy đàn nguyệt theo phong cách tranh dân gian"
      />

      <article className={styles.performance}>
        <ZoomImage
          details={PERFORMANCE_PHOTOS}
          className={`${board.place} ${styles.performanceImage}`}
          src={performance1440}
          srcSet={`${performance720} 720w, ${performance1440} 1440w`}
          sizes="(min-width: 1100px) 38vw, 100vw"
          width={1440}
          height={653}
          loading="lazy"
          alt="Ba khung tròn: rối kéo nhị và đánh trống, ba nghệ nhân chơi nhạc cụ, rối múa quạt trước khán giả"
        />
        <div className={`${board.place} ${styles.text} ${styles.performanceText}`}>
          <h3>Biểu diễn</h3>
          <p>
            <Lines of={PERFORMANCE} />
          </p>
        </div>
      </article>

      <article className={styles.workshop}>
        <ZoomImage
          full={workshopFull}
          details={WORKSHOP_PHOTOS}
          className={`${board.place} ${styles.workshopImage}`}
          src={workshop1200}
          srcSet={`${workshop600} 600w, ${workshop1200} 1200w`}
          sizes="(min-width: 1100px) 31vw, (min-width: 700px) 56vw, 90vw"
          width={1200}
          height={1039}
          loading="lazy"
          alt="Cô gái đội mấn cúi làm thủ công, xung quanh là ảnh bàn tay, tượng nhỏ và tranh tròn"
        />
        <div className={`${board.place} ${styles.text} ${styles.workshopText}`}>
          <h3>
            <Lines of={['Hoạt động', 'trải nghiệm']} />
          </h3>
          <p>
            <Lines of={WORKSHOP} />
          </p>
        </div>
      </article>

      <article className={styles.space}>
        <div className={`${board.place} ${styles.text} ${styles.spaceText}`}>
          <h3>
            <Lines of={['Không gian', 'văn hóa']} />
          </h3>
          <p>
            <Lines of={SPACE} />
          </p>
        </div>
        <div className={styles.photos}>
          <div>
            <Photo className={styles.lanterns} src={spaceLanterns} full={spaceLanternsFull} height={606} alt="Trần treo đèn lồng kính" />
            <Photo className={styles.gallery} src={spaceGallery} full={spaceGalleryFull} height={612} alt="Khách xem dãy tranh treo tường" />
          </div>
          <div>
            <Photo className={styles.puppets} src={spacePuppets} full={spacePuppetsFull} height={397} alt="Bốn con rối trên sân khấu" />
            <Photo className={styles.concert} src={spaceConcert} full={spaceConcertFull} height={408} alt="Khán giả ngồi nghe hát trong phòng" />
            <Photo className={styles.painting} src={spacePainting} full={spacePaintingFull} height={399} alt="Khách ngắm bức tranh tròn" />
          </div>
        </div>
      </article>
    </section>
  )
}

type PhotoProps = { className: string; src: string; full: string; height: number; alt: string }

function Photo({ className, ...photo }: PhotoProps) {
  return <ZoomImage className={`${board.place} ${className}`} width={600} loading="lazy" {...photo} />
}
