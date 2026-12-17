import { useEffect, useState } from 'react'
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  Goal,
  Tags,
  UsersRound,
  Wallet,
  ChartColumn,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
  Plus,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  ClockAlert,
} from 'lucide-react'
import { api, token, useData } from './api'
import { dayLabel, today, type User, type Payment } from './domain'
import { Orders, OrderDetails, Payments } from './Orders'
import { Pitches, Rates } from './Catalog'
import { Empty, Feedback, Fields, Modal, useAction } from './common'
import { Overview } from './admin/Overview'
import { Calendar, WalkIn, type DeskSelection } from './admin/Desk'
import './admin/admin.css'

const pages = [
  ['overview', 'Tổng quan', LayoutDashboard],
  ['schedule', 'Lịch điều hành', CalendarDays],
  ['orders', 'Đơn đặt sân', ClipboardList],
  ['payments', 'Thu tiền', Wallet],
  ['reviews', 'Giao dịch trễ', ClockAlert],
  ['pitches', 'Sân bóng', Goal],
  ['rates', 'Bảng giá', Tags],
  ['users', 'Người dùng', UsersRound],
  ['reports', 'Báo cáo', ChartColumn],
] as const
function currentPage() {
  return pages.find((p) => p[0] === location.hash.slice(1)) || pages[0]
}

function Logo() {
  return (
    <a href="/admin" className="brand">
      <img src="/mark.svg" alt="" />
      Smart<span>Pitch</span>
    </a>
  )
}

function AdminLogin({ expired, done }: { expired: boolean; done: (u: User) => void }) {
  const a = useAction()
  return (
    <main className="gate">
      <section className="card">
        <Logo />
        <h1>Đăng nhập quản trị</h1>
        <p>
          {expired
            ? 'Phiên đã hết hạn. Vui lòng đăng nhập lại.'
            : 'Dành cho tài khoản quản trị sân bóng.'}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const f = Object.fromEntries(new FormData(e.currentTarget))
            a.run(async () => {
              const auth = await api<{ user: User; accessToken: string }>('/auth/login', 'POST', f)
              if (auth.user.role !== 'ADMIN')
                throw new Error('Tài khoản này không có quyền quản trị.')
              sessionStorage.setItem('smartpitch.token', auth.accessToken)
              done(auth.user)
            })
          }}
        >
          <label>
            Email hoặc số điện thoại
            <input name="identifier" required autoComplete="username" />
          </label>
          <label>
            Mật khẩu
            <input name="password" type="password" required autoComplete="current-password" />
          </label>
          {a.error && <Feedback error={a.error} />}
          <button className="primary wide" disabled={a.pending}>
            <ShieldCheck />
            Đăng nhập
          </button>
        </form>
        <a className="link" href="/">
          Về trang đặt sân
        </a>
      </section>
    </main>
  )
}
export default function Admin() {
  const [session, setSession] = useState(token)
  const [expired, setExpired] = useState(false)
  const [signed, setSigned] = useState<User>()
  const me = useData<User>(session && !signed ? 'admin-session' : '', () => api('/auth/me'))
  const user = signed || me.data
  function logout() {
    sessionStorage.removeItem('smartpitch.token')
    setSession(null)
    setSigned(undefined)
  }
  useEffect(() => {
    function end() {
      logout()
      setExpired(true)
    }
    document.title = 'Quản trị · SmartPitch'
    window.addEventListener('session-expired', end)
    return () => window.removeEventListener('session-expired', end)
  }, [])
  if (!session)
    return (
      <AdminLogin
        expired={expired}
        done={(u) => {
          setSigned(u)
          setSession(token())
          setExpired(false)
        }}
      />
    )
  if (!user)
    return (
      <main className="gate">
        <div className="card">
          <Feedback error={me.error} retry={me.refresh} />
          {me.error && (
            <button className="link" onClick={logout}>
              Đăng nhập lại
            </button>
          )}
        </div>
      </main>
    )
  if (user.role !== 'ADMIN')
    return (
      <main className="gate">
        <div className="card">
          <Logo />
          <h2>Bạn cần quyền quản trị</h2>
          <a className="link" href="/">
            Về trang đặt sân
          </a>
          <button className="secondary" onClick={logout}>
            Đổi tài khoản
          </button>
        </div>
      </main>
    )
  return <Workspace user={user} logout={logout} />
}

function Workspace({ user, logout }: { user: User; logout: () => void }) {
  const [[page, label], change] = useState(currentPage)
  const [drawer, toggle] = useState(false)
  const [version, set] = useState(0)
  const [code, open] = useState('')
  const [profile, view] = useState(false)
  const [desk, choose] = useState<DeskSelection>()
  const refresh = () => set((v) => v + 1)
  const reviews = useData<Payment[]>('reviews-' + version, () => api('/payments/late-reviews'))
  useEffect(() => {
    function navigate() {
      change(currentPage())
      toggle(false)
      open('')
      view(false)
      choose(undefined)
      window.scrollTo(0, 0)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') toggle(false)
    }
    window.addEventListener('hashchange', navigate)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('keydown', escape)
    }
  }, [])
  useEffect(() => {
    document.title = label + ' · SmartPitch Admin'
  }, [label])
  return (
    <div className={'console ' + (drawer ? 'menu-open' : '')}>
      {drawer && (
        <button
          aria-label="Đóng thanh điều hướng"
          className="shade"
          onClick={() => toggle(false)}
        />
      )}
      <aside className="rail">
        <div className="spread">
          <Logo />
          <button className="menu-switch" aria-label="Đóng menu" onClick={() => toggle(false)}>
            <X />
          </button>
        </div>
        <div className="rail-menu" role="navigation" aria-label="Quản trị">
          {pages.map(([id, name, Icon], idx) => (
            <div key={id}>
              {[0, 3, 5].includes(idx) && (
                <small>{idx === 0 ? 'Vận hành' : idx === 3 ? 'Thanh toán' : 'Quản lý'}</small>
              )}
              <a
                href={'#' + id}
                onClick={() => toggle(false)}
                aria-current={page === id ? 'page' : undefined}
              >
                <Icon />
                {name}
                {id === 'reviews' && !!reviews.data?.length && <b>{reviews.data.length}</b>}
              </a>
            </div>
          ))}
        </div>
        <div className="rail-foot">
          <a href="/">
            <ArrowUpRight />
            Trang đặt sân
          </a>
          <button onClick={logout}>
            <LogOut />
            Đăng xuất
          </button>
        </div>
      </aside>
      <div className="admin-body">
        <div className="admin-bar spread">
          <div className="line">
            <button
              className="menu-switch icon"
              aria-label="Mở menu"
              aria-expanded={drawer}
              onClick={() => toggle(true)}
            >
              <Menu />
            </button>
            <span className="crumb">
              Quản trị <ChevronRight />
            </span>
            <b>{label}</b>
          </div>
          <div className="line">
            <span className="admin-date">
              <CalendarDays />
              {dayLabel(today())}
            </span>
            <button className="identity" aria-label={user.fullName} onClick={() => view(true)}>
              <i>
                {user.fullName
                  .trim()
                  .split(/\s+/)
                  .slice(-2)
                  .map((n) => n[0])
                  .join('')
                  .toUpperCase()}
              </i>
              <span>
                {user.fullName}
                <small>Quản trị viên</small>
              </span>
            </button>
          </div>
        </div>
        <main className="admin-main">
          <div className="spread wrap admin-title">
            <h1>{page === 'overview' ? 'Tổng quan vận hành' : label}</h1>
            <div className="line">
              <button className="icon" onClick={refresh} aria-label="Làm mới dữ liệu">
                <RefreshCw />
              </button>
              <button className="primary" onClick={() => choose({ date: today() })}>
                <Plus />
                Đặt sân tại quầy
              </button>
            </div>
          </div>
          {page === 'overview' && <Overview open={open} version={version} />}
          {page === 'schedule' && <Calendar open={open} version={version} choose={choose} />}
          {page === 'orders' && <Orders admin open={open} version={version} />}
          {page === 'payments' && <Orders admin collect open={open} version={version} />}
          {page === 'pitches' && <Pitches key={version} admin preview={false} book={() => {}} />}
          {page === 'rates' && <Rates key={version} admin preview={false} />}
          {page === 'users' && <Users key={version} />}
          {page === 'reports' && <Overview reports open={open} version={version} />}
          {page === 'reviews' && (
            <section className="card">
              <h2>Giao dịch trễ cần rà soát</h2>
              {!reviews.data ? (
                <Feedback error={reviews.error} retry={reviews.refresh} />
              ) : (
                <Payments items={reviews.data} open={open} />
              )}
            </section>
          )}
        </main>
      </div>
      {profile && (
        <Modal title="Tài khoản quản trị" close={() => view(false)}>
          <Fields
            rows={[
              ['Họ tên', user.fullName],
              ['Email', user.email],
              ['Số điện thoại', user.phone],
            ]}
          />
          <button className="secondary" onClick={logout}>
            Đăng xuất
          </button>
        </Modal>
      )}
      {desk && (
        <WalkIn
          initial={desk}
          close={() => choose(undefined)}
          created={(c) => {
            choose(undefined)
            refresh()
            open(c)
          }}
        />
      )}
      {code && (
        <OrderDetails
          key={code}
          admin
          code={code}
          close={() => {
            open('')
            refresh()
          }}
          changed={refresh}
        />
      )}
    </div>
  )
}

function Users() {
  const [id, select] = useState(0)
  const list = useData<User[]>('users', () => api('/users'))
  const detail = useData<User>(id ? String(id) : '', () => api('/users/' + id))
  const u = detail.data
  const [term, search] = useState('')
  const matching = list.data?.filter((x) =>
    [x.fullName, x.phone, x.email].some((v) => v.toLowerCase().includes(term.toLowerCase().trim())),
  )
  return (
    <section className="card">
      <div className="spread wrap">
        <h2>Danh sách tài khoản</h2>
        <input
          type="search"
          placeholder="Tên, email hoặc số điện thoại"
          aria-label="Tìm tài khoản"
          value={term}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      {!list.data ? (
        <Feedback error={list.error} retry={list.refresh} />
      ) : !matching?.length ? (
        <Empty>Không có tài khoản phù hợp.</Empty>
      ) : (
        matching.map((x) => (
          <button className="row wrap" key={x.id} onClick={() => select(x.id)}>
            <b>{x.fullName}</b>
            <span>{x.phone}</span>
            <span>{x.email}</span>
            <span>{x.role === 'ADMIN' ? 'Quản trị' : 'Khách hàng'}</span>
          </button>
        ))
      )}
      {id !== 0 && (
        <Modal title="Thông tin người dùng" close={() => select(0)}>
          {!u ? (
            <Feedback error={detail.error} retry={detail.refresh} />
          ) : (
            <Fields
              rows={[
                ['Họ tên', u.fullName],
                ['Email', u.email],
                ['Số điện thoại', u.phone],
                ['Ngày đăng ký', dayLabel(u.createdAt.slice(0, 10))],
                ['Quyền', u.role],
              ]}
            />
          )}
        </Modal>
      )}
    </section>
  )
}
