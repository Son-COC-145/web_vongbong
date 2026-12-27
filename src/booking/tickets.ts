import ticketGreen from '../assets/tickets/ticket-green-900.webp'
import ticketPink from '../assets/tickets/ticket-pink-900.webp'
import ticketYellow from '../assets/tickets/ticket-yellow-900.webp'
import ticketGreenFront from '../assets/tickets/full/ticket-green-front.webp'
import ticketGreenFull from '../assets/tickets/full/ticket-green.webp'
import ticketPinkFront from '../assets/tickets/full/ticket-pink-front.webp'
import ticketPinkFull from '../assets/tickets/full/ticket-pink.webp'
import ticketYellowFront from '../assets/tickets/full/ticket-yellow-front.webp'
import ticketYellowFull from '../assets/tickets/full/ticket-yellow.webp'

export type TicketId = 'green' | 'pink' | 'yellow'

export type Ticket = {
  id: TicketId
  tier: string
  code: string
  /** Giá một vé, đồng. */
  price: number
  /** Ngắt dòng như thiết kế. */
  includes: string[]
  image: string
  height: number
  /** Mặt sau bản lớn, cùng mặt với `image`. */
  full: string
  /** Mặt trước (hạng vé, mã QR), cùng khung với `full`. */
  front: string
  fullWidth: number
  fullHeight: number
  alt: string
}

// Giá thật, khách chốt 27/12/2026. Đổi giá chỉ cần sửa `price` ở đây.
// Hạng vé và mã vé theo hình quạt vé (khách chốt), không theo phần chữ của PDF.
export const TICKETS: Ticket[] = [
  {
    id: 'green',
    tier: 'VB',
    code: 'BN - 01',
    price: 300_000,
    // Nội dung cả ba hạng theo chữ in trên vé (khách chốt 27/12/2026), hơi khác PDF
    includes: ['Trình diễn nghệ thuật'],
    image: ticketGreen,
    height: 411,
    full: ticketGreenFull,
    front: ticketGreenFront,
    fullWidth: 730,
    fullHeight: 1600,
    alt: 'Vé màu xanh in hình nghệ sĩ điều khiển con rối múa quạt',
  },
  {
    id: 'pink',
    tier: 'VIP 1',
    code: 'BS - 02',
    price: 500_000,
    includes: ['Trình diễn nghệ thuật', 'Không gian văn hóa'],
    image: ticketPink,
    height: 411,
    full: ticketPinkFull,
    front: ticketPinkFront,
    fullWidth: 730,
    fullHeight: 1600,
    alt: 'Vé màu hồng in hình các thiếu nữ múa đèn lồng',
  },
  {
    id: 'yellow',
    tier: 'VIP 2',
    code: 'BT - 03',
    price: 700_000,
    includes: ['Trình diễn nghệ thuật', 'Không gian văn hóa', 'Hoạt động trải nghiệm'],
    image: ticketYellow,
    height: 410,
    full: ticketYellowFull,
    front: ticketYellowFront,
    fullWidth: 729,
    fullHeight: 1600,
    alt: 'Vé màu vàng in hình cô đồng',
  },
]

export const DAYS = [
  { id: '07', weekday: 'Thứ Năm', date: '07.01.2027' },
  { id: '08', weekday: 'Thứ Sáu', date: '08.01.2027' },
  { id: '09', weekday: 'Thứ Bảy', date: '09.01.2027' },
]

export const PAYMENTS = [
  { id: 'transfer', label: 'Chuyển khoản' },
  { id: 'counter', label: 'Trả tại quầy' },
]

/** Số vé tối đa mỗi hạng trong một đơn. */
export const MAX_PER_TIER = 10

export const formatMoney = (amount: number) => `${amount.toLocaleString('vi-VN')}đ`
