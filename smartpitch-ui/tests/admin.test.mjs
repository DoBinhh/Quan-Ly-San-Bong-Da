import test from 'node:test'
import assert from 'node:assert/strict'
import { live, occupancy, rangeSeries, activeBooking } from '../src/admin/stats.ts'
const row = {
  status: 'ACTIVE',
  busySlots: [
    { startTime: '05:00', endTime: '08:00', reason: 'BLOCKED_BY_RELATED_PITCH' },
    { startTime: '06:00', endTime: '10:00', reason: 'BLOCKED_BY_RELATED_PITCH' },
    { startTime: '10:00', endTime: '11:00', reason: 'BOOKED' },
  ],
}
test('Khóa chéo trùng giờ chỉ tính một lần khi thống kê thời gian bận', () => {
  assert.equal(occupancy(row), 33)
  assert.equal(live(row, 330), 'Khóa liên kết')
  assert.equal(live(row, 600), 'Có lịch')
  assert.equal(live(row, 660), 'Đang trống')
  assert.equal(live(row, 1380), 'Ngoài giờ')
  assert.equal(live({ ...row, status: 'MAINTENANCE' }, 800), 'Bảo trì')
})
test('Báo cáo lấp khoảng trống và gộp ngày dài không mất doanh thu', () => {
  const report = {
    dailyRevenue: [
      { date: '2026-12-01', transactionCount: 2, revenue: 800000 },
      { date: '2027-01-31', transactionCount: 1, revenue: 200000 },
    ],
  }
  const data = rangeSeries(report, '2026-12-01', '2027-01-31')
  assert.equal(data.length, 31)
  assert.equal(data[1].revenue, 0)
  assert.equal(data.at(-1).last, '2027-01-31')
  assert.equal(
    data.reduce((sum, d) => sum + d.revenue, 0),
    1000000,
  )
  assert.equal(rangeSeries(report, '2026-12-01', '2026-12-01')[0].count, 2)
})
test('Lịch không chiếm sân sau khi hủy hoặc hết hạn cọc', () => {
  const b = { status: 'PENDING_PAYMENT', expiredAt: '2026-12-17T12:00:00' }
  assert.equal(activeBooking(b, Date.parse('2026-12-17T05:00:00Z')), false)
  assert.equal(activeBooking(b, Date.parse('2026-12-17T04:59:59Z')), true)
  assert.equal(activeBooking({ status: 'CANCELLED' }), false)
  assert.equal(activeBooking({ status: 'CONFIRMED' }), true)
})
