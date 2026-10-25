import { useState, useEffect, Fragment } from 'react'
import { Link } from 'react-router-dom'
import { API_BASE } from './api'

const CONFERENCES = [
  { key: 'Eastern', label: 'Eastern Conference' },
  { key: 'Western', label: 'Western Conference' },
]

// Division order within each conference, matching the NHL's bracket layout.
const DIVISIONS_BY_CONF = {
  Eastern: ['Atlantic', 'Metropolitan'],
  Western: ['Central', 'Pacific'],
}

function diffClass(diff) {
  if (diff > 0) return 'text-emerald-400'
  if (diff < 0) return 'text-red-400'
  return 'text-gray-400'
}

function streakClass(code) {
  if (code === 'W') return 'text-emerald-400'
  if (code === 'L') return 'text-red-400'
  return 'text-gray-400'
}

function TeamCell({ team, rank }) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      {rank != null && <span className="w-5 text-right text-gray-500 tabular-nums shrink-0">{rank}</span>}
      <img src={team.teamLogo} alt="" className="w-7 h-7 object-contain shrink-0" />
      <span className="truncate">
        <span className="hidden sm:inline">{team.teamName.default}</span>
        <span className="sm:hidden font-semibold">{team.teamAbbrev.default}</span>
      </span>
    </div>
  )
}

function StandingsTable({ teams, showRank = true, cutAfter = null }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-500 text-xs uppercase tracking-wider text-right">
            <th className="text-left font-medium py-2 pl-1">Team</th>
            <th className="font-medium px-2">GP</th>
            <th className="font-medium px-2">W</th>
            <th className="font-medium px-2">L</th>
            <th className="font-medium px-2">OT</th>
            <th className="font-medium px-2 text-white">PTS</th>
            <th className="font-medium px-2 hidden sm:table-cell">P%</th>
            <th className="font-medium px-2 hidden md:table-cell">GF</th>
            <th className="font-medium px-2 hidden md:table-cell">GA</th>
            <th className="font-medium px-2 hidden sm:table-cell">DIFF</th>
            <th className="font-medium px-2 hidden lg:table-cell">L10</th>
            <th className="font-medium px-2 hidden lg:table-cell">STRK</th>
          </tr>
        </thead>
        <tbody>
          {teams.map((team, i) => (
            <Fragment key={team.teamAbbrev.default}>
            <tr className="border-t border-gray-800 text-right hover:bg-gray-800/40 transition">
              <td className="text-left py-2.5 pl-1">
                <TeamCell team={team} rank={showRank ? i + 1 : null} />
              </td>
              <td className="px-2 text-gray-400 tabular-nums">{team.gamesPlayed}</td>
              <td className="px-2 tabular-nums">{team.wins}</td>
              <td className="px-2 tabular-nums">{team.losses}</td>
              <td className="px-2 tabular-nums">{team.otLosses}</td>
              <td className="px-2 font-bold text-white tabular-nums">{team.points}</td>
              <td className="px-2 text-gray-400 tabular-nums hidden sm:table-cell">{team.pointPctg.toFixed(3).replace(/^0/, '')}</td>
              <td className="px-2 text-gray-400 tabular-nums hidden md:table-cell">{team.goalFor}</td>
              <td className="px-2 text-gray-400 tabular-nums hidden md:table-cell">{team.goalAgainst}</td>
              <td className={`px-2 tabular-nums hidden sm:table-cell ${diffClass(team.goalDifferential)}`}>
                {team.goalDifferential > 0 ? '+' : ''}{team.goalDifferential}
              </td>
              <td className="px-2 text-gray-400 tabular-nums hidden lg:table-cell">
                {team.l10Wins}-{team.l10Losses}-{team.l10OtLosses}
              </td>
              <td className={`px-2 tabular-nums hidden lg:table-cell ${streakClass(team.streakCode)}`}>
                {team.streakCode}{team.streakCount}
              </td>
            </tr>
            {cutAfter === i && (
              <tr aria-hidden="true">
                <td colSpan={12} className="border-t-2 border-dashed border-red-500/70 p-0" />
              </tr>
            )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl px-4 sm:px-6 py-5 mb-6">
      {title && <h2 className="text-lg font-semibold mb-3">{title}</h2>}
      {children}
    </div>
  )
}

// NHL wildcard layout for a single conference: top 3 of each division, then the
// wildcard race (everyone with wildcardSequence >= 1) with a playoff cut line
// after the second wildcard.
function WildcardConference({ confKey, label, teams }) {
  const confTeams = teams.filter(t => t.conferenceName === confKey)
  const divisions = DIVISIONS_BY_CONF[confKey]

  const wildcardRace = confTeams
    .filter(t => t.wildcardSequence >= 1)
    .sort((a, b) => a.wildcardSequence - b.wildcardSequence)

  return (
    <div className="mb-8">
      <h2 className="text-xl font-bold mb-4">{label}</h2>
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {divisions.map(div => {
          const top3 = confTeams
            .filter(t => t.divisionName === div && t.wildcardSequence === 0)
            .sort((a, b) => a.divisionSequence - b.divisionSequence)
          return (
            <Section key={div} title={`${div} — Top 3`}>
              <StandingsTable teams={top3} />
            </Section>
          )
        })}
      </div>
      <Section title="Wild Card">
        <StandingsTable teams={wildcardRace} cutAfter={wildcardRace.length > 2 ? 1 : null} />
        {wildcardRace.length > 2 && (
          <p className="text-xs text-gray-500 mt-3">
            Dashed line marks the playoff cut — the top two wild cards qualify.
          </p>
        )}
      </Section>
    </div>
  )
}

function Landing() {
  const [teams, setTeams] = useState([])
  const [view, setView] = useState('league')
  const [error, setError] = useState(false)

  useEffect(() => {
    fetch(`${API_BASE}/teams`)
      .then(res => res.json())
      .then(data => setTeams(data.standings || []))
      .catch(() => setError(true))
  }, [])

  const asOf = teams[0]?.date
  const filters = [
    { key: 'league', label: 'League' },
    { key: 'conference', label: 'Conference' },
    { key: 'division', label: 'Division' },
    { key: 'wildcard', label: 'Wild Card' },
  ]

  const filterBtn = ({ key, label }) => (
    <button
      key={key}
      onClick={() => setView(key)}
      className={`px-4 py-1.5 rounded-full text-sm font-medium transition border ${
        view === key
          ? 'bg-white text-gray-950 border-white'
          : 'bg-transparent text-gray-400 border-gray-700 hover:border-gray-400'
      }`}
    >
      {label}
    </button>
  )

  function renderStandings() {
    if (view === 'league') {
      const sorted = [...teams].sort((a, b) => a.leagueSequence - b.leagueSequence)
      return (
        <Section>
          <StandingsTable teams={sorted} />
        </Section>
      )
    }

    if (view === 'conference') {
      return CONFERENCES.map(conf => {
        const list = teams
          .filter(t => t.conferenceName === conf.key)
          .sort((a, b) => a.conferenceSequence - b.conferenceSequence)
        return (
          <Section key={conf.key} title={conf.label}>
            <StandingsTable teams={list} />
          </Section>
        )
      })
    }

    if (view === 'division') {
      return CONFERENCES.flatMap(conf =>
        DIVISIONS_BY_CONF[conf.key].map(div => {
          const list = teams
            .filter(t => t.divisionName === div)
            .sort((a, b) => a.divisionSequence - b.divisionSequence)
          return (
            <Section key={div} title={`${div} Division`}>
              <StandingsTable teams={list} />
            </Section>
          )
        })
      )
    }

    // wildcard
    return CONFERENCES.map(conf => (
      <WildcardConference key={conf.key} confKey={conf.key} label={conf.label} teams={teams} />
    ))
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 sm:px-6 py-10">
      <div className="max-w-5xl mx-auto">

        <header className="mb-8">
          <h1 className="text-4xl font-bold">NHL Standings</h1>
          <p className="text-gray-400 mt-2 text-sm uppercase tracking-widest">
            2026-27 Season{asOf ? ` · As of ${new Date(asOf).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}` : ''}
          </p>
        </header>

        {/* Quick links to the two headline pages */}
        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          <Link to="/playoffpicture" className="bg-gray-900 border border-gray-800 rounded-2xl px-6 py-5 hover:border-gray-600 transition flex items-center justify-between">
            <div>
              <p className="text-lg font-semibold">Playoff Picture</p>
              <p className="text-gray-400 text-sm mt-1">The bracket if the season ended today</p>
            </div>
            <span className="text-gray-500 text-2xl">→</span>
          </Link>
          <Link to="/predictions" className="bg-gray-900 border border-gray-800 rounded-2xl px-6 py-5 hover:border-gray-600 transition flex items-center justify-between">
            <div>
              <p className="text-lg font-semibold">Predictions</p>
              <p className="text-gray-400 text-sm mt-1">Stat leaders, full-season pace &amp; trophies</p>
            </div>
            <span className="text-gray-500 text-2xl">→</span>
          </Link>
        </div>

        <div className="flex gap-3 mb-8 flex-wrap">
          {filters.map(filterBtn)}
        </div>

        {error && (
          <p className="text-red-400 text-sm">Couldn't load standings right now. Please try again later.</p>
        )}
        {!error && teams.length === 0 && (
          <p className="text-gray-500 text-sm">Loading standings…</p>
        )}
        {!error && teams.length > 0 && renderStandings()}

      </div>
    </div>
  )
}

export default Landing
