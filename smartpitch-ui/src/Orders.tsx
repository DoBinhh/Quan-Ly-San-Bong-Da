import { useEffect, useState } from 'react'
import { ArrowRight, Clock3, RefreshCw, QrCode } from 'lucide-react'
import { api, useData } from './api'
import {
  dayLabel,
  epoch,
  hm,
  money,
  pad,
  query,
  states,
  type Booking,
  type Payment,
  type QR,
} from './domain'
import { Empty, Feedback, Fields, Modal, useAction, useClock } from './common'

export function Orders({
  admin = false,
  collect = false,
  open,
  version,
}: {
  admin?: boolean
  collect?: boolean
  open: (code: string) => void
  version: number
}) {
  const [filter, set] = useState('')
  const url = admin ? '/bookings' + filter : '/bookings/my'
  const orders = useData<Booking[]>(url + ':' + version, () => api(url))
  const visible = collect
    ? orders.data?.filter(
        (b) =>
          ['CONFIRMED', 'IN_PROGRESS'].includes(b.status) ||
          (b.status === 'PENDING_PAYMENT' && epoch(b.expiredAt) > Date.now()),
      )
    : orders.data
  return (
    <section className="card">
      <div className="spread">
        <h2>{collect ? 'Đơn chờ thu tiền' : admin ? 'Quản lý đơn đặt sân' : 'Đơn của tôi'}</h2>
        <button className="icon" onClick={orders.refresh} aria-label="Tải lại đơn">
          <RefreshCw />
        </button>
      </div>
      {admin && (
        <form
          className="line filters"
          onReset={() => set('')}
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            set(
              query({
                date: String(f.get('date')),
                status: String(f.get('status')),
                keyword: String(f.get('keyword')).trim(),
              }),
            )
          }}
        >
          <input aria-label="Ngày đá" type="date" name="date" />
          <select aria-label="Trạng thái" name="status">
            <option value="">Tất cả trạng thái</option>
            {Object.entries(states)
              .filter(
                ([k]) => !collect || ['PENDING_PAYMENT', 'CONFIRMED', 'IN_PROGRESS'].includes(k),
              )
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </select>
          <input name="keyword" placeholder="Mã đơn, tên, số điện thoại" />
          <button className="primary">Lọc</button>
          <button type="reset" className="link">
            Đặt lại
          </button>
        </form>
      )}
      {!visible ? (
        <Feedback error={orders.error} retry={orders.refresh} />
      ) : !visible.length ? (
        <Empty>Chưa có đơn đặt sân.</Empty>
      ) : (
        visible.map((b) => (
          <button className="row order" key={b.id} onClick={() => open(b.bookingCode)}>
            <div>
              <b>{b.pitchName}</b>
              <small>{b.bookingCode}</small>
            </div>
            <div>
              {dayLabel(b.bookingDate)} · {hm(b.startTime)} – {hm(b.endTime)}
              <small>
                {b.customerName}
                {admin && ' · ' + b.customerPhone}
              </small>
            </div>
            <b>
              {money(
                collect
                  ? b.status === 'PENDING_PAYMENT'
                    ? b.depositAmount
                    : b.pitchPrice - b.depositAmount
                  : b.pitchPrice,
              )}
              {collect && <small>{b.status === 'PENDING_PAYMENT' ? 'Cần cọc' : 'Còn lại'}</small>}
            </b>
            <span className={'badge ' + b.status}>{states[b.status]}</span>
            <ArrowRight />
          </button>
        ))
      )}
    </section>
  )
}
export function Payments({ items, open }: { items: Payment[]; open?: (code: string) => void }) {
  return (
    <>
      {!items.length ? (
        <Empty>Chưa có giao dịch.</Empty>
      ) : (
        items.map((p) => (
          <div key={p.id} className="row wrap">
            <div>
              <b>{p.bookingCode}</b>
              <small>
                {dayLabel(p.paidAt.slice(0, 10))} · {p.paidAt.slice(11, 16)}
              </small>
            </div>
            <div>
              {p.paymentType === 'FINAL' ? 'Phần còn lại' : 'Đặt cọc'} ·{' '}
              {p.method === 'CASH' ? 'Tiền mặt' : 'VietQR'}
              <small>{p.status === 'SUCCESS' ? 'Thành công' : 'Cần rà soát'}</small>
            </div>
            <b>{money(p.amount)}</b>
            {open && (
              <button className="link" onClick={() => open(p.bookingCode)}>
                Xem đơn
              </button>
            )}
          </div>
        ))
      )}
    </>
  )
}
function Transfer({ code, type }: { code: string; type: string }) {
  const qr = useData<QR>(code + type, () =>
    api('/payments/vietqr/' + encodeURIComponent(code) + '?paymentType=' + type),
  )
  if (!qr.data) return <Feedback error={qr.error} retry={qr.refresh} />
  const q = qr.data
  return (
    <div className="qr">
      <img src={q.qrImageUrl} alt="VietQR chuyển khoản" />
      <Fields
        rows={[
          ['Ngân hàng', q.bankId],
          ['Tài khoản', q.accountNo],
          ['Chủ tài khoản', q.accountName],
          ['Số tiền', money(q.amount)],
          ['Nội dung', q.transferContent],
        ]}
      />
      <p>
        Kiểm tra người nhận trước khi chuyển. Trạng thái đơn sẽ cập nhật sau khi máy chủ ghi nhận
        giao dịch.
      </p>
    </div>
  )
}
export function OrderDetails({
  code,
  admin,
  close,
  changed,
}: {
  code: string
  admin: boolean
  close: () => void
  changed: () => void
}) {
  const [version, reload] = useState(0)
  const [confirm, setConfirm] = useState(false)
  const [showQR, show] = useState(false)
  const [stale, setStale] = useState(false)
  const [record, setRecord] = useState<{ b: Booking; payments: Payment[] }>()
  const action = useAction()
  const detail = useData(code + version, async () => {
    const b = await api<Booking>('/bookings/' + encodeURIComponent(code))
    const payments = await api<Payment[]>('/payments/booking/' + b.id)
    return { b, payments }
  })
  const now = useClock(1000)
  const info = detail.data || record,
    b = info?.b
  const pending = b?.status === 'PENDING_PAYMENT'
  const seconds = b && pending ? Math.max(0, Math.ceil((epoch(b.expiredAt) - now) / 1000)) : 0
  const ended = !!b && ['EXPIRED', 'CANCELLED', 'COMPLETED'].includes(b.status)
  useEffect(() => {
    if (detail.data) {
      if (record && record.b.status !== detail.data.b.status) {
        show(false)
        setConfirm(false)
        changed()
      }
      setRecord(detail.data)
      setStale(false)
    }
  }, [detail.data])
  useEffect(() => {
    if (!b || ended || detail.error || action.pending) return
    const id = setInterval(
      () => {
        if (!document.hidden) reload((v) => v + 1)
      },
      pending || showQR ? 5000 : 15000,
    )
    return () => clearInterval(id)
  }, [pending, showQR, ended, !!b, detail.error, action.pending])
  function update(path: string, method: string, data?: unknown) {
    action.run(async () => {
      setStale(true)
      await api(path, method, data)
      setConfirm(false)
      show(false)
      changed()
      reload((v) => v + 1)
    })
  }
  const type = pending ? 'DEPOSIT' : 'FINAL'
  const alreadyPaid = info?.payments.some((p) => p.paymentType === type && p.status === 'SUCCESS')
  const canPay = b && !ended && (!pending || seconds > 0) && !alreadyPaid && !detail.error
  return (
    <Modal
      title="Chi tiết đơn đặt sân"
      close={() => {
        if (!action.pending) close()
      }}
    >
      {detail.error && <Feedback error={detail.error} retry={() => reload((v) => v + 1)} />}
      {!b && !detail.error && <Feedback />}
      {b && info && (
        <>
          <div className="spread wrap">
            <b>{b.bookingCode}</b>
            <span className={'badge ' + b.status}>{states[b.status]}</span>
          </div>
          <Fields
            rows={[
              ['Sân bóng', b.pitchName],
              [
                'Lịch đá',
                dayLabel(b.bookingDate) + ' · ' + hm(b.startTime) + ' – ' + hm(b.endTime),
              ],
              ['Người đặt', b.customerName + ' · ' + b.customerPhone],
              ['Giá sân', money(b.pitchPrice)],
              ['Tiền cọc', money(b.depositAmount)],
            ]}
          />
          {pending && (
            <div className="notice">
              <Clock3 />
              {seconds
                ? 'Còn ' + pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60) + ' để đặt cọc'
                : 'Đã hết thời gian giữ sân. Đang chờ cập nhật trạng thái.'}
            </div>
          )}
          {canPay &&
            (!pending && !showQR ? (
              <button className="primary wide" onClick={() => show(true)}>
                <QrCode />
                Thanh toán phần còn lại
              </button>
            ) : (
              <Transfer code={code} type={type} />
            ))}
          <div className="spread">
            <h3>Lịch sử thanh toán</h3>
            <button
              onClick={() => {
                action.clear()
                reload((v) => v + 1)
              }}
              className="icon"
              aria-label="Cập nhật đơn"
            >
              <RefreshCw />
            </button>
          </div>
          <Payments items={info.payments} />
          {admin && canPay && !confirm && (
            <div className="adminbox">
              {b.status === 'CONFIRMED' && (
                <button
                  className="secondary wide"
                  disabled={action.pending || stale}
                  onClick={() =>
                    update('/bookings/' + b.id + '/status', 'PATCH', { status: 'IN_PROGRESS' })
                  }
                >
                  Bắt đầu trận đấu
                </button>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const f = new FormData(e.currentTarget)
                  const amount = pending ? b.depositAmount : b.pitchPrice - b.depositAmount
                  if (window.confirm('Xác nhận đã thu ' + money(amount) + ' cho đơn ' + code + '?'))
                    update('/payments/manual', 'POST', {
                      bookingId: b.id,
                      method: f.get('method'),
                      paymentType: type,
                      amount,
                    })
                }}
              >
                <label>
                  Ghi nhận tại quầy
                  <select name="method">
                    <option value="CASH">Tiền mặt</option>
                    <option value="VIETQR">VietQR</option>
                  </select>
                </label>
                <button className="primary" disabled={action.pending || stale}>
                  Đã thu {money(pending ? b.depositAmount : b.pitchPrice - b.depositAmount)}
                </button>
              </form>
            </div>
          )}
          {action.error && <Feedback error={action.error} />}
          {!ended &&
            (confirm ? (
              <div>
                <p>Xác nhận hủy đơn này? Tiền đã thanh toán sẽ không tự động được hoàn.</p>
                <div className="line">
                  <button className="secondary" onClick={() => setConfirm(false)}>
                    Giữ đơn
                  </button>
                  <button
                    className="danger"
                    disabled={stale || action.pending}
                    onClick={() => update('/bookings/' + b.id + '/cancel', 'PATCH')}
                  >
                    Xác nhận hủy
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="link danger"
                disabled={stale || action.pending}
                onClick={() => setConfirm(true)}
              >
                Hủy đặt sân
              </button>
            ))}
        </>
      )}
    </Modal>
  )
}
