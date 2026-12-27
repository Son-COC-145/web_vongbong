import { useState } from 'react'
import styles from './Booking.module.css'
import type { Order } from './order'
import { DAYS, formatMoney, MAX_PER_TIER, TICKETS, type Ticket, type TicketId } from './tickets'

/** Ghép các dòng nội dung thành một câu, không ngắt giữa tên một hoạt động. */
const describe = ({ includes }: Ticket) =>
  includes.map((item) => item.replaceAll(' ', '\u00a0')).join(', ')

type QuantityProps = { tier: string; quantity: number; onChange: (quantity: number) => void }

/** Số lượng của một hạng vé: bấm − / + hoặc gõ thẳng. */
function Quantity({ tier, quantity, onChange }: QuantityProps) {
  // Đang gõ mà xoá hết thì để trống chứ không nhảy về 0 ngay; rời ô mới hiện lại số 0.
  const [blank, setBlank] = useState(false)
  const change = (next: number) => {
    setBlank(false)
    onChange(next)
  }

  return (
    <div className={styles.stepper} role="group" aria-label={`Số lượng vé ${tier}`}>
      <button type="button" aria-label={`Bớt một vé ${tier}`} aria-disabled={quantity === 0} onClick={() => change(quantity - 1)}>
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={`Số vé ${tier}`}
        aria-describedby="ticket-limit"
        value={blank ? '' : quantity}
        // Chọn sẵn số cũ để gõ là thay luôn, kể cả khi bấm lại vào ô đang gõ
        onFocus={(event) => event.target.select()}
        onClick={(event) => event.currentTarget.select()}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, '')
          change(Number(digits))
          setBlank(digits === '')
        }}
        onBlur={() => setBlank(false)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowUp') change(quantity + 1)
          else if (event.key === 'ArrowDown') change(quantity - 1)
          // Enter chỉ kết thúc việc gõ, không nhảy sang bước sau khi còn đang chọn vé
          else if (event.key === 'Enter') event.currentTarget.blur()
          else return
          event.preventDefault()
        }}
      />
      <button
        type="button"
        aria-label={`Thêm một vé ${tier}`}
        aria-disabled={quantity === MAX_PER_TIER}
        onClick={() => change(quantity + 1)}
      >
        +
      </button>
    </div>
  )
}

type TicketStepProps = { order: Order; onChange: (order: Order) => void }

export function TicketStep({ order, onChange }: TicketStepProps) {
  // Vừa đòi quá số tối đa: làm nổi dòng nhắc, vì số gõ vào bị hạ xuống
  const [over, setOver] = useState(false)
  const setQuantity = (id: TicketId, wanted: number) => {
    const quantity = Math.min(MAX_PER_TIER, Math.max(0, wanted))
    setOver(wanted > MAX_PER_TIER)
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
          return (
            <li key={id}>
              <img src={image} width={900} height={height} loading="lazy" alt="" />
              <div className={styles.tierText}>
                <h3>Vé {tier}</h3>
                <p>{describe(ticket)}</p>
                <p className={styles.price}>{formatMoney(price)}</p>
              </div>
              <Quantity tier={tier} quantity={order.quantities[id]} onChange={(quantity) => setQuantity(id, quantity)} />
            </li>
          )
        })}
      </ul>
      <p id="ticket-limit" className={styles.note} data-over={over}>
        Mỗi đơn tối đa {MAX_PER_TIER} vé cho một hạng.
      </p>
    </>
  )
}
