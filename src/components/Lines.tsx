// Mỗi dòng chữ là một <span> để ngắt dòng đúng như bản thiết kế trên desktop;
// màn hình nhỏ hơn thì chữ chảy tự nhiên. CSS của section quyết định khi nào span thành display: block.
export function Lines({ of }: { of: string[] }) {
  return of.map((line) => <span key={line}>{line} </span>)
}
