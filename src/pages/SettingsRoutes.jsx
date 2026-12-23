import { Navigate, Routes, Route } from 'react-router-dom'
import SettingsPage from './SettingsPage'

export default function SettingsRoutes() {
  return (
    <Routes>
      <Route path="/settings" element={<SettingsPage />} />
      {/* Session 97's "Garmin (beta)" page moved to the Health section. */}
      <Route path="/settings/health" element={<Navigate to="/health/sync" replace />} />
      {/* Categories and Recurring went with the money section (session 100). */}
      <Route path="/settings/*" element={<Navigate to="/settings" replace />} />
    </Routes>
  )
}
