import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Landing } from '@/pages/Landing'
import { Room } from '@/pages/Room'
import { Watch } from '@/pages/Watch'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/room/:roomId" element={<Room />} />
        <Route path="/watch" element={<Watch />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
