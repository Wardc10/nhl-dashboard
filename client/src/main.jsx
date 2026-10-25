import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Navbar from './Navbar.jsx'
import Landing from './Landing.jsx'
import Schedule from './Schedule.jsx'
import GameDetails from './GameDetails.jsx'
import Predictions from './Predictions.jsx'
import PlayoffPicture from './PlayoffPicture.jsx'
import {BrowserRouter as Router, Routes, Route} from 'react-router-dom'


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Router>
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/schedule" element={<Schedule />} />
        <Route path="/game/:gameId" element={<GameDetails />} />
        <Route path="/predictions" element={<Predictions />} />
        <Route path="/playoffpicture" element={<PlayoffPicture />} />
      </Routes>
    </Router>
  </StrictMode>,
)
