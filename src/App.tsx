import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CreateRoomPage } from './pages/CreateRoomPage'
import { HomePage } from './pages/HomePage'
import { RoomPage } from './pages/RoomPage'
import { RoomSessionProvider } from './room/RoomSession'

export default function App() {
  return (
    <HashRouter>
      <RoomSessionProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/tictactoe" element={<CreateRoomPage />} />
          <Route path="/tictactoe/:roomId" element={<RoomPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </RoomSessionProvider>
    </HashRouter>
  )
}
