import { useState } from 'react'
import { ChevronLeft, ChevronRight, RefreshCw, Check } from 'lucide-react'
import { api, useData } from '../api'
import { Empty, Feedback, Modal, Fields, useAction, useClock } from '../common'
import {
  today,
  shift,
  busy,
  mins,
  hm,
  localISO,
  states,
  money,
  type Schedule,
  type Booking,
  type Quote,
} from '../domain'
import { times, activeBooking } from './stats'

export type DeskSelection = { date: string; id?: number; start?: string }

export function Calendar({
  version,
  open,
  choose,
}: {
  version: number
  open: (code: string) => void
  choose: (s: DeskSelection) => void
}) {
  const [day, setDay] = useState(today)
  const now = useClock(30000)
  const [section, view] = useState(() =>
    Math.max(0, Math.min(2, Math.floor((mins(localISO().slice(11, 16)) - 300) / 360))),
  )
  const data = useData(day + ':' + version + ':' + Math.floor(now / 60000), async () => {
    const [rows, bookings] = await Promise.all([
      api<Schedule[]>('/bookings/availability?date=' + day),
      api<Booking[]>('/bookings?date=' + day),
    ])
    return {
      rows,
      bookings: bookings
        .filter((b) => activeBooking(b))
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    }
  })
  const start = section * 12
  return (
    <section className="card">
      <div className="spread wrap desk-tools">
        <div className="line compact">
          <button className="icon" aria-label="Ngày trước" onClick={() => setDay(shift(day, -1))}>
            <ChevronLeft />
          </button>
          <input
            aria-label="Ngày xem lịch"
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value || today())}
          />
          <button className="icon" aria-label="Ngày sau" onClick={() => setDay(shift(day, 1))}>
            <ChevronRight />
          </button>
          <button className="link" onClick={() => setDay(today())}>
            Hôm nay
          </button>
        </div>
        <div className="line wrap">
          <div className="segments">
            {['05:00 – 11:00', '11:00 – 17:00', '17:00 – 23:00'].map((v, i) => (
              <button key={i} aria-pressed={section === i} onClick={() => view(i)}>
                {v}
              </button>
            ))}
          </div>
          <button className="icon" onClick={data.refresh} aria-label="Tải lại lịch">
            <RefreshCw />
          </button>
        </div>
      </div>
      <div className="desk-key">
        {['Trống', 'Chờ cọc', 'Có lịch', 'Đang đá', 'Khóa liên kết', 'Đã qua'].map((label, i) => (
          <span key={label}>
            <i className={'paint c' + i} />
            {label}
          </span>
        ))}
      </div>
      {!data.data ? (
        <Feedback error={data.error} retry={data.refresh} />
      ) : (
        <>
          <div className="desk-scroll">
            <div className="timetable">
              <div className="hours">
                <b>Sân bóng</b>
                {times.slice(start, start + 12).map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              {data.data.rows.map((row) => (
                <div className="hours" key={row.pitchId}>
                  <b>
                    {row.pitchName}
                    <small>
                      {row.status === 'ACTIVE' ? row.pitchType.slice(-1) + ' người' : 'Bảo trì'}
                    </small>
                  </b>
                  {times.slice(start, start + 12).map((t) => {
                    const n = mins(t)
                    const order = data.data!.bookings.find(
                      (b) =>
                        b.pitchId === row.pitchId &&
                        mins(b.startTime) < n + 30 &&
                        mins(b.endTime) > n,
                    )
                    const reason = busy(row, day, n, n + 30)
                    const fill = order
                      ? order.status === 'PENDING_PAYMENT'
                        ? 1
                        : order.status === 'IN_PROGRESS'
                          ? 3
                          : 2
                      : reason.startsWith('Đã đặt ')
                        ? 4
                        : reason
                          ? 5
                          : 0
                    const label = order
                      ? order.customerName + ' · ' + states[order.status]
                      : reason || 'Đặt sân'
                    return (
                      <button
                        className={'paint c' + fill}
                        title={label}
                        aria-label={row.pitchName + ' ' + t + ' ' + label}
                        disabled={!order && !!reason}
                        key={t}
                        onClick={() =>
                          order
                            ? open(order.bookingCode)
                            : choose({ date: day, id: row.pitchId, start: t })
                        }
                      >
                        {order ? order.customerName.split(' ').at(-1) : reason ? '–' : '+'}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
          <p className="hint">
            Mỗi ô là 30 phút. Chọn ô trống để tạo đơn hoặc bấm vào tên khách để xem đơn.
          </p>
          <h2 className="desk-sub">Lịch trong ngày</h2>
          {data.data.bookings.length ? (
            data.data.bookings.map((b) => (
              <button key={b.id} className="row wrap" onClick={() => open(b.bookingCode)}>
                <b>
                  {hm(b.startTime)} – {hm(b.endTime)}
                </b>
                <span>{b.pitchName}</span>
                <span>
                  {b.customerName} · {b.customerPhone}
                </span>
                <span className={'badge ' + b.status}>{states[b.status]}</span>
              </button>
            ))
          ) : (
            <Empty>Chưa có lịch trong ngày.</Empty>
          )}
        </>
      )}
    </section>
  )
}

export function WalkIn({
  initial,
  close,
  created,
}: {
  initial: DeskSelection
  close: () => void
  created: (code: string) => void
}) {
  const [day, setDay] = useState(initial.date)
  const [id, setId] = useState(initial.id || 0)
  const [start, changeStart] = useState(initial.start || '')
  const [end, changeEnd] = useState('')
  const now = localISO(useClock(15000))
  const action = useAction()
  const rows = useData<Schedule[]>(day, () => api('/bookings/availability?date=' + day))
  const row = rows.data?.find((r) => r.pitchId === id)
  const starts = row
    ? times.slice(0, -1).filter((t) => !busy(row, day, mins(t), mins(t) + 30, now))
    : []
  const ends =
    row && starts.includes(start)
      ? times.filter((t) => t > start && !busy(row, day, mins(start), mins(t), now))
      : []
  const until = end || ends[1] || ends[0] || ''
  const interval = { bookingDate: day, startTime: start + ':00', endTime: until + ':00' }
  const price = useData<Quote>(
    row && ends.includes(until) ? JSON.stringify([id, interval]) : '',
    () => api('/pricing-rules/calculate', 'POST', { pitchType: row!.pitchType, ...interval }),
  )
  function reset() {
    changeStart('')
    changeEnd('')
    action.clear()
  }
  return (
    <Modal
      title="Đặt sân tại quầy"
      close={() => {
        if (!action.pending) close()
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!price.data || !row || !ends.includes(until)) return
          const f = new FormData(e.currentTarget)
          action.run(async () => {
            const customerName = String(f.get('customerName')).trim(),
              customerPhone = String(f.get('customerPhone')).trim()
            if (!customerName || !customerPhone)
              throw new Error('Vui lòng nhập tên và số điện thoại khách.')
            const b = await api<Booking>('/bookings', 'POST', {
              pitchId: row.pitchId,
              ...interval,
              customerName,
              customerPhone,
            })
            created(b.bookingCode)
          })
        }}
      >
        <fieldset disabled={action.pending} className="desk-form">
          <label>
            Ngày đá
            <input
              required
              aria-label="Ngày đá tại quầy"
              type="date"
              min={today()}
              value={day}
              onChange={(e) => {
                setDay(e.target.value || today())
                reset()
              }}
            />
          </label>
          <label>
            Sân bóng
            <select
              name="pitch"
              required
              value={id || ''}
              onChange={(e) => {
                setId(Number(e.target.value))
                reset()
              }}
            >
              <option value="">Chọn sân</option>
              {rows.data?.map((r) => (
                <option key={r.pitchId} disabled={r.status !== 'ACTIVE'} value={r.pitchId}>
                  {r.pitchName}
                  {r.status !== 'ACTIVE' ? ' · Bảo trì' : ''}
                </option>
              ))}
            </select>
          </label>
          {!rows.data ? (
            <Feedback error={rows.error} retry={rows.refresh} />
          ) : row && !starts.length ? (
            <p>Không còn giờ trống trên sân này.</p>
          ) : (
            <div className="line">
              <label>
                Giờ bắt đầu
                <select
                  required
                  value={starts.includes(start) ? start : ''}
                  name="startTime"
                  disabled={!row}
                  onChange={(e) => {
                    changeStart(e.target.value)
                    changeEnd('')
                  }}
                >
                  <option value="">Chọn giờ</option>
                  {starts.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Giờ kết thúc
                <select
                  required
                  name="endTime"
                  value={ends.includes(until) ? until : ''}
                  disabled={!ends.length}
                  onChange={(e) => changeEnd(e.target.value)}
                >
                  <option value="">Chọn giờ</option>
                  {ends.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <label>
            Tên khách
            <input name="customerName" required maxLength={100} autoComplete="off" />
          </label>
          <label>
            Số điện thoại
            <input name="customerPhone" type="tel" required maxLength={20} autoComplete="off" />
          </label>
          {ends.length > 0 &&
            (!price.data ? (
              <Feedback error={price.error} retry={price.refresh} />
            ) : (
              <Fields
                rows={[
                  ['Tổng tiền sân', money(price.data.totalPrice)],
                  ['Cần thu cọc', money(price.data.depositAmount)],
                ]}
              />
            ))}
          <p className="hint">
            Đơn được tạo bằng tài khoản quản trị. Sau khi tạo, mở chi tiết để ghi nhận tiền cọc
            trong 10 phút.
          </p>
          {action.error && (
            <>
              <Feedback error={action.error} />
              <button
                type="button"
                className="link"
                onClick={() => {
                  reset()
                  rows.refresh()
                }}
              >
                Kiểm tra lại lịch
              </button>
            </>
          )}
          <button className="primary wide" disabled={!price.data || !!action.error}>
            <Check />
            Tạo đơn và xem thanh toán
          </button>
        </fieldset>
      </form>
    </Modal>
  )
}
