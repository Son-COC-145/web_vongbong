import archLarge from '../assets/home/intro/arch-large.webp'
import archSmall from '../assets/home/intro/arch-small.webp'
import drumLarge from '../assets/home/intro/drum-large.webp'
import drumMonoLarge from '../assets/home/intro/drum-mono-large.webp'
import drumMonoSmall from '../assets/home/intro/drum-mono-small.webp'
import drumSmall from '../assets/home/intro/drum-small.webp'
import fanLarge from '../assets/home/intro/fan-large.webp'
import fanMonoLarge from '../assets/home/intro/fan-mono-large.webp'
import fanMonoSmall from '../assets/home/intro/fan-mono-small.webp'
import fanSmall from '../assets/home/intro/fan-small.webp'
import fiddleLarge from '../assets/home/intro/fiddle-large.webp'
import fiddleSmall from '../assets/home/intro/fiddle-small.webp'
import hillLarge from '../assets/home/intro/hill-large.webp'
import hillSmall from '../assets/home/intro/hill-small.webp'
import horseLarge from '../assets/home/intro/horse-large.webp'
import horseSmall from '../assets/home/intro/horse-small.webp'
import luteLarge from '../assets/home/intro/lute-large.webp'
import luteMonoLarge from '../assets/home/intro/lute-mono-large.webp'
import luteMonoSmall from '../assets/home/intro/lute-mono-small.webp'
import luteSmall from '../assets/home/intro/lute-small.webp'
import ringLarge from '../assets/home/intro/ring-large.webp'
import ringSmall from '../assets/home/intro/ring-small.webp'
import { Fragment, type CSSProperties } from 'react'
import styles from './HeroIntro.module.css'
import heroStyles from './HeroSection.module.css'
import { keepInStep } from './rocking'

type Source = { small: string; large: string }

// Thứ tự từ sau ra trước, giống thứ tự vẽ trong PDF.
// mono: bản đen trắng, đứng trên sân khấu trước khi lên đèn; trùng khít từng điểm với bản màu.
const LAYERS: (Source & { id: string; mono?: Source })[] = [
  { id: 'horse', small: horseSmall, large: horseLarge },
  { id: 'ring', small: ringSmall, large: ringLarge },
  { id: 'hill', small: hillSmall, large: hillLarge },
  { id: 'lute', small: luteSmall, large: luteLarge, mono: { small: luteMonoSmall, large: luteMonoLarge } },
  { id: 'fan', small: fanSmall, large: fanLarge, mono: { small: fanMonoSmall, large: fanMonoLarge } },
  { id: 'fiddle', small: fiddleSmall, large: fiddleLarge },
  { id: 'arch', small: archSmall, large: archLarge },
  { id: 'drum', small: drumSmall, large: drumLarge, mono: { small: drumMonoSmall, large: drumMonoLarge } },
]

// Mỗi nhịp một vòng dội chậm
const DRUM_BEATS = ['0.12s', 'var(--lights-on)']

const FAN_SHAPE = { '--shape-small': `url(${fanSmall})`, '--shape-large': `url(${fanLarge})` } as CSSProperties

function Puppet({ small, large, className, rocking }: Source & { className?: string; rocking?: boolean }) {
  return (
    <picture>
      <source media="(max-width: 699px)" srcSet={small} />
      <img ref={rocking ? keepInStep : undefined} className={rocking ? heroStyles.rocking : className} src={large} alt="" />
    </picture>
  )
}

/** "Lên đèn": nhịp 1: ba con rối đen trắng hiện ra ngay, đèn sáng dần → nhịp 2: lên màu, về chỗ.
    Chỉ có mặt trong lúc chạy hiệu ứng mở trang. */
export function HeroIntro() {
  return (
    <div aria-hidden="true">
      <div className={styles.screen}>
        {DRUM_BEATS.map((beat) => (
          <i key={beat} className={styles.ripple} style={{ '--beat': beat } as CSSProperties} />
        ))}
      </div>
      <div className={styles.layers}>
        {LAYERS.map(({ id, small, large, mono }) => (
          <Fragment key={id}>
            {id === 'fan' && (
              <>
                <i className={`${styles.echo} ${styles.echoLeft}`} style={FAN_SHAPE} />
                <i className={`${styles.echo} ${styles.echoRight}`} style={FAN_SHAPE} />
              </>
            )}
            <div className={`${styles.layer} ${styles[id]}`}>
              <Puppet small={small} large={large} className={mono && styles.colour} rocking={id === 'fiddle'} />
              {mono && <Puppet {...mono} className={styles.mono} />}
            </div>
          </Fragment>
        ))}
      </div>
      <div className={styles.dark}>
        <i className={styles.shade} />
        <i className={styles.shade} />
      </div>
    </div>
  )
}
