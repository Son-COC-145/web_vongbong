import ticketGreen from '../assets/tickets/ticket-green-900.webp'
import ticketPink from '../assets/tickets/ticket-pink-900.webp'
import ticketYellow from '../assets/tickets/ticket-yellow-900.webp'
import ticketGreenFull from '../assets/tickets/full/ticket-green.webp'
import ticketPinkFull from '../assets/tickets/full/ticket-pink.webp'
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
  /** Các dòng trên là một câu liền, không phải danh sách. */
  inline?: boolean
  image: string
  height: number
  full: string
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
    includes: ['Thưởng thức trình diễn', 'nghệ thuật'],
    inline: true,
    image: ticketGreen,
    height: 411,
    full: ticketGreenFull,
    fullWidth: 730,
    fullHeight: 1600,
    alt: 'Vé màu xanh in hình nghệ sĩ điều khiển con rối múa quạt',
  },
  {
    id: 'pink',
    tier: 'VIP 1',
    code: 'BS - 02',
    price: 500_000,
    includes: ['Trình diễn nghệ thuật', 'Không gian Văn hóa'],
    image: ticketPink,
    height: 411,
    full: ticketPinkFull,
    fullWidth: 730,
    fullHeight: 1600,
    alt: 'Vé màu hồng in hình các thiếu nữ múa đèn lồng',
  },
  {
    id: 'yellow',
    tier: 'VIP 2',
    code: 'BT - 03',
    price: 700_000,
    includes: ['Trình diễn nghệ thuật', 'Không gian Văn hóa', 'Hoạt động trải nghiệm'],
    image: ticketYellow,
    height: 410,
    full: ticketYellowFull,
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
