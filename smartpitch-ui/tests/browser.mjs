import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { today, shift, localISO } from '../src/domain.ts'
const server = await createServer({
  cacheDir: 'node_modules/.vite-tests',
  server: { host: '127.0.0.1', port: 5192, strictPort: true },
})
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
  const p = await browser.newPage()
  p.setDefaultTimeout(6000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const date = shift(today(), 2)
  const user = {
    id: 12,
    fullName: 'Nguyễn Văn An',
    email: 'an@example.test',
    phone: '0901234567',
    role: 'CUSTOMER',
    createdAt: date,
  }
  const pitch = {
    id: 1,
    name: 'Sân 5A',
    pitchType: 'PITCH_5',
    status: 'ACTIVE',
    isComposite: false,
    childPitches: [],
    parentPitches: [],
  }
  const order = {
    id: 3,
    bookingCode: 'SP_TEST',
    pitchId: 1,
    pitchName: pitch.name,
    bookingDate: date,
    customerName: user.fullName,
    customerPhone: user.phone,
    pitchPrice: 200000,
    depositAmount: 60000,
    expiredAt: localISO(Date.now() + 600000).slice(0, 19),
    status: 'PENDING_PAYMENT',
  }
  let paid = false,
    offline = true
  await p.route('**/api/v1/**', async (route) => {
    const req = route.request()
    if (offline) return route.abort()
    const path = req.method() + ' ' + new URL(req.url()).pathname.slice('/api/v1'.length)
    const ok = (data) =>
      route.fulfill({
        json: { success: true, data },
        status: path === 'POST /bookings' ? 201 : 200,
      })
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204 })
    switch (path) {
      case 'GET /pitches':
        return ok([pitch])
      case 'GET /pitches/1':
        return ok(pitch)
      case 'GET /bookings/availability':
        return ok([
          {
            pitchId: 1,
            pitchName: pitch.name,
            pitchType: pitch.pitchType,
            status: 'ACTIVE',
            busySlots: [],
          },
        ])
      case 'POST /pricing-rules/calculate': {
        const body = req.postDataJSON()
        assert.equal(body.pitchType, pitch.pitchType)
        return ok({
          totalPrice: 200000,
          depositAmount: 60000,
          breakdown: [{ fromTime: body.startTime, toTime: body.endTime, subtotal: 200000 }],
        })
      }
      case 'POST /auth/login':
        return ok({ accessToken: 'demo', user })
      case 'GET /auth/me':
        return ok(user)
      case 'POST /bookings': {
        const body = req.postDataJSON()
        assert.equal(req.headers().authorization, 'Bearer demo')
        assert.equal(body.pitchId, 1)
        assert.equal(body.bookingDate, date)
        assert.match(body.endTime, /^\d\d:\d\d:00$/)
        Object.assign(order, body)
        return ok(order)
      }
      case 'GET /bookings/SP_TEST':
        return ok(order)
      case 'GET /payments/booking/3':
        return ok(
          paid
            ? [
                {
                  id: 1,
                  bookingCode: 'SP_TEST',
                  paidAt: date + 'T10:00:00',
                  method: 'VIETQR',
                  paymentType: 'DEPOSIT',
                  amount: 60000,
                  status: 'SUCCESS',
                },
              ]
            : [],
        )
      case 'GET /payments/vietqr/SP_TEST':
        return ok({
          amount: 60000,
          accountName: 'Test',
          accountNo: '000',
          bankId: 'TEST',
          transferContent: 'SP_TEST DEPOSIT',
          qrImageUrl: '/mark.svg',
        })
      case 'POST /payments/manual':
        assert.equal(req.postDataJSON().amount, 140000)
        assert.equal(req.postDataJSON().paymentType, 'FINAL')
        order.status = 'COMPLETED'
        return ok({})
      case 'GET /bookings/my':
      case 'GET /bookings':
        return ok([order])
      case 'PATCH /bookings/3/cancel':
        order.status = 'CANCELLED'
        return ok(order)
      case 'GET /reports/revenue':
        return ok({
          totalRevenue: 12600000,
          cashRevenue: 3600000,
          vietQrRevenue: 9000000,
          totalTransactions: 21,
          totalBookings: 17,
          completedBookings: 12,
          cancelledOrExpiredBookings: 2,
          dailyRevenue: [14, 22, 11, 17, 24, 21, 17].map((v, i) => ({
            date: shift(today(), i - 6),
            revenue: v * 100000,
            transactionCount: 3,
          })),
        })
      case 'GET /users':
        return ok([user])
      case 'GET /users/12':
        return ok(user)
      case 'GET /payments/late-reviews':
      case 'GET /pricing-rules':
        return ok([])
      default:
        errors.push('Unexpected ' + path)
        return route.fulfill({ status: 404 })
    }
  })
  const btn = (name) => p.getByRole('button', { name, exact: true })
  const click = async (name) => btn(name).click()
  const nav = async (name) => p.getByRole('link', { name, exact: true }).click()
  const login = async () => {
    await p.locator('input[name=identifier]').fill(user.email)
    await p.locator('input[name=password]').fill('test-password')
    await p.locator('dialog').getByRole('button', { name: 'Đăng nhập', exact: true }).click()
    await btn(user.fullName).waitFor()
  }
  await p.goto('http://127.0.0.1:5192')
  await p.locator('.preview').waitFor()
  await p.locator('.week button').nth(2).click()
  await p.locator('.slot:enabled').first().click()
  await p.locator('.breakdown').waitFor()
  assert.equal(await p.locator('.summary .primary').isDisabled(), true)
  for (const width of [320, 390, 768, 1024, 1380]) {
    await p.setViewportSize({ width, height: 860 })
    await p.waitForTimeout(150)
    assert.equal(await p.evaluate(() => document.body.scrollWidth <= innerWidth), true)
  }
  offline = false
  await click('Kết nối lại')
  await p.locator('.preview').waitFor({ state: 'detached' })
  await p.locator('.slotline').first().waitFor()
  await p.locator('.week button').nth(2).click()
  await p.locator('.slot:enabled').first().click()
  await p.locator('.slot:enabled').nth(1).click()
  await click('Đăng nhập để đặt sân')
  await login()
  assert.equal(await p.getByRole('link', { name: 'Quản trị' }).count(), 0)
  await click('Tiếp tục đặt sân')
  await click('Xác nhận đặt sân')
  await p.getByText('SP_TEST DEPOSIT').waitFor()
  assert.equal(order.status, 'PENDING_PAYMENT')
  paid = true
  order.status = 'CONFIRMED'
  await click('Cập nhật đơn')
  await p.getByText('Đã xác nhận').waitFor()
  await click('Đóng')
  await nav('Đơn của tôi')
  await p.locator('.order').click()
  await click('Hủy đặt sân')
  await click('Xác nhận hủy')
  await p.locator('dialog').getByText('Đã hủy', { exact: true }).waitFor()
  await click('Đóng')
  await click(user.fullName)
  await click('Đăng xuất')
  await p.goto('http://127.0.0.1:5192/admin')
  await p.locator('.gate input[name=identifier]').fill(user.email)
  await p.locator('input[name=password]').fill('test-password')
  await click('Đăng nhập')
  await p.getByText('Tài khoản này không có quyền quản trị.').waitFor()
  assert.equal(await p.locator('.console').count(), 0)
  await nav('Về trang đặt sân')
  user.role = 'ADMIN'
  await click('Đăng nhập')
  await login()
  await p.waitForURL('**/admin')
  await p.locator('.kpis').waitFor()
  assert.equal(await p.locator('header').count(), 0)
  assert.equal(await p.locator('.columns button').count(), 7)
  for (const width of [1380, 1024, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 880 })
    await p.evaluate(() => document.fonts.ready)
    if (process.env.SHOTS)
      await p.screenshot({
        path: 'node_modules/.vite-tests/overview-' + width + '.png',
        fullPage: true,
      })
    assert.equal(
      await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      true,
      'admin width ' + width,
    )
  }
  await click('Mở menu')
  await nav('Lịch điều hành')
  await p.locator('.timetable').waitFor()
  await p.getByLabel('Ngày xem lịch').fill(date)
  await p.locator('.hours .c0').first().click()
  await p.locator('input[name=customerName]').fill('Khách tại quầy')
  await p.locator('input[name=customerPhone]').fill('0909876543')
  await p.locator('dialog dd').first().waitFor()
  assert.equal(await p.evaluate(() => document.body.scrollWidth <= innerWidth), true)
  order.status = 'PENDING_PAYMENT'
  paid = false
  await click('Tạo đơn và xem thanh toán')
  await p.getByText('SP_TEST DEPOSIT').waitFor()
  assert.equal(order.customerName, 'Khách tại quầy')
  await click('Đóng')
  await p.setViewportSize({ width: 1380, height: 860 })
  await nav('Báo cáo')
  const csv = p.waitForEvent('download')
  await click('Xuất CSV')
  assert.match((await csv).suggestedFilename(), /smartpitch-.*csv$/)
  await nav('Đơn đặt sân')
  await p.locator('.order').waitFor()
  order.status = 'CONFIRMED'
  paid = true
  await nav('Thu tiền')
  await p.locator('.order').click()
  p.once('dialog', (d) => d.accept())
  await p.getByRole('button', { name: /Đã thu/ }).click()
  await p.locator('dialog').getByText('Hoàn thành', { exact: true }).waitFor()
  await click('Đóng')
  await nav('Sân bóng')
  await p.locator('.pitch').click()
  await click('Sửa sân')
  await p.locator('input[name=name]').waitFor()
  await click('Đóng')
  await click('Đóng')
  await nav('Bảng giá')
  await click('Thêm giá')
  await p.locator('input[name=pricePerHour]').waitFor()
  await click('Đóng')
  await nav('Người dùng')
  await p.locator('button.row').click()
  await p.getByText('Thông tin người dùng').waitFor()
  await click('Đóng')
  await nav('Giao dịch trễ')
  await p.getByText('Chưa có giao dịch.').waitFor()
  await p.reload()
  await p.getByText('Chưa có giao dịch.').waitFor()
  await click('Đăng xuất')
  await p.getByText('Đăng nhập quản trị').waitFor()
  assert.equal(await p.evaluate(() => sessionStorage.getItem('smartpitch.token')), null)
  await p.locator('.gate input[name=identifier]').fill(user.email)
  await p.locator('.gate input[name=password]').fill('test-password')
  await click('Đăng nhập')
  await p.locator('.console').waitFor()
  await p.goto('http://127.0.0.1:5192/#admin')
  await p.waitForURL('**/admin')
  await p.locator('.kpis').waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'OK · khách hàng, phân quyền, 9 mục quản trị, đặt tại quầy, thu tiền và xuất báo cáo (API giả lập)',
  )
} finally {
  await browser?.close()
  await server.close()
}
