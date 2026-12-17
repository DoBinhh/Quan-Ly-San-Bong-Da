export const types = ['PITCH_5', 'PITCH_7', 'PITCH_9'] as const
export type Kind = (typeof types)[number]
export const kindName = (type: Kind) => 'Sân ' + type.slice(-1) + ' người'
export type User = {
  id: number
  fullName: string
  phone: string
  email: string
  role: 'CUSTOMER' | 'ADMIN'
  createdAt: string
}
export type Pitch = {
  id: number
  name: string
  pitchType: Kind
  status: 'ACTIVE' | 'MAINTENANCE'
  isComposite: boolean
  description?: string
  childPitches?: Pitch[]
  parentPitches?: Pitch[]
}
export type Rule = {
  id: number
  pitchType: Kind
  dayType: 'WEEKDAY' | 'WEEKEND'
  startTime: string
  endTime: string
  pricePerHour: number
}
export type Slot = { startTime: string; endTime: string; reason: string; sourcePitchName: string }
export type Schedule = {
  pitchId: number
  pitchName: string
  pitchType: Kind
  status: Pitch['status']
  busySlots: Slot[]
}
export type Choice = { id: number; start: number; end: number }
export type Quote = {
  totalPrice: number
  depositAmount: number
  breakdown: { fromTime: string; toTime: string; subtotal: number }[]
}
export const states = {
  PENDING_PAYMENT: 'Chờ đặt cọc',
  CONFIRMED: 'Đã xác nhận',
  IN_PROGRESS: 'Đang đá',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
  EXPIRED: 'Hết hạn',
}
export type Booking = {
  id: number
  bookingCode: string
  pitchId: number
  userId?: number
  createdAt: string
  pitchName: string
  bookingDate: string
  startTime: string
  endTime: string
  customerName: string
  customerPhone: string
  pitchPrice: number
  depositAmount: number
  status: keyof typeof states
  expiredAt: string
}
export type Payment = {
  id: number
  paymentType: 'DEPOSIT' | 'FINAL'
  method: string
  amount: number
  bookingCode: string
  status: string
  paidAt: string
}
export type QR = {
  qrImageUrl: string
  transferContent: string
  amount: number
  accountName: string
  bankId: string
  accountNo: string
}
export type Report = {
  totalRevenue: number
  cashRevenue: number
  vietQrRevenue: number
  totalBookings: number
  totalTransactions: number
  completedBookings: number
  cancelledOrExpiredBookings: number
  dailyRevenue: { date: string; transactionCount: number; revenue: number }[]
}
export const money = (n: number) => n.toLocaleString('vi-VN') + ' đ'
export const dayLabel = (day: string) => day.split('-').reverse().join('/')
export const localISO = (now = Date.now()) => new Date(now + 7 * 3600000).toISOString()
export const today = () => localISO().slice(0, 10)
export const shift = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10)
export const weekday = (day: string) => new Date(day).getUTCDay()
export const dayType = (day: string) => ([0, 6].includes(weekday(day)) ? 'WEEKEND' : 'WEEKDAY')
export const pad = (n: number) => String(n).padStart(2, '0')
export const time = (n: number) => pad(Math.floor(n / 60)) + ':' + pad(n % 60)
export const hm = (s: string) => s.slice(0, 5)
export const mins = (s: string) =>
  Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5)) + Number(s.slice(6) || 0) / 60
export const epoch = (s: string) => Date.parse(/Z$|[+-]\d\d:\d\d$/.test(s) ? s : s + '+07:00')
export function busy(row: Schedule, day: string, start: number, end: number, now = localISO()) {
  if (row.status !== 'ACTIVE') return 'Bảo trì'
  if (day + 'T' + time(start) <= now.slice(0, 16)) return 'Đã qua'
  const overlap = row.busySlots.find((s) => mins(s.startTime) < end && mins(s.endTime) > start)
  return overlap
    ? overlap.reason === 'BOOKED'
      ? 'Đã đặt'
      : 'Đã đặt ' + overlap.sourcePitchName
    : ''
}
export function choose(prev: Choice | null, row: Schedule, day: string, t: number): Choice | null {
  if (busy(row, day, t, t + 30)) return prev
  const single = { id: row.pitchId, start: t, end: t + 30 }
  if (!prev || prev.id !== row.pitchId) return single
  if (t === prev.start && t + 30 === prev.end) return null
  if (t >= prev.start && t < prev.end)
    return t === prev.start ? { ...prev, start: t + 30 } : { ...prev, end: t }
  const start = Math.min(t, prev.start),
    end = Math.max(t + 30, prev.end)
  return busy(row, day, start, end) ? single : { ...prev, start, end }
}
export const query = (items: Record<string, string>) => {
  const search = new URLSearchParams(Object.entries(items).filter(([, v]) => v))
  return search.size ? '?' + search : ''
}
