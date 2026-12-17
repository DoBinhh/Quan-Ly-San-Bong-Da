import { useState } from 'react'
import {
  ArrowUpRight,
  CalendarCheck,
  Wallet,
  Receipt,
  Grid2X2,
  Download,
  ChevronRight,
  Clock3,
} from 'lucide-react'
import { api, useData } from '../api'
import {
  dayLabel,
  localISO,
  hm,
  states,
  mins,
  money,
  shift,
  today,
  type Report,
  type Schedule,
  type Booking,
} from '../domain'
import { Empty, Feedback, useClock } from '../common'
import { rangeSeries, live, occupancy } from './stats'
type Range = { from: string; to: string }
const shortDate = (iso: string) => dayLabel(iso).slice(0, 5)
const compact = (n: number) =>
  n >= 1e9
    ? (n / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' tỷ'
    : n >= 1e6
      ? (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tr'
      : n >= 1e3
        ? Math.round(n / 1e3) + 'k'
        : String(n)

function DailyChart({ report, range }: { report: Report; range: Range }) {
  const data = rangeSeries(report, range.from, range.to)
  const [hover, show] = useState<number>()
  const current = hover === undefined ? undefined : data[hover]
  const max = Math.max(...data.map((d) => d.revenue), 0)
  const unit = max ? 10 ** Math.floor(Math.log10(max)) : 1
  const top = (Math.ceil((max / unit) * 2) * unit) / 2
  return (
    <section className="card revenue-plot">
      <div className="spread wrap">
        <h2>Doanh thu theo ngày</h2>
        <small>Đơn vị VND</small>
      </div>
      {!top ? (
        <Empty>Chưa có khoản thu trong thời gian này.</Empty>
      ) : (
        <>
          <div className="chart-caption" aria-live="polite">
            {current ? (
              <>
                {shortDate(current.first)}
                {current.first !== current.last ? ' – ' + shortDate(current.last) : ''} ·{' '}
                <b>{money(current.revenue)}</b> · {current.count} giao dịch
              </>
            ) : (
              <>
                Trung bình mỗi ngày{' '}
                <b>
                  {money(
                    Math.round(
                      report.totalRevenue /
                        ((Date.parse(range.to) - Date.parse(range.from)) / 86400000 + 1),
                    ),
                  )}
                </b>
              </>
            )}
          </div>
          <div className="plot">
            {[0, 1, 2, 3, 4].map((n) => (
              <div key={n} className="grid-level" style={{ bottom: n * 25 + '%' }}>
                <span>{compact((top * n) / 4)}</span>
              </div>
            ))}
            <div className="columns" onMouseLeave={() => show(undefined)}>
              {data.map((d, i) => {
                const name =
                  dayLabel(d.first) +
                  (d.first !== d.last ? ' – ' + dayLabel(d.last) : '') +
                  ' · ' +
                  money(d.revenue)
                return (
                  <button
                    key={d.first}
                    title={name}
                    aria-label={name}
                    onMouseEnter={() => show(i)}
                    onFocus={() => show(i)}
                    onBlur={() => show(undefined)}
                    onClick={() => show(i)}
                  >
                    <i style={{ height: (d.revenue / top) * 100 + '%' }} />
                    {i % Math.ceil(data.length / 6) === 0 && <small>{shortDate(d.first)}</small>}
                  </button>
                )
              })}
            </div>
          </div>
        </>
      )}
    </section>
  )
}

function Methods({ report: r }: { report: Report }) {
  const share = r.totalRevenue ? (r.vietQrRevenue / r.totalRevenue) * 100 : 0
  return (
    <section className="card methods">
      <h2>Phương thức thu</h2>
      <div
        className="ring"
        style={{
          background: r.totalRevenue
            ? 'conic-gradient(#10865c ' + share + '%, #aee571 0)'
            : '#e9efec',
        }}
      >
        <div>
          <strong>{r.totalTransactions}</strong>
          <small>Giao dịch</small>
        </div>
      </div>
      {(
        [
          ['VietQR', r.vietQrRevenue],
          ['Tiền mặt', r.cashRevenue],
        ] as const
      ).map(([k, v]) => (
        <div key={k} className="spread method">
          <span>
            <i />
            {k}
          </span>
          <b>{money(v)}</b>
        </div>
      ))}
    </section>
  )
}
function exportDaily(report: Report, range: Range) {
  const csv = [
    ['Ngày thu', 'Số giao dịch', 'Doanh thu VND'],
    ...report.dailyRevenue.map((r) => [r.date, r.transactionCount, r.revenue]),
  ]
    .map((row) => row.join(','))
    .join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'smartpitch-' + range.from + '-' + range.to + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function Overview({
  version,
  open,
  reports = false,
}: {
  version: number
  open: (code: string) => void
  reports?: boolean
}) {
  const now = useClock(30000)
  const day = today()
  const [period, select] = useState('7')
  const [custom, set] = useState({ from: day.slice(0, 8) + '01', to: day })
  const range =
    period === 'custom'
      ? custom
      : {
          from: period === 'month' ? day.slice(0, 8) + '01' : shift(day, 1 - Number(period)),
          to: day,
        }
  const valid = range.from && range.to && range.from <= range.to
  const url = '/reports/revenue?fromDate=' + range.from + '&toDate=' + range.to
  const info = useData<Report>(valid ? url + ':' + version : '', () => api(url))
  const r = info.data
  const schedule = useData<Schedule[]>(
    reports ? '' : 'live-' + version + day + Math.floor(now / 60000),
    () => api('/bookings/availability?date=' + day),
  )
  const orders = useData<Booking[]>(reports ? '' : 'recent-' + version, () => api('/bookings'))
  const recent = orders.data
    ?.slice()
    .sort((a, b) => b.id - a.id)
    .slice(0, 6)
  const minute = mins(localISO(now).slice(11, 16))
  const available = schedule.data?.filter((s) => live(s, minute) === 'Đang trống').length
  return (
    <div className="overview">
      <div className="spread wrap period">
        <div className="line wrap">
          <select
            aria-label="Khoảng báo cáo"
            value={period}
            onChange={(e) => select(e.target.value)}
          >
            <option value="1">Hôm nay</option>
            <option value="7">7 ngày qua</option>
            <option value="30">30 ngày qua</option>
            <option value="month">Tháng này</option>
            <option value="custom">Tùy chọn</option>
          </select>
          {period === 'custom' ? (
            <>
              <input
                type="date"
                aria-label="Từ ngày"
                value={custom.from}
                onChange={(e) => set({ ...custom, from: e.target.value })}
              />
              <span>–</span>
              <input
                type="date"
                aria-label="Đến ngày"
                value={custom.to}
                onChange={(e) => set({ ...custom, to: e.target.value })}
              />
            </>
          ) : (
            <span>
              {dayLabel(range.from)} – {dayLabel(range.to)}
            </span>
          )}
        </div>
        <button className="secondary" disabled={!r} onClick={() => r && exportDaily(r, range)}>
          <Download />
          Xuất CSV
        </button>
      </div>
      {!valid ? (
        <Feedback error="Chọn khoảng ngày hợp lệ." />
      ) : !r ? (
        <Feedback error={info.error} retry={info.refresh} />
      ) : (
        <>
          <div className="kpis">
            <section>
              <div>
                <span>Doanh thu</span>
                <Wallet />
              </div>
              <strong>{money(r.totalRevenue)}</strong>
              <small>{r.totalTransactions} giao dịch thành công</small>
            </section>
            <section>
              <div>
                <span>Đơn đặt sân</span>
                <CalendarCheck />
              </div>
              <strong>{r.totalBookings}</strong>
              <small>{r.completedBookings} đơn hoàn thành</small>
            </section>
            <section>
              <div>
                <span>Hủy hoặc hết hạn</span>
                <Receipt />
              </div>
              <strong>{r.cancelledOrExpiredBookings}</strong>
              <small>
                {r.totalBookings
                  ? Math.round((r.cancelledOrExpiredBookings / r.totalBookings) * 100) +
                    '% tổng số đơn'
                  : 'Chưa phát sinh đơn'}
              </small>
            </section>
            {reports ? (
              <section>
                <div>
                  <span>Tiền mặt</span>
                  <Wallet />
                </div>
                <strong>{money(r.cashRevenue)}</strong>
                <small>Đã thu tại quầy</small>
              </section>
            ) : (
              <a href="#schedule">
                <div>
                  <span>Sân trống hiện tại</span>
                  <Grid2X2 />
                </div>
                <strong>{schedule.data ? available + ' / ' + schedule.data.length : '—'}</strong>
                <small>
                  Xem lịch sân <ArrowUpRight />
                </small>
              </a>
            )}
          </div>
          <div className="report-grid">
            <DailyChart report={r} range={range} />
            <Methods report={r} />
          </div>
          {reports && (
            <section className="card">
              <h2>Chi tiết theo ngày nhận tiền</h2>
              <p className="hint">Doanh thu theo ngày nhận tiền. Số đơn tính theo ngày đá.</p>
              {r.dailyRevenue.length ? (
                r.dailyRevenue.map((d) => (
                  <div className="row wrap" key={d.date}>
                    <b>{dayLabel(d.date)}</b>
                    <span>{d.transactionCount} giao dịch</span>
                    <b>{money(d.revenue)}</b>
                  </div>
                ))
              ) : (
                <Empty>Chưa có khoản thu.</Empty>
              )}
            </section>
          )}
        </>
      )}
      {!reports && (
        <div className="report-grid">
          <section className="card">
            <div className="spread">
              <h2>Đơn mới nhất</h2>
              <a className="line more" href="#orders">
                Tất cả <ChevronRight />
              </a>
            </div>
            {!recent ? (
              <Feedback error={orders.error} retry={orders.refresh} />
            ) : !recent.length ? (
              <Empty>Chưa có đơn đặt sân.</Empty>
            ) : (
              recent.map((b) => (
                <button key={b.id} className="recent" onClick={() => open(b.bookingCode)}>
                  <div>
                    <b>{b.customerName}</b>
                    <small>
                      {b.pitchName} · {hm(b.startTime)} · {shortDate(b.bookingDate)}
                    </small>
                  </div>
                  <b>{money(b.pitchPrice)}</b>
                  <span className={'badge ' + b.status}>{states[b.status]}</span>
                </button>
              ))
            )}
          </section>
          <section className="card">
            <div className="spread">
              <h2>Tình trạng sân</h2>
              <small>
                <Clock3 />
                {localISO(now).slice(11, 16)}
              </small>
            </div>
            {!schedule.data ? (
              <Feedback error={schedule.error} retry={schedule.refresh} />
            ) : !schedule.data.length ? (
              <Empty>Chưa có sân.</Empty>
            ) : (
              schedule.data.map((s) => (
                <a className="facility" href="#schedule" key={s.pitchId}>
                  <div className="spread">
                    <b>{s.pitchName}</b>
                    <small>{live(s, minute)}</small>
                  </div>
                  <progress aria-label={s.pitchName} max={100} value={occupancy(s)} />{' '}
                  <small>{occupancy(s)}% thời gian bận hôm nay</small>
                </a>
              ))
            )}
          </section>
        </div>
      )}
    </div>
  )
}
