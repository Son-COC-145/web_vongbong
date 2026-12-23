import archLarge from '../assets/home/intro/arch-large.webp'
import archSmall from '../assets/home/intro/arch-small.webp'
import drumLarge from '../assets/home/intro/drum-large.webp'
import drumSmall from '../assets/home/intro/drum-small.webp'
import fanLarge from '../assets/home/intro/fan-large.webp'
import fanSmall from '../assets/home/intro/fan-small.webp'
import fiddleLarge from '../assets/home/intro/fiddle-large.webp'
import fiddleSmall from '../assets/home/intro/fiddle-small.webp'
import hillLarge from '../assets/home/intro/hill-large.webp'
import hillSmall from '../assets/home/intro/hill-small.webp'
import horseLarge from '../assets/home/intro/horse-large.webp'
import horseSmall from '../assets/home/intro/horse-small.webp'
import luteLarge from '../assets/home/intro/lute-large.webp'
import luteSmall from '../assets/home/intro/lute-small.webp'
import ringLarge from '../assets/home/intro/ring-large.webp'
import ringSmall from '../assets/home/intro/ring-small.webp'
import { Fragment, type CSSProperties } from 'react'
import styles from './HeroIntro.module.css'

// Thứ tự từ sau ra trước, giống thứ tự vẽ trong PDF.
const LAYERS = [
  { id: 'horse', small: horseSmall, large: horseLarge },
  { id: 'ring', small: ringSmall, large: ringLarge },
  { id: 'hill', small: hillSmall, large: hillLarge },
  { id: 'lute', small: luteSmall, large: luteLarge },
  { id: 'fan', small: fanSmall, large: fanLarge },
  { id: 'fiddle', small: fiddleSmall, large: fiddleLarge },
  { id: 'arch', small: archSmall, large: archLarge },
  { id: 'drum', small: drumSmall, large: drumLarge },
]

const FAN_SHAPE = { '--shape-small': `url(${fanSmall})`, '--shape-large': `url(${fanLarge})` } as CSSProperties

/** "Lên đèn": bóng rối in trên màn sáng → trống điểm, bóng dội ra → đèn bừng, các hình về chỗ.
    Chỉ có mặt trong lúc chạy hiệu ứng mở trang. */
export function HeroIntro() {
  return (
    <div aria-hidden="true">
      <div className={styles.screen}>
        <i className={styles.ripple} />
        <i className={styles.ripple} />
        <i className={styles.ripple} />
        <img className={`${styles.shadow} ${styles.shadowLeft}`} src={fiddleSmall} alt="" />
        <img className={`${styles.shadow} ${styles.shadowRight}`} src={drumSmall} alt="" />
      </div>
      <div className={styles.layers}>
        {LAYERS.map(({ id, small, large }) => (
          <Fragment key={id}>
            {id === 'fan' && (
              <>
                <i className={`${styles.echo} ${styles.echoLeft}`} style={FAN_SHAPE} />
                <i className={`${styles.echo} ${styles.echoRight}`} style={FAN_SHAPE} />
              </>
            )}
            <picture>
              <source media="(max-width: 699px)" srcSet={small} />
              <img className={`${styles.layer} ${styles[id]}`} src={large} alt="" />
            </picture>
          </Fragment>
        ))}
      </div>
      <div className={styles.dark} />
    </div>
  )
}
