import styles from './Booking.module.css'
import { orderLines, type Order } from './order'
import { DAYS, PAYMENTS } from './tickets'

/** Kiểm tra lại đơn trước khi chốt; chốt rồi (có `code`) thì hiện thêm mã đơn. */
export function ConfirmStep({ order, code }: { order: Order; code: string }) {
  const day = DAYS.find(({ id }) => id === order.day)
  const payment = PAYMENTS.find(({ id }) => id === order.payment)
  const details = [
    ...(code ? [['Mã đơn', code]] : []),
    ['Người nhận', order.buyer.name.trim()],
    ['Điện thoại', order.buyer.phone.trim()],
    ['Email', order.buyer.email.trim()],
    ['Thời gian', `18:00 - 21:00, ${day?.weekday} ${day?.date}`],
    ['Địa điểm', '75 Hàng Bồ, Hoàn Kiếm, TP Hà Nội'],
    ['Thanh toán', payment?.label],
  ]

  return (
    <div className={styles.done}>
      <ul className={styles.printed}>
        {orderLines(order).map(({ ticket, quantity }) => (
          <li key={ticket.id}>
            <img src={ticket.full} width={ticket.fullWidth} height={ticket.fullHeight} alt={ticket.alt} />
            <p>
              {quantity} × {ticket.tier}
            </p>
          </li>
        ))}
      </ul>
      <dl className={styles.details}>
        {details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
