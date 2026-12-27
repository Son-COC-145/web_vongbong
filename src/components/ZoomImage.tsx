import { useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Lightbox, type LightboxDetail, type LightboxTone } from './Lightbox'
import styles from './ZoomImage.module.css'

type ZoomImageProps = Omit<ComponentProps<'img'>, 'width' | 'height' | 'ref'> & {
  width: number
  height: number
  alt: string
  /** Bản lớn để phóng to, cùng khung cắt với ảnh nhỏ (xem export-full.py). Bỏ trống thì vào thẳng các hình trong `details`. */
  full?: string
  /** Màu nền khi phóng to: theo nền của section, vì nhiều ảnh có nền trong suốt. */
  tone?: LightboxTone
  /** Ảnh nhỏ nằm ngang (xoay 90 độ), bản lớn đứng thẳng. */
  turned?: boolean
  /** Mặt còn lại (vé): bấm vào ảnh lớn thì lật qua lại, bấm ra ngoài mới đóng. */
  otherSide?: { src: string; alt: string }
  /** Nội dung hiện cạnh ảnh lớn. */
  aside?: ReactNode
  /** Ảnh ghép nhiều hình: bấm vào ảnh lớn thì hiện lần lượt từng hình, bấm ra ngoài mới đóng. */
  details?: LightboxDetail[]
}

/** Ảnh nổi rõ lên khi trỏ chuột, bấm vào thì phóng to kín màn hình.
    Vẫn là một thẻ <img> duy nhất nên không ảnh hưởng tới cách đặt hình của section. */
export function ZoomImage({ full, tone = 'cream', turned = false, otherSide, aside, details, className = '', ...image }: ZoomImageProps) {
  const thumb = useRef<HTMLImageElement>(null)
  const [open, setOpen] = useState(false)

  // Tải trước bản lớn ngay khi trỏ vào, để lúc bấm là có.
  const preload = () => {
    if (full) new Image().src = full
    if (otherSide) new Image().src = otherSide.src
    details?.forEach((detail) => (new Image().src = detail.src))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    setOpen(true)
  }

  return (
    <>
      <img
        {...image}
        ref={thumb}
        className={`${styles.zoomable} ${className}`}
        data-open={open}
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-description="Bấm để phóng to"
        onPointerEnter={preload}
        onFocus={preload}
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {open &&
        createPortal(
          <Lightbox
            thumb={thumb}
            src={full}
            alt={image.alt}
            ratio={turned ? image.height / image.width : image.width / image.height}
            tone={tone}
            turned={turned}
            otherSide={otherSide}
            aside={aside}
            details={details}
            onClose={() => setOpen(false)}
          />,
          document.body,
        )}
    </>
  )
}
