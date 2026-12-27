/** Rối kéo nhị có hai bản: một trong màn mở, một trong cảnh cuối. Cho cả hai lắc theo cùng một đồng hồ
    để lúc đổi từ bản này sang bản kia không bị giật. Dùng làm `ref`. */
export function keepInStep(element: Element | null) {
  element?.getAnimations().forEach((animation) => {
    animation.startTime = 0
  })
}
