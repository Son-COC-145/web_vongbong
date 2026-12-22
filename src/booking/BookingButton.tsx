import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import styles from './Booking.module.css'
import { BuyerStep } from './BuyerStep'
import { ConfirmStep } from './ConfirmStep'
import { checkBuyer, createOrderCode, EMPTY_ORDER, orderLines, type BuyerErrors } from './order'
import { TicketStep } from './TicketStep'
import { DAYS, formatMoney } from './tickets'

const STEPS = ['Chọn vé', 'Thông tin', 'Xác nhận']
const HEADINGS = ['Chọn ngày và hạng vé', 'Thông tin nhận vé', 'Kiểm tra lại đơn']

/** Nút "Đặt vé" và cửa sổ đặt vé ba bước. Bản mô phỏng: không gửi đơn, không thu tiền. */
export function BookingButton({ className }: { className: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [step, setStep] = useState(0)
  const [order, setOrder] = useState(EMPTY_ORDER)
  // Có mã đơn nghĩa là đơn đã chốt: khoá hết, không quay lại sửa được nữa.
  const [code, setCode] = useState('')
  const done = code !== ''
  const [errors, setErrors] = useState<BuyerErrors>({})
  const [noTicket, setNoTicket] = useState(false)

  const lines = orderLines(order)
  const count = lines.reduce((sum, { quantity }) => sum + quantity, 0)
  const total = lines.reduce((sum, { amount }) => sum + amount, 0)
  const day = DAYS.find(({ id }) => id === order.day)

  // Bước nào đã đủ thông tin; một bước mở khoá khi mọi bước trước nó đã đủ.
  const complete = [count > 0, Object.keys(checkBuyer(order.buyer)).length === 0]
  const isUnlocked = (index: number) => complete.slice(0, index).every(Boolean)

  // Sang bước khác thì về đầu bước đó, trình đọc màn hình đọc tiêu đề mới.
  useEffect(() => {
    if (dialog.current?.open) heading.current?.focus()
  }, [step, done])

  const open = () => {
    dialog.current?.showModal()
    heading.current?.focus()
  }

  const close = () => dialog.current?.close()

  // Đóng giữa chừng thì giữ đơn đang chọn; chốt rồi thì lần sau là đơn mới.
  const onClosed = () => {
    if (!done) return
    setStep(0)
    setCode('')
    setOrder(EMPTY_ORDER)
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (step === 0) {
      setNoTicket(count === 0)
      if (count > 0) setStep(1)
      return
    }
    if (step === 1) {
      const found = checkBuyer(order.buyer)
      setErrors(found)
      const [first] = Object.keys(found)
      if (first) {
        event.currentTarget.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus()
        return
      }
      setStep(2)
      return
    }
    if (done) close()
    else setCode(createOrderCode())
  }

  return (
    <>
      <button type="button" className={`${styles.trigger} ${className}`} aria-haspopup="dialog" onClick={open}>
        <span>Đặt vé</span>
      </button>
      {createPortal(
        <dialog
          ref={dialog}
          className={styles.dialog}
          aria-labelledby="booking-heading"
          onClose={onClosed}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close()
          }}
        >
          <form className={styles.panel} noValidate onSubmit={onSubmit}>
            <div className={styles.main}>
              <ol className={styles.steps}>
                {STEPS.map((label, index) => (
                  <li
                    key={label}
                    aria-current={index === step && !done ? 'step' : undefined}
                    data-complete={done || (index !== step && complete[index])}
                  >
                    {index === step || done ? (
                      label
                    ) : (
                      <button
                        type="button"
                        aria-label={`Tới bước ${label}`}
                        disabled={!isUnlocked(index)}
                        onClick={() => setStep(index)}
                      >
                        {label}
                      </button>
                    )}
                  </li>
                ))}
              </ol>
              <h2 ref={heading} id="booking-heading" className={styles.heading} tabIndex={-1}>
                {done ? 'Đã giữ vé cho bạn' : HEADINGS[step]}
              </h2>
              {step === 0 && (
                <TicketStep
                  order={order}
                  onChange={(next) => {
                    setOrder(next)
                    setNoTicket(false)
                  }}
                />
              )}
              {step === 1 && (
                <BuyerStep
                  order={order}
                  errors={errors}
                  onChange={setOrder}
                  onFix={(field) => setErrors((old) => ({ ...old, [field]: undefined }))}
                />
              )}
              {step === 2 && <ConfirmStep order={order} code={code} />}
            </div>

            <div className={styles.stub}>
              <div className={styles.summary}>
                <h3>Đơn của bạn</h3>
                <p>
                  {day?.weekday}, {day?.date}
                </p>
                {lines.length === 0 ? (
                  <p>Chưa chọn vé nào.</p>
                ) : (
                  <ul>
                    {lines.map(({ ticket, quantity, amount }) => (
                      <li key={ticket.id}>
                        <span>
                          {quantity} × {ticket.tier}
                        </span>
                        <span>{formatMoney(amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <p className={styles.total} aria-live="polite">
                <span>Tổng {count} vé</span>
                <strong>{formatMoney(total)}</strong>
              </p>
              {noTicket && (
                <p className={styles.stubError} role="alert">
                  Chọn ít nhất một vé để tiếp tục.
                </p>
              )}
              <div className={styles.actions}>
                {step > 0 && !done && (
                  <button type="button" className={styles.back} onClick={() => setStep(step - 1)}>
                    Quay lại
                  </button>
                )}
                <button
                  type="submit"
                  className={styles.next}
                  onClick={(event) => {
                    // Bấm đúp: lần bấm thứ hai không được chốt đơn hay đóng cửa sổ ngoài ý muốn.
                    if (event.detail > 1) event.preventDefault()
                  }}
                >
                  {done ? 'Đóng' : step === 2 ? 'Hoàn tất đặt vé' : 'Tiếp tục'}
                </button>
              </div>
            </div>

            <button type="button" className={styles.close} aria-label="Đóng cửa sổ đặt vé" onClick={close}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 5l14 14M19 5L5 19" />
              </svg>
            </button>
          </form>
        </dialog>,
        document.body,
      )}
    </>
  )
}
