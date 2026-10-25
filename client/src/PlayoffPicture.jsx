import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { API_BASE } from './api'

const CONFERENCES = ['Eastern', 'Western']

function seedBadge(team) {
  if (!team) return ''
  if (team.wildcardSequence === 1) return 'WC1'
  if (team.wildcardSequence === 2) return 'WC2'
  return `${team.divisionAbbrev}${team.divisionSequence}`
}

// Build the first-round bracket for one conference using the live standings:
// the two division winners plus the two wild cards, seeded the NHL way.
function buildConferenceBracket(teams, conf) {
  const confTeams = teams.filter(t => t.conferenceName === conf)

  const divWinners = confTeams
    .filter(t => t.divisionSequence === 1)
    .sort((a, b) => a.conferenceSequence - b.conferenceSequence)
  const [topSeed, secondSeed] = divWinners

  const wc1 = confTeams.find(t => t.wildcardSequence === 1)
  const wc2 = confTeams.find(t => t.wildcardSequence === 2)

  const divSeed = (team, n) =>
    team && confTeams.find(t => t.divisionName === team.divisionName && t.divisionSequence === n)

  // The conference's No. 1 seed draws the lower wild card (WC2); the other
  // division winner draws WC1. The 2 vs 3 series stay inside each division.
  const topSide = [
    { high: topSeed, low: wc2 },
    { high: divSeed(topSeed, 2), low: divSeed(topSeed, 3) },
  ]
  const bottomSide = [
    { high: secondSeed, low: wc1 },
    { high: divSeed(secondSeed, 2), low: divSeed(secondSeed, 3) },
  ]

  return { topSide, bottomSide }
}

function TeamRow({ team, isHome }) {
  if (!team) return null
  return (
    <div className="flex items-center gap-2 py-1.5">
      <span className="w-9 text-[10px] font-bold text-gray-400 tabular-nums shrink-0">{seedBadge(team)}</span>
      <img src={team.teamLogo} alt="" className="w-6 h-6 object-contain shrink-0" />
      <span className="font-semibold text-sm truncate flex-1">{team.teamAbbrev.default}</span>
      {isHome && (
        <span className="text-[9px] uppercase tracking-wider text-gray-500 border border-gray-700 rounded px-1 py-0.5 shrink-0">
          Home
        </span>
      )}
      <span className="text-sm font-bold text-white tabular-nums w-7 text-right shrink-0">{team.points}</span>
    </div>
  )
}

function Series({ series }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl px-3 py-1.5 w-56">
      <TeamRow team={series.high} isHome />
      <div className="border-t border-gray-800" />
      <TeamRow team={series.low} />
    </div>
  )
}

function TbdSlot({ label }) {
  return (
    <div className="bg-gray-900/50 border border-dashed border-gray-700 rounded-xl px-3 py-4 w-56 flex items-center justify-center">
      <span className="text-xs text-gray-600 uppercase tracking-wider">{label}</span>
    </div>
  )
}

function Column({ title, children }) {
  return (
    <div className="flex flex-col justify-around gap-6 min-w-56">
      <p className="text-[10px] uppercase tracking-widest text-gray-500 text-center">{title}</p>
      {children}
    </div>
  )
}

function ConferenceBracket({ conf, teams }) {
  const { topSide, bottomSide } = buildConferenceBracket(teams, conf)

  return (
    <div className="mb-10">
      <h2 className="text-xl font-bold mb-5">{conf} Conference</h2>
      <div className="overflow-x-auto pb-2">
        <div className="flex gap-6 min-w-max">
          {/* First round: four series */}
          <div className="flex flex-col gap-6">
            <p className="text-[10px] uppercase tracking-widest text-gray-500 text-center">First Round</p>
            <div className="flex flex-col gap-3">
              {topSide.map((s, i) => <Series key={`t${i}`} series={s} />)}
            </div>
            <div className="flex flex-col gap-3">
              {bottomSide.map((s, i) => <Series key={`b${i}`} series={s} />)}
            </div>
          </div>

          {/* Second round */}
          <Column title="Second Round">
            <div className="flex-1 flex items-center"><TbdSlot label="TBD" /></div>
            <div className="flex-1 flex items-center"><TbdSlot label="TBD" /></div>
          </Column>

          {/* Conference final */}
          <Column title="Conference Final">
            <TbdSlot label={`${conf} Champ`} />
          </Column>
        </div>
      </div>
    </div>
  )
}

function PlayoffPicture() {
  const [teams, setTeams] = useState([])
  const [error, setError] = useState(false)

  useEffect(() => {
    fetch(`${API_BASE}/teams`)
      .then(res => res.json())
      .then(data => setTeams(data.standings || []))
      .catch(() => setError(true))
  }, [])

  const asOf = teams[0]?.date

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 sm:px-6 py-10">
      <div className="max-w-6xl mx-auto">

        <header className="mb-8">
          <h1 className="text-4xl font-bold">Playoff Picture</h1>
          <p className="text-gray-400 mt-2 text-sm uppercase tracking-widest">
            If the playoffs started today
            {asOf ? ` · ${new Date(asOf).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}` : ''}
          </p>
          <p className="text-gray-500 text-sm mt-3 max-w-2xl">
            Seeding reflects the current standings: the top three teams in each division qualify,
            plus two wild cards per conference. The No. 1 seed faces the lower wild card.
          </p>
        </header>

        {error && <p className="text-red-400 text-sm">Couldn't load the standings right now. Please try again later.</p>}
        {!error && teams.length === 0 && <p className="text-gray-500 text-sm">Loading bracket…</p>}

        {!error && teams.length > 0 && (
          <>
            {CONFERENCES.map(conf => (
              <ConferenceBracket key={conf} conf={conf} teams={teams} />
            ))}

            {/* Stanley Cup Final */}
            <div className="mt-4 bg-gradient-to-b from-gray-900 to-gray-900/40 border border-gray-800 rounded-2xl px-6 py-8 text-center">
              <p className="text-[11px] uppercase tracking-[0.3em] text-gray-500 mb-2">Stanley Cup Final</p>
              <div className="flex items-center justify-center gap-6">
                <TbdSlot label="East Champ" />
                <span className="text-gray-600 font-bold">vs</span>
                <TbdSlot label="West Champ" />
              </div>
            </div>

            <div className="mt-6 text-xs text-gray-500 flex flex-wrap gap-x-5 gap-y-1">
              <span><span className="font-bold text-gray-400">M/A/C/P#</span> = division rank</span>
              <span><span className="font-bold text-gray-400">WC1 / WC2</span> = wild cards</span>
              <span><span className="font-bold text-gray-400">Home</span> = higher seed</span>
            </div>

            <p className="mt-6 text-sm text-gray-400">
              Full standings on the <Link to="/" className="text-white underline hover:text-gray-300">home page</Link>.
            </p>
          </>
        )}
      </div>
    </div>
  )
}

export default PlayoffPicture
