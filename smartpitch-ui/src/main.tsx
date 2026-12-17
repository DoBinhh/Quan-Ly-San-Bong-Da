import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, LogOut, UserRound, RefreshCw, LogIn } from 'lucide-react'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import './style.css'
import { type User, dayLabel } from './domain'
import { api, errorText, Offline, token, useData } from './api'
import { Feedback, Fields, Modal, useAction } from './common'
import { Orders, OrderDetails } from './Orders'
import { SchedulePage } from './Schedule'
import { Pitches, Rates } from './Catalog'
const Admin = lazy(() => import('./Admin'))
const adminRoute = /^\/admin\/?$/.test(location.pathname)
function legacyAdmin() {
  if (!adminRoute && location.hash === '#admin') location.replace('/admin')
}
legacyAdmin()
window.addEventListener('hashchange', legacyAdmin)

function Auth({
  signup,
  close,
  done,
}: {
  signup: boolean
  close: () => void
  done: (user: User) => void
}) {
  const [register, set] = useState(signup)
  const a = useAction()
  return (
    <Modal
      title={register ? 'Tạo tài khoản' : 'Đăng nhập'}
      close={() => {
        if (!a.pending) close()
      }}
    >
      <form
        key={String(register)}
        onSubmit={(e) => {
          e.preventDefault()
          const f = Object.fromEntries(new FormData(e.currentTarget))
          a.run(async () => {
            const auth = await api<{ user: User; accessToken: string }>(
              '/auth/' + (register ? 'register' : 'login'),
              'POST',
              f,
            )
            sessionStorage.setItem('smartpitch.token', auth.accessToken)
            done(auth.user)
          })
        }}
      >
        {register ? (
          <>
            <label>
              Họ và tên
              <input required name="fullName" autoComplete="name" minLength={2} maxLength={100} />
            </label>
            <label>
              Số điện thoại
              <input name="phone" type="tel" required autoComplete="tel" placeholder="0901234567" />
            </label>
            <label>
              Email
              <input name="email" type="email" required autoComplete="email" />
            </label>
          </>
        ) : (
          <label>
            Email hoặc số điện thoại
            <input name="identifier" required autoComplete="username" />
          </label>
        )}
        <label>
          Mật khẩu
          <input
            name="password"
            type="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            required
            minLength={register ? 6 : 1}
            maxLength={register ? 50 : undefined}
          />
        </label>
        {a.error && <Feedback error={a.error} />}
        <button disabled={a.pending} className="primary">
          {register ? 'Đăng ký' : 'Đăng nhập'}
          <ArrowRight />
        </button>
        <button
          disabled={a.pending}
          type="button"
          className="link"
          onClick={() => {
            a.clear()
            set(!register)
          }}
        >
          {register ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}
        </button>
      </form>
    </Modal>
  )
}
const links = {
  schedule: 'Lịch sân',
  pitches: 'Danh sách sân',
  rates: 'Bảng giá',
  orders: 'Đơn của tôi',
}
type Page = keyof typeof links
function current(): Page {
  const hash = location.hash.slice(1)
  return Object.hasOwn(links, hash) ? (hash as Page) : 'schedule'
}
function App() {
  const [page, setPage] = useState(current)
  const [user, setUser] = useState<User | null>(null)
  const [modal, setModal] = useState('')
  const [code, open] = useState('')
  const [focus, setFocus] = useState<number>()
  const [version, bump] = useState(0)
  const [message, notify] = useState('')
  const connect = useData('server', async () => {
    try {
      await api('/pitches')
      return 'online'
    } catch (e) {
      if (e instanceof Offline && import.meta.env.DEV && !token()) return 'preview'
      throw e
    }
  })
  const preview = connect.data === 'preview'
  function logout(expired = false) {
    sessionStorage.removeItem('smartpitch.token')
    setUser(null)
    setModal('')
    open('')
    location.hash = 'schedule'
    notify(expired ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : '')
  }
  useEffect(() => {
    function navigate() {
      setPage(current())
      setModal('')
      open('')
      window.scrollTo(0, 0)
    }
    function expire() {
      logout(true)
    }
    window.addEventListener('hashchange', navigate)
    window.addEventListener('session-expired', expire)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('session-expired', expire)
    }
  }, [])
  useEffect(() => {
    if (!token() || user || connect.data !== 'online') return
    let active = true
    const currentToken = token()
    api<User>('/auth/me').then(
      (u) => {
        if (active && currentToken === token()) setUser(u)
      },
      (e) => {
        if (active && token()) notify(errorText(e))
      },
    )
    return () => {
      active = false
    }
  }, [connect.data, user])
  const login = () => setModal('login')
  const admin = user?.role === 'ADMIN'
  return (
    <>
      <header>
        <div className="shell top">
          <a href="#schedule" className="brand">
            <img src="/mark.svg" alt="" />
            Smart<span>Pitch</span>
          </a>
          <nav>
            {(Object.keys(links) as Page[]).map((k) => (
              <a
                key={k}
                href={'#' + k}
                aria-current={page === k ? 'page' : undefined}
                onClick={() => {
                  if (k === 'schedule') setFocus(undefined)
                }}
              >
                {links[k]}
              </a>
            ))}
            {admin && <a href="/admin">Quản trị</a>}
          </nav>
          <div className="line account">
            {user ? (
              <button className="secondary" onClick={() => setModal('me')}>
                <UserRound />
                {user.fullName}
              </button>
            ) : (
              <>
                <button className="link register" onClick={() => setModal('register')}>
                  Đăng ký
                </button>
                <button className="primary" onClick={login}>
                  <LogIn />
                  Đăng nhập
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="shell">
        {message && (
          <div className="notice">
            {message}
            <button className="link" onClick={() => notify('')}>
              Đóng
            </button>
          </div>
        )}
        {preview && (
          <div className="preview">
            Đang xem dữ liệu mẫu · Chưa kết nối máy chủ
            <button onClick={connect.refresh}>
              <RefreshCw />
              Kết nối lại
            </button>
          </div>
        )}
        {!connect.data ? (
          <Feedback error={connect.error} retry={connect.refresh} />
        ) : page === 'schedule' ? (
          <SchedulePage
            preview={preview}
            user={user}
            login={login}
            open={open}
            initial={focus}
            version={version}
          />
        ) : page === 'pitches' ? (
          <Pitches
            admin={false}
            preview={preview}
            book={(id) => {
              setFocus(id)
              location.hash = 'schedule'
            }}
          />
        ) : page === 'rates' ? (
          <Rates admin={false} preview={preview} />
        ) : !user ? (
          <section className="card center">
            <h2>Đăng nhập để tiếp tục</h2>
            <button className="primary" onClick={login}>
              Đăng nhập
            </button>
          </section>
        ) : (
          <Orders open={open} version={version} />
        )}
      </main>
      {(modal === 'register' || modal === 'login') && (
        <Auth
          signup={modal === 'register'}
          close={() => setModal('')}
          done={(u) => {
            if (u.role === 'ADMIN') {
              location.assign('/admin')
              return
            }
            setUser(u)
            notify('')
            setModal('')
            if (preview) connect.refresh()
          }}
        />
      )}
      {modal === 'me' && user && (
        <Modal title="Tài khoản của tôi" close={() => setModal('')}>
          <Fields
            rows={[
              ['Họ tên', user.fullName],
              ['Email', user.email],
              ['Điện thoại', user.phone],
              ['Ngày đăng ký', dayLabel(user.createdAt.slice(0, 10))],
              ['Vai trò', admin ? 'Quản trị viên' : 'Khách hàng'],
            ]}
          />
          <button className="secondary" onClick={() => logout()}>
            <LogOut />
            Đăng xuất
          </button>
        </Modal>
      )}
      {code && user && (
        <OrderDetails
          key={code}
          code={code}
          admin={false}
          close={() => {
            open('')
            bump((v) => v + 1)
          }}
          changed={() => bump((v) => v + 1)}
        />
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  adminRoute ? (
    <Suspense fallback={<Feedback />}>
      <Admin />
    </Suspense>
  ) : (
    <App />
  ),
)
