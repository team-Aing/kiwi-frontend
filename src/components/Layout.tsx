import { Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { endSession, useSession } from '../auth/session'

/** 로그인한 관리자에게만 보이는 공통 틀. 로그인하지 않았으면 안쪽 화면을 그리지 않는다. */
export function Layout() {
  const session = useSession()
  const location = useLocation()

  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  return (
    <div className="layout">
      <header className="sidebar">
        <div className="brand">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          Kiwi 관리자
        </div>
        <nav aria-label="주 메뉴">
          <NavLink to="/keys">가상 키</NavLink>
        </nav>
        <button type="button" className="button quiet" onClick={endSession}>
          로그아웃
        </button>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
