import styles from './Booking.module.css'
import type { Order } from './order'
import { DAYS, formatMoney, MAX_PER_TIER, TICKETS, type Ticket, type TicketId } from './tickets'

/** Ghép các dòng nội dung thành một câu, không ngắt giữa tên một hoạt động. */
const describe = ({ includes, inline }: Ticket) =>
  inline ? includes.join(' ') : includes.map((item) => item.replaceAll(' ', '\u00a0')).join(', ')

type TicketStepProps = { order: Order; onChange: (order: Order) => void }

export function TicketStep({ order, onChange }: TicketStepProps) {
  const add = (id: TicketId, amount: number) => {
    const quantity = Math.min(MAX_PER_TIER, Math.max(0, order.quantities[id] + amount))
    onChange({ ...order, quantities: { ...order.quantities, [id]: quantity } })
  }

  return (
    <>
      <fieldset className={styles.group}>
        <legend>Ngày tham dự</legend>
        <div className={styles.choices}>
          {DAYS.map(({ id, weekday, date }) => (
            <label key={id} className={styles.choice}>
              <input
                type="radio"
                name="day"
                value={id}
                checked={order.day === id}
                onChange={() => onChange({ ...order, day: id })}
              />
              <span>
                {weekday}
                <strong>{date}</strong>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <ul className={styles.tiers}>
        {TICKETS.map((ticket) => {
          const { id, tier, price, image, height } = ticket
          const quantity = order.quantities[id]
          return (
            <li key={id}>
              <img src={image} width={900} height={height} loading="lazy" alt="" />
              <div className={styles.tierText}>
                <h3>Vé {tier}</h3>
                <p>{describe(ticket)}</p>
                <p className={styles.price}>{formatMoney(price)}</p>
              </div>
              <div className={styles.stepper} role="group" aria-label={`Số lượng vé ${tier}`}>
                <button type="button" aria-label={`Bớt một vé ${tier}`} aria-disabled={quantity === 0} onClick={() => add(id, -1)}>
                  −
                </button>
                <output>{quantity}</output>
                <button
                  type="button"
                  aria-label={`Thêm một vé ${tier}`}
                  aria-disabled={quantity === MAX_PER_TIER}
                  onClick={() => add(id, 1)}
                >
                  +
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      <p className={styles.note}>Mỗi đơn tối đa {MAX_PER_TIER} vé cho một hạng.</p>
    </>
  )
}
