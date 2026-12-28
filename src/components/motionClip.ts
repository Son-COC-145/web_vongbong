type Clip = { src: string; ratio: number }

/** Đoạn phim của một hình. `tall`: bản cắt sát hình cho điện thoại, vì khung 16:9 trên màn hình dọc quá nhỏ. */
export type LightboxMotion = { wide: Clip; tall: Clip }

export const isReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Bản phim hợp với màn hình lúc này (cùng mốc với CSS). Máy tắt hiệu ứng chuyển động thì không có phim, chỉ phóng to hình. */
export function pickClip(motion?: LightboxMotion) {
  if (!motion || isReduced()) return undefined
  return window.matchMedia('(max-width: 699px)').matches ? motion.tall : motion.wide
}
