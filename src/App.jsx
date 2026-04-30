import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ThemeBackground from './components/ThemeBackground.jsx'
import Welcome from './components/Welcome.jsx'
import Home from './pages/Home.jsx'
import Videos from './pages/Videos.jsx'
import Stories from './pages/Stories.jsx'
import AIChat from './pages/AIChat.jsx'
import Rooms from './pages/Rooms.jsx'
import RoomView from './pages/RoomView.jsx'
import Profile from './pages/Profile.jsx'
import Settings from './pages/Settings.jsx'
import Search from './pages/Search.jsx'
import Notifications from './pages/Notifications.jsx'
import Admin from './pages/Admin.jsx'
import SignIn from './pages/SignIn.jsx'
import { useApp } from './state/AppState.jsx'

export default function App() {
  const { state } = useApp()
  return (
    <>
      <ThemeBackground theme={state.ui.theme} />
      {!state.ui.welcomeShown && <Welcome />}
      <Routes>
        <Route path="/signin" element={<SignIn />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/videos" element={<Videos />} />
          <Route path="/stories" element={<Stories />} />
          <Route path="/ai" element={<AIChat />} />
          <Route path="/ai/:convoId" element={<AIChat />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/rooms/:roomId" element={<RoomView />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/:username" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/search" element={<Search />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  )
}
