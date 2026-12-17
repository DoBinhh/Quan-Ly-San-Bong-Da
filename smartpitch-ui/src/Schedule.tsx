import { useState, useEffect, useRef } from 'react'
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Clock3,
  Layers,
  ReceiptText,
  UsersRound,
  RefreshCw,
  MapPin,
  Trash2,
  Timer,
} from 'lucide-react'
import { api, useData } from './api'
import { Fields, Feedback, Empty, Modal, useAction, useClock } from './common'
import {
  types,
  shift,
  today,
  time,
  dayLabel,
  hm,
  money,
  weekday,
  choose,
  busy,
  kindName,
  localISO,
  mins,
  type Kind,
  type User,
  type Choice,
  type Schedule,
  type Booking,
  type Quote,
} from './domain'
import * as sample from './preview'

export function SchedulePage({
  preview,
  user,
  login,
  open,
  initial,
  version,
}: {
  preview: boolean
  user: User | null
  login: () => void
  open: (code: string) => void
  initial?: number
  version: number
}) {
  const now = localISO(useClock(15000))
  const first = today()
  const [day, setDay] = useState(() => (now.slice(11, 16) >= '22:30' ? shift(first, 1) : first))
  const [week, setWeek] = useState(first)
  const [filter, setFilter] = useState<Kind | ''>('')
  const [selection, setSelection] = useState<Choice | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [contact, setContact] = useState({ customerName: '', customerPhone: '' })
  const [focus, setFocus] = useState(initial)
  const [offset, setOffset] = useState(() =>
    Math.min(1200, Math.max(960, Math.floor(mins(now.slice(11, 16)) / 60) * 60)),
  )
  const [count, setCount] = useState(8)
  const area = useRef<HTMLDivElement>(null)
  const dateInput = useRef<HTMLInputElement>(null)
  const {
    data: rows,
    error,
    refresh,
  } = useData<Schedule[]>(day + preview + version, async () =>
    preview ? sample.schedule(day) : api('/bookings/availability?date=' + day),
  )
  useEffect(() => {
    const obs = new ResizeObserver(([e]) => {
      const width = e.contentRect.width
      setCount(
        Math.max(
          2,
          Math.min(10, Math.floor((width - (width < 540 ? 91 : 145)) / (width < 540 ? 61 : 76))),
        ),
      )
    })
    obs.observe(area.current!)
    return () => obs.disconnect()
  }, [])
  const last = 1380 - count * 30
  const start = Math.min(last, offset)
  const row = rows?.find((r) => r.pitchId === selection?.id)
  const selected =
    row && selection && !busy(row, day, selection.start, selection.end, now) ? selection : null
  const details = selected && {
    bookingDate: day,
    startTime: time(selected.start) + ':00',
    endTime: time(selected.end) + ':00',
  }
  const price = useData<Quote>(
    details && row ? JSON.stringify([details, row.pitchType, preview]) : '',
    async () =>
      preview
        ? sample.calculate(row!.pitchType, day, selected!.start, selected!.end)
        : api('/pricing-rules/calculate', 'POST', { ...details, pitchType: row!.pitchType }),
  )
  const action = useAction()
  function changeDay(d: string) {
    if (!d || d < first) return
    setDay(d)
    setSelection(null)
    if (d < week || d > shift(week, 6)) setWeek(d)
  }
  useEffect(() => {
    if (day < first) changeDay(first)
  }, [first])
  function book() {
    if (preview || !selected || !price.data || !details || action.pending) return
    action.run(async () => {
      const order = await api<Booking>('/bookings', 'POST', {
        pitchId: selected.id,
        ...details,
        ...contact,
      })
      setConfirm(false)
      setSelection(null)
      refresh()
      open(order.bookingCode)
    })
  }
  const visible = rows?.filter((r) => !filter || r.pitchType === filter)
  const summary = selected && row && (
    <Fields
      rows={[
        ['Sân', row.pitchName],
        ['Ngày đá', dayLabel(day)],
        ['Khung giờ', time(selected.start) + ' – ' + time(selected.end)],
        ['Thời lượng', selected.end - selected.start + ' phút'],
      ]}
    />
  )
  return (
    <>
      <section className="hero">
        <div className="kicker">
          <i /> SMARTPITCH
        </div>
        <h1>
          Lịch đặt sân<span>.</span>
        </h1>
        <div className="line">
          <span>
            <Clock3 />
            05:00 – 23:00
          </span>
          <span>
            <Layers />
            Cọc 30%
          </span>
          <span>
            <Timer />
            Giữ chỗ 10 phút
          </span>
        </div>
      </section>
      <div className="workspace">
        <div className="left" ref={area}>
          <section className="card dates">
            <div className="spread">
              <div className="datePick">
                <button onClick={() => dateInput.current?.showPicker()}>
                  <CalendarDays />
                  Tháng {Number(day.slice(5, 7))}, {day.slice(0, 4)}
                </button>
                <input
                  aria-label="Chọn ngày"
                  type="date"
                  ref={dateInput}
                  min={first}
                  value={day}
                  onChange={(e) => changeDay(e.target.value)}
                />
              </div>
              <div className="line compact">
                <button
                  className="link"
                  onClick={() => {
                    setWeek(first)
                    changeDay(first)
                  }}
                >
                  Hôm nay
                </button>
                <button
                  className="icon"
                  aria-label="Tuần trước"
                  disabled={week <= first}
                  onClick={() => {
                    const d = shift(week, -7) < first ? first : shift(week, -7)
                    setWeek(d)
                    changeDay(d)
                  }}
                >
                  <ChevronLeft />
                </button>
                <button
                  className="icon"
                  aria-label="Tuần sau"
                  onClick={() => changeDay(shift(week, 7))}
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
            <div className="week">
              {Array.from({ length: 7 }, (_, i) => {
                const d = shift(week, i)
                return (
                  <button
                    key={d}
                    aria-pressed={day === d}
                    title={dayLabel(d)}
                    onClick={() => changeDay(d)}
                  >
                    <span>
                      {['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'][weekday(d)]}
                    </span>
                    <b>{d.slice(-2)}</b>
                    {d === first && <i />}
                  </button>
                )
              })}
            </div>
          </section>
          <section className="card board">
            <div className="spread wrap">
              <h2>Chọn giờ đá</h2>
              <div className="line compact">
                <select
                  aria-label="Loại sân"
                  value={filter}
                  onChange={(e) => {
                    setFilter(e.target.value as Kind | '')
                    setFocus(undefined)
                    setSelection(null)
                  }}
                >
                  <option value="">Tất cả loại sân</option>
                  {types.map((t) => (
                    <option key={t} value={t}>
                      {kindName(t)}
                    </option>
                  ))}
                </select>
                <button className="icon" onClick={refresh} aria-label="Tải lại lịch">
                  <RefreshCw />
                </button>
              </div>
            </div>
            <div className="spread wrap bar">
              <div className="legend">
                <span>
                  <i />
                  Trống
                </span>
                <span>
                  <i className="taken" />
                  Đã đặt
                </span>
                <span>
                  <i className="picked" />
                  Đang chọn
                </span>
                {day === first && time(start) <= now.slice(11, 16) && (
                  <span>
                    <i className="past" />
                    Đã qua
                  </span>
                )}
              </div>
              <div className="line compact">
                <button
                  className="icon"
                  disabled={start <= 300}
                  onClick={() => setOffset(Math.max(300, start - count * 30))}
                  aria-label="Giờ trước"
                >
                  <ChevronLeft />
                </button>
                <b>
                  {time(start)} – {time(start + count * 30)}
                </b>
                <button
                  className="icon"
                  disabled={start >= last}
                  onClick={() => setOffset(Math.min(last, start + count * 30))}
                  aria-label="Giờ sau"
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
            {!visible ? (
              <Feedback error={error} retry={refresh} />
            ) : !visible.length ? (
              <Empty>Chưa có sân thuộc loại này.</Empty>
            ) : (
              visible.map((r) => (
                <div
                  className={'slotline ' + (focus === r.pitchId ? 'focus' : '')}
                  key={r.pitchId}
                  style={{ gridTemplateColumns: 'var(--name) repeat(' + count + ',1fr)' }}
                >
                  <div className="name">
                    <b>{r.pitchName}</b>
                    <small>
                      <UsersRound />
                      {r.status === 'ACTIVE' ? r.pitchType.slice(-1) + ' người' : 'Bảo trì'}
                    </small>
                  </div>
                  {Array.from({ length: count }, (_, i) => {
                    const t = start + i * 30,
                      reason = busy(r, day, t, t + 30, now)
                    const on = selected?.id === r.pitchId && selected.start <= t && t < selected.end
                    return (
                      <button
                        key={t}
                        aria-pressed={!!on}
                        aria-label={r.pitchName + ' ' + time(t) + ' ' + reason}
                        className={
                          'slot ' +
                          (on
                            ? 'picked'
                            : reason === 'Đã qua' || reason === 'Bảo trì'
                              ? 'past'
                              : reason
                                ? 'taken'
                                : '')
                        }
                        title={reason || time(t) + ' – ' + time(t + 30)}
                        disabled={!!reason}
                        onClick={() => {
                          setFocus(undefined)
                          setSelection(choose(selected, r, day, t))
                        }}
                      >
                        {time(t)}
                      </button>
                    )
                  })}
                </div>
              ))
            )}
            <p className="hint">
              Mỗi ô là 30 phút. Chọn ô đầu và ô cuối để đặt nhiều khung giờ liên tiếp.
            </p>
          </section>
        </div>
        <aside className="card summary">
          <div className="spread">
            <h2>
              <ReceiptText />
              Thông tin đặt sân
            </h2>
            {selected && (
              <button aria-label="Bỏ chọn" className="icon" onClick={() => setSelection(null)}>
                <Trash2 />
              </button>
            )}
          </div>
          {summary || (
            <div className="blank">
              <div className="ticket">
                <CalendarDays />
                <MapPin />
              </div>
              <h3>Chưa chọn khung giờ</h3>
              <p>
                {row && selection
                  ? 'Khung giờ đã thay đổi. Vui lòng chọn lại.'
                  : 'Chọn giờ trống trên lịch để xem chi tiết và chi phí đặt sân.'}
              </p>
            </div>
          )}
          {selected &&
            (!price.data ? (
              <Feedback error={price.error} retry={price.refresh} />
            ) : (
              <div className="breakdown">
                {price.data.breakdown.map((s) => (
                  <div key={s.fromTime} className="spread">
                    <span>
                      {hm(s.fromTime)} – {hm(s.toTime)}
                    </span>
                    <span>{money(s.subtotal)}</span>
                  </div>
                ))}
              </div>
            ))}
          <div className="totals">
            <div className="spread">
              <span>Tổng tiền sân</span>
              <b>{price.data ? money(price.data.totalPrice) : '—'}</b>
            </div>
            <div className="spread">
              <strong>Tiền cọc (30%)</strong>
              <strong>{price.data ? money(price.data.depositAmount) : '—'}</strong>
            </div>
          </div>
          <button
            className="primary wide"
            disabled={!selected || !price.data || preview}
            onClick={() => {
              action.clear()
              if (user) {
                setContact({ customerName: user.fullName, customerPhone: user.phone })
                setConfirm(true)
              } else login()
            }}
          >
            {preview && selected
              ? 'Cần kết nối để đặt sân'
              : selected && !user
                ? 'Đăng nhập để đặt sân'
                : 'Tiếp tục đặt sân'}
            <ArrowRight />
          </button>
        </aside>
      </div>
      {confirm && user && (
        <Modal
          title="Xác nhận đặt sân"
          close={() => {
            if (!action.pending) setConfirm(false)
          }}
        >
          {summary}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              book()
            }}
          >
            <label>
              Người liên hệ
              <input
                required
                maxLength={100}
                value={contact.customerName}
                onChange={(e) => setContact({ ...contact, customerName: e.target.value })}
              />
            </label>
            <label>
              Điện thoại
              <input
                required
                type="tel"
                maxLength={20}
                value={contact.customerPhone}
                onChange={(e) => setContact({ ...contact, customerPhone: e.target.value })}
              />
            </label>
            <Fields
              rows={[
                ['Tổng tiền', price.data ? money(price.data.totalPrice) : '—'],
                ['Cọc cần trả', price.data ? money(price.data.depositAmount) : '—'],
              ]}
            />
            <p>Vui lòng thanh toán cọc trong 10 phút sau khi tạo đơn.</p>
            {action.error && (
              <Feedback
                error={action.error}
                retry={() => {
                  setConfirm(false)
                  refresh()
                }}
              />
            )}
            <button
              className="primary wide"
              disabled={
                action.pending ||
                !selected ||
                !!action.error ||
                !contact.customerName.trim() ||
                !contact.customerPhone.trim()
              }
            >
              <Check />
              {action.pending ? 'Đang tạo đơn…' : 'Xác nhận đặt sân'}
            </button>
          </form>
        </Modal>
      )}
    </>
  )
}
