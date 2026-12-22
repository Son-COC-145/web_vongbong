import { DAYS, PAYMENTS, TICKETS, type TicketId } from './tickets'

export type Buyer = { name: string; phone: string; email: string }

export type Order = {
  day: string
  quantities: Record<TicketId, number>
  buyer: Buyer
  payment: string
}

export const EMPTY_ORDER: Order = {
  day: DAYS[0].id,
  quantities: { green: 0, pink: 0, yellow: 0 },
  buyer: { name: '', phone: '', email: '' },
  payment: PAYMENTS[0].id,
}

/** Các dòng của đơn, chỉ gồm hạng vé có chọn. */
export function orderLines({ quantities }: Order) {
  return TICKETS.filter(({ id }) => quantities[id] > 0).map((ticket) => ({
    ticket,
    quantity: quantities[ticket.id],
    amount: quantities[ticket.id] * ticket.price,
  }))
}

export type BuyerErrors = Partial<Record<keyof Buyer, string>>

export function checkBuyer({ name, phone, email }: Buyer): BuyerErrors {
  const errors: BuyerErrors = {}
  if (name.trim().length < 2) errors.name = 'Nhập họ và tên người nhận vé.'
  if (!/^(0\d{9,10}|\+\d{9,15})$/.test(phone.replace(/[\s.()-]/g, '')))
    errors.phone = 'Nhập số điện thoại đủ 10 số, ví dụ 0912\u00a0345\u00a0678.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) errors.email = 'Nhập email đúng dạng ten@email.com.'
  return errors
}

// Bỏ các ký tự dễ đọc nhầm: 0/O, 1/I/L.
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function createOrderCode() {
  return Array.from(crypto.getRandomValues(new Uint32Array(6)), (value) => CODE_LETTERS[value % CODE_LETTERS.length]).join('')
}
