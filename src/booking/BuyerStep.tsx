import type { InputHTMLAttributes } from 'react'
import styles from './Booking.module.css'
import type { Buyer, BuyerErrors, Order } from './order'
import { PAYMENTS } from './tickets'

type BuyerStepProps = {
  order: Order
  errors: BuyerErrors
  onChange: (order: Order) => void
  /** Người dùng đang sửa ô bị lỗi. */
  onFix: (field: keyof Buyer) => void
}

const FIELDS: ({ name: keyof Buyer; label: string } & InputHTMLAttributes<HTMLInputElement>)[] = [
  { name: 'name', label: 'Họ và tên', autoComplete: 'name' },
  { name: 'phone', label: 'Số điện thoại', type: 'tel', autoComplete: 'tel' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
]

export function BuyerStep({ order, errors, onChange, onFix }: BuyerStepProps) {
  return (
    <>
      <div className={styles.fields}>
        {FIELDS.map(({ name, label, ...input }) => (
          <div key={name} className={styles.field}>
            <label htmlFor={`booking-${name}`}>{label}</label>
            <input
              {...input}
              id={`booking-${name}`}
              name={name}
              required
              value={order.buyer[name]}
              aria-invalid={Boolean(errors[name])}
              aria-describedby={errors[name] ? `booking-${name}-error` : undefined}
              onChange={(event) => {
                onChange({ ...order, buyer: { ...order.buyer, [name]: event.target.value } })
                onFix(name)
              }}
            />
            {errors[name] && (
              <p id={`booking-${name}-error`} className={styles.error}>
                {errors[name]}
              </p>
            )}
          </div>
        ))}
      </div>

      <fieldset className={styles.group}>
        <legend>Cách thanh toán</legend>
        <div className={styles.choices}>
          {PAYMENTS.map(({ id, label }) => (
            <label key={id} className={styles.choice}>
              <input
                type="radio"
                name="payment"
                value={id}
                checked={order.payment === id}
                onChange={() => onChange({ ...order, payment: id })}
              />
              <span>
                <strong>{label}</strong>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </>
  )
}
