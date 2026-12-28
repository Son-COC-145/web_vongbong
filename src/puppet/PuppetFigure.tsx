import { useImperativeHandle, useRef, type Ref } from 'react'
import styles from './PuppetFigure.module.css'
import type { Pose, Puppet } from './rig'

export type FigureHandle = { show: (pose: Pose, floor: number) => void }

/** Bóng lệch màu của thiết kế: một lớp mờ và một lớp đậm, vẽ sau lưng tất cả các khớp. */
const LAYERS = ['faint', 'solid', 'colour'] as const

/** Con rối ghép từ các khớp. Dáng mới được ghi thẳng vào style, không qua React, để chạy đủ 60 hình/giây. */
export function PuppetFigure({ puppet, ref }: { puppet: Puppet; ref: Ref<FigureHandle> }) {
  const root = useRef<HTMLDivElement>(null)

  useImperativeHandle(ref, () => ({
    show({ joints, hands }, floor) {
      for (const image of root.current?.querySelectorAll<HTMLElement>('[data-joint]') ?? []) {
        const matrix = joints[image.dataset.joint as keyof typeof joints]
        image.style.transform = `matrix(${matrix.map((value) => value.toFixed(4)).join()})`
      }
      for (const rod of root.current?.querySelectorAll<HTMLElement>('[data-rod]') ?? []) {
        const { x, y } = hands[rod.dataset.rod as keyof typeof hands]
        // Que đi từ tay rối xuống tay người múa ở dưới sân khấu, hơi chụm vào giữa
        const middle = (hands.left.x + hands.right.x) / 2
        const angle = Math.atan2((middle - x) * 0.45, floor + 260 - y)
        rod.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(-angle).toFixed(4)}rad)`
      }
    },
  }))

  return (
    <div ref={root} className={styles.figure} style={{ width: puppet.width, height: puppet.height }}>
      {LAYERS.map((layer) => (
        <div key={layer} className={styles[layer]}>
          {layer === 'colour' && (
            <>
              <i className={styles.rod} data-rod="left" />
              <i className={styles.rod} data-rod="right" />
            </>
          )}
          {puppet.parts.map(({ joint, src, shadow, x, y, width, height }) => (
            <img
              key={joint}
              data-joint={joint}
              src={layer === 'colour' ? src : shadow}
              width={width}
              height={height}
              // Ma trận tính theo gốc của cả hình, nên tâm biến đổi cũng đặt ở đó
              style={{ left: x, top: y, width, height, transformOrigin: `${-x}px ${-y}px` }}
              draggable={false}
              alt=""
            />
          ))}
        </div>
      ))}
    </div>
  )
}
