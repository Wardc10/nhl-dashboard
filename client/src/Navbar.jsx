import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { API_BASE } from './api'

function TeamGrid({ teams, onPick }) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
      {teams.map(team => (
        <Link
          key={team.teamAbbrev.default}
          to={`/schedule?team=${team.teamAbbrev.default}`}
          onClick={onPick}
          className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-gray-800 transition"
        >
          {/* Light tile so dark-colored logos (e.g. Tampa Bay) stay legible */}
          <div className="w-14 h-14 rounded-xl bg-gray-100 flex items-center justify-center p-2">
            <img src={team.teamLogo} alt={team.teamAbbrev.default} className="max-w-full max-h-full object-contain" />
          </div>
          <span className="text-[11px] text-gray-300 text-center leading-tight">{team.placeName.default}</span>
        </Link>
      ))}
    </div>
  )
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [teams, setTeams] = useState([])

  useEffect(() => {
    fetch(`${API_BASE}/teams`)
      .then(res => res.json())
      .then(data => setTeams(
        (data.standings || []).sort((a, b) =>
          a.placeName.default.localeCompare(b.placeName.default)
        )
      ))
      .catch(() => {})
  }, [])

  const otherLinks = [
    { to: '/predictions', label: 'Predictions' },
    { to: '/playoffpicture', label: 'Playoff Picture' },
  ]

  const linkClass = 'text-gray-300 hover:text-white text-sm'

  return (
    <nav className="bg-gray-900 border-b border-gray-800 px-4 py-2 relative z-40">
      <div className="flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-white font-semibold text-lg">
          <img src="/logo.png" alt="PadTheStats" className="h-8 w-8" />
          <span>PadTheStats</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-6">
          <Link to="/" className={linkClass}>Home</Link>

          {/* Schedule dropdown */}
          <div className="relative">
            <button
              onClick={() => setScheduleOpen(o => !o)}
              className={`${linkClass} flex items-center gap-1`}
              aria-expanded={scheduleOpen}
            >
              Schedule
              <span className="text-xs">{scheduleOpen ? '▲' : '▼'}</span>
            </button>

            {scheduleOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setScheduleOpen(false)} />
                <div className="absolute right-0 mt-3 w-[min(92vw,34rem)] max-h-[75vh] overflow-y-auto bg-gray-900 border border-gray-800 rounded-xl p-4 shadow-2xl z-50">
                  <p className="text-[10px] uppercase tracking-widest text-gray-500 mb-3 px-1">Pick a team</p>
                  <TeamGrid teams={teams} onPick={() => setScheduleOpen(false)} />
                </div>
              </>
            )}
          </div>

          {otherLinks.map(link => (
            <Link key={link.to} to={link.to} className={linkClass}>{link.label}</Link>
          ))}
        </div>

        {/* Mobile toggle */}
        <button
          className="md:hidden text-gray-300 hover:text-white"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {menuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden mt-3 flex flex-col gap-3 pb-3">
          <Link to="/" className="text-gray-300 hover:text-white text-sm px-2" onClick={() => setMenuOpen(false)}>Home</Link>
          {otherLinks.map(link => (
            <Link key={link.to} to={link.to} className="text-gray-300 hover:text-white text-sm px-2" onClick={() => setMenuOpen(false)}>
              {link.label}
            </Link>
          ))}
          <div className="px-2">
            <p className="text-[10px] uppercase tracking-widest text-gray-500 mb-2">Schedule — pick a team</p>
            <TeamGrid teams={teams} onPick={() => setMenuOpen(false)} />
          </div>
        </div>
      )}
    </nav>
  )
}

export default Navbar
