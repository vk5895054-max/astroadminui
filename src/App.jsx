import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/layout/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Users from './pages/Users'
import Astrologers from './pages/Astrologers'
import UserDetail from './pages/UserDetail'
import Profiles from './pages/Profiles'
import Matches from './pages/Matches'
import MatchDetail from './pages/MatchDetail'
import Consultations from './pages/Consultations'
import Messages from './pages/Messages'
import Questionnaires from './pages/Questionnaires'
import Horoscopes from './pages/Horoscopes'
import AstroConversations from './pages/AstroConversations'
import DeviceTokens from './pages/DeviceTokens'
import Payments from './pages/Payments'

const App = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/users" element={<Users />} />
        <Route path="/astrologers" element={<Astrologers />} />
        <Route path="/users/:userId" element={<UserDetail />} />
        <Route path="/profiles" element={<Profiles />} />
        <Route path="/matches" element={<Matches />} />
        <Route path="/matches/:matchId" element={<MatchDetail />} />
        <Route path="/consultations" element={<Consultations />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/questionnaires" element={<Questionnaires />} />
        <Route path="/horoscopes" element={<Horoscopes />} />
        <Route path="/astro-conversations" element={<AstroConversations />} />
        <Route path="/device-tokens" element={<DeviceTokens />} />
        <Route path="/payments" element={<Payments />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App