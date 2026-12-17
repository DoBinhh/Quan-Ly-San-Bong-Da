import { epoch, mins, shift, time, type Booking, type Report, type Schedule } from '../domain.ts'

export function rangeSeries(report: Report, from: string, to: string) {
  const span = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1
  const step = Math.max(1, Math.ceil(span / 31))
  const groups = Array.from({ length: Math.ceil(span / step) }, (_, i) => {
    const first = shift(from, i * step)
    const last = shift(from, Math.min((i + 1) * step, span) - 1)
    return { first, last, revenue: 0, count: 0 }
  })
  for (const row of report.dailyRevenue) {
    const i = Math.floor((Date.parse(row.date) - Date.parse(from)) / 86400000 / step)
    if (groups[i]) {
      groups[i].revenue += row.revenue
      groups[i].count += row.transactionCount
    }
  }
  return groups
}
export function occupancy(row: Schedule) {
  const intervals = row.busySlots
    .map((s) => [Math.max(300, mins(s.startTime)), Math.min(1380, mins(s.endTime))])
    .sort((a, b) => a[0] - b[0])
  let minutes = 0,
    end = 300
  for (const [a, b] of intervals) {
    minutes += Math.max(0, b - Math.max(a, end))
    end = Math.max(end, b)
  }
  return Math.round((minutes / 1080) * 100)
}
export function live(row: Schedule, minute: number) {
  if (row.status !== 'ACTIVE') return 'Bảo trì'
  if (minute < 300 || minute >= 1380) return 'Ngoài giờ'
  const slots = row.busySlots.filter((s) => mins(s.startTime) <= minute && minute < mins(s.endTime))
  return slots.some((s) => s.reason === 'BOOKED')
    ? 'Có lịch'
    : slots.length
      ? 'Khóa liên kết'
      : 'Đang trống'
}
export function activeBooking(b: Booking, now = Date.now()) {
  return (
    b.status !== 'CANCELLED' &&
    b.status !== 'EXPIRED' &&
    (b.status !== 'PENDING_PAYMENT' || epoch(b.expiredAt) > now)
  )
}
export const times = Array.from({ length: 37 }, (_, i) => time(300 + i * 30))
