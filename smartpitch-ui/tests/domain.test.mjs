import test from 'node:test'
import assert from 'node:assert/strict'
import { busy, choose, dayType, localISO, epoch, shift, time, query } from '../src/domain.ts'
const day = '2099-01-01'
const row = {
  pitchId: 1,
  status: 'ACTIVE',
  busySlots: [
    {
      startTime: '17:30:00',
      endTime: '18:30:00',
      reason: 'BLOCKED_BY_RELATED_PITCH',
      sourcePitchName: 'Sân lớn',
    },
  ],
}
test('Hai ca sát giờ và khoảng khóa bởi sân cha', () => {
  assert.equal(busy(row, day, 1020, 1050), '')
  assert.equal(busy(row, day, 1050, 1080), 'Đã đặt Sân lớn')
  assert.equal(busy(row, day, 1110, 1140), '')
  assert.equal(busy({ ...row, status: 'MAINTENANCE' }, day, 1110, 1140), 'Bảo trì')
  assert.equal(busy(row, day, 1110, 1140, day + 'T18:30:01'), 'Đã qua')
})
test('Chọn và bỏ nhiều ô liên tiếp, không bắc qua khoảng bận', () => {
  const first = choose(null, row, day, 960)
  const group = choose(first, row, day, 1020)
  assert.deepEqual(group, { id: 1, start: 960, end: 1050 })
  assert.deepEqual(choose(group, row, day, 1110), { id: 1, start: 1110, end: 1140 })
  assert.deepEqual(choose(group, row, day, 990), first)
  assert.equal(choose(first, row, day, 960), null)
  assert.equal(choose(first, row, day, 1080), first)
})
test('Ngày giờ sân theo múi giờ Việt Nam', () => {
  assert.equal(localISO(Date.parse('2026-12-19T17:05:00Z')).slice(0, 16), '2026-12-20T00:05')
  assert.equal(epoch('2026-12-20T00:05:00'), Date.parse('2026-12-19T17:05:00Z'))
  assert.equal(dayType('2026-12-20'), 'WEEKEND')
  assert.equal(shift('2026-12-31', 1), '2027-01-01')
  assert.equal(time(1380), '23:00')
})
test('Lọc đơn giữ đúng dấu cộng đầu số điện thoại', () => {
  assert.equal(query({ keyword: '+84', date: '' }), '?keyword=%2B84')
})
