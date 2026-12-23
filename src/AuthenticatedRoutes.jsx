import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'

export default function AuthenticatedRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/health" replace />} />
      <Route path="/*" element={<AppShell />} />
    </Routes>
  )
}
