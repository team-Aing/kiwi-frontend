import { Navigate, Route, Routes } from 'react-router'
import { isMock } from './api/client'
import { Layout } from './components/Layout'
import { KeysPage } from './pages/KeysPage'
import { LoginPage } from './pages/LoginPage'

export default function App() {
  return (
    <>
      {isMock && (
        <p className="mock-banner">
          가짜 데이터로 보는 화면입니다. 바꾼 내용은 새로고침하면 사라집니다.
        </p>
      )}
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<Layout />}>
          <Route path="/keys" element={<KeysPage />} />
          <Route path="*" element={<Navigate to="/keys" replace />} />
        </Route>
      </Routes>
    </>
  )
}
