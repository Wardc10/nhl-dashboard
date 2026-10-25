import { useState, useEffect, useMemo } from 'react'
import { API_BASE, GAMES_IN_SEASON } from './api'

// Project a counting stat across the full 84-game season, assuming the player
// holds their current per-game rate.
function pace(stat, gamesPlayed) {
  if (!gamesPlayed) return 0
  return Math.round((stat / gamesPlayed) * GAMES_IN_SEASON)
}

function fmtPct(v) {
  return v != null ? v.toFixed(3).replace(/^0/, '') : '—'
}

// A skater's current team abbreviation (the field can list several if traded).
function teamOf(player) {
  return (player.teamAbbrevs || '').split(',').pop()
}

function headshot(player) {
  return `https://assets.nhle.com/mugs/nhl/${player.seasonId}/${teamOf(player)}/${player.playerId}.png`
}

function Avatar({ src, fallbackSrc, size = 'w-9 h-9' }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={`${size} rounded-full bg-gray-800 overflow-hidden shrink-0 flex items-center justify-center`}>
      <img
        src={failed ? fallbackSrc : src}
        onError={() => !failed && setFailed(true)}
        className="w-full h-full object-contain"
        alt=""
      />
    </div>
  )
}

// A single leaderboard: current leaders in a stat, each row also showing the
// full-season projection.
function LeaderList({ title, rows }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl px-4 sm:px-5 py-5">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-300 mb-4">{title}</h3>
      <div className="grid grid-cols-[auto_1fr_auto_auto] gap-x-3 gap-y-2.5 items-center text-sm">
        <div className="col-span-2" />
        <div className="text-[10px] uppercase tracking-wider text-gray-500 text-right">Now</div>
        <div className="text-[10px] uppercase tracking-wider text-gray-500 text-right w-14">Pace</div>
        {rows.map((r, i) => (
          <div key={r.key} className="contents">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-4 text-right text-gray-600 tabular-nums">{i + 1}</span>
              <Avatar src={r.avatar} fallbackSrc={r.fallback} />
            </div>
            <div className="min-w-0">
              <p className="font-medium truncate">{r.name}</p>
              <p className="text-xs text-gray-500">{r.team} · {r.gp} GP</p>
            </div>
            <div className="text-right tabular-nums font-semibold">{r.current}</div>
            <div className="text-right tabular-nums text-emerald-400 font-bold w-14">{r.projected}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function TrophyCard({ emoji, name, criteria, winner }) {
  return (
    <div className="bg-gradient-to-b from-gray-900 to-gray-900/40 border border-gray-800 rounded-2xl p-5 flex flex-col">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-2xl">{emoji}</span>
        <span className="text-sm font-bold">{name}</span>
      </div>
      <p className="text-xs text-gray-500 mb-4">{criteria}</p>
      {winner ? (
        <div className="mt-auto flex items-center gap-3">
          <Avatar src={winner.avatar} fallbackSrc={winner.fallback} size="w-12 h-12" />
          <div className="min-w-0">
            <p className="font-semibold leading-tight">{winner.name}</p>
            <p className="text-xs text-gray-500 leading-tight mt-0.5">{winner.team}</p>
          </div>
          <div className="ml-auto text-right shrink-0">
            <p className="text-2xl font-bold text-emerald-400 tabular-nums leading-none">{winner.value}</p>
            <p className="text-[10px] uppercase tracking-wider text-gray-500 mt-1">{winner.unit}</p>
          </div>
        </div>
      ) : (
        <p className="mt-auto text-gray-600 text-sm">Not enough data yet.</p>
      )}
    </div>
  )
}

function Predictions() {
  const [skaters, setSkaters] = useState([])
  const [goalies, setGoalies] = useState([])
  const [teams, setTeams] = useState([])
  const [error, setError] = useState(false)

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/skater-stats`).then(r => r.json()),
      fetch(`${API_BASE}/goalie-stats`).then(r => r.json()),
      fetch(`${API_BASE}/teams`).then(r => r.json()),
    ])
      .then(([sk, go, tm]) => {
        setSkaters(sk.data || [])
        setGoalies(go.data || [])
        setTeams(tm.standings || [])
      })
      .catch(() => setError(true))
  }, [])

  // Map team abbreviation -> logo/name so leaderboards and the Jennings card can
  // show club branding and fall back to a logo when a headshot is missing.
  const teamMap = useMemo(() => {
    const m = {}
    for (const t of teams) m[t.teamAbbrev.default] = t
    return m
  }, [teams])

  // Dark-background logo variant — used inside the dark avatar circles.
  const logoFor = ab => teamMap[ab]?.teamLogoDark

  // Minimum games to qualify for pace-based awards, so a two-game hot streak
  // doesn't win the Rocket Richard. Scales up as the season progresses.
  const minSkaterGP = useMemo(() => {
    const max = Math.max(0, ...skaters.map(s => s.gamesPlayed))
    return Math.max(3, Math.round(max * 0.4))
  }, [skaters])

  const minGoalieGP = useMemo(() => {
    const max = Math.max(0, ...goalies.map(g => g.gamesPlayed))
    return Math.max(3, Math.round(max * 0.4))
  }, [goalies])

  const skaterRow = s => ({
    key: s.playerId,
    name: s.skaterFullName,
    team: teamOf(s),
    gp: s.gamesPlayed,
    avatar: headshot(s),
    fallback: logoFor(teamOf(s)),
  })

  const topBy = (list, field, n = 10) =>
    [...list].sort((a, b) => b[field] - a[field]).slice(0, n)

  const pointsLeaders = topBy(skaters, 'points').map(s => ({
    ...skaterRow(s), current: s.points, projected: pace(s.points, s.gamesPlayed),
  }))
  const goalLeaders = topBy(skaters, 'goals').map(s => ({
    ...skaterRow(s), current: s.goals, projected: pace(s.goals, s.gamesPlayed),
  }))
  const assistLeaders = topBy(skaters, 'assists').map(s => ({
    ...skaterRow(s), current: s.assists, projected: pace(s.assists, s.gamesPlayed),
  }))

  const goalieRow = g => ({
    key: g.playerId,
    name: g.goalieFullName,
    team: teamOf(g),
    gp: g.gamesPlayed,
    avatar: headshot({ ...g, playerId: g.playerId }),
    fallback: logoFor(teamOf(g)),
  })

  const winLeaders = topBy(goalies, 'wins', 8).map(g => ({
    ...goalieRow(g), current: g.wins, projected: pace(g.wins, g.gamesPlayed),
  }))
  const shutoutLeaders = topBy(goalies.filter(g => g.shutouts > 0), 'shutouts', 8).map(g => ({
    ...goalieRow(g), current: g.shutouts, projected: pace(g.shutouts, g.gamesPlayed),
  }))
  const qualifiedGoalies = goalies.filter(g => g.gamesPlayed >= minGoalieGP)
  const savePctLeaders = [...qualifiedGoalies].sort((a, b) => b.savePct - a.savePct).slice(0, 8).map(g => ({
    ...goalieRow(g), current: fmtPct(g.savePct), projected: g.goalsAgainstAverage.toFixed(2),
  }))

  // ---- Trophy predictions (based on the full-season projections) ----
  const qualifiedSkaters = skaters.filter(s => s.gamesPlayed >= minSkaterGP)

  const bestProjected = (list, field) =>
    list.length
      ? [...list].sort((a, b) => pace(b[field], b.gamesPlayed) - pace(a[field], a.gamesPlayed))[0]
      : null

  const richard = bestProjected(qualifiedSkaters, 'goals')
  const artRoss = bestProjected(qualifiedSkaters, 'points')

  // President's Trophy: the team projected to finish with the most points.
  const presidents = teams.length
    ? [...teams].sort((a, b) => pace(b.points, b.gamesPlayed) - pace(a.points, a.gamesPlayed))[0]
    : null

  // William M. Jennings Trophy: awarded to every goaltender who plays 25+ games
  // for the team that finishes with the lowest goals-against average. We find
  // the team on pace for the lowest GAA, then the goalies projected to clear 25
  // games across the full season.
  const teamGAA = t => (t.gamesPlayed ? t.goalAgainst / t.gamesPlayed : Infinity)
  const jenningsTeam = teams.length
    ? [...teams].sort((a, b) => teamGAA(a) - teamGAA(b))[0]
    : null

  let jenningsGoalies = []
  if (jenningsTeam) {
    const onTeam = goalies.filter(g => teamOf(g) === jenningsTeam.teamAbbrev.default)
    const projGames = g => Math.round((g.gamesPlayed / jenningsTeam.gamesPlayed) * GAMES_IN_SEASON)
    jenningsGoalies = onTeam
      .filter(g => projGames(g) > 25)
      .sort((a, b) => b.gamesPlayed - a.gamesPlayed)
    // Very early in the year no one may project past 25 games yet — show the
    // team's busiest goalie so the award still has a face.
    if (jenningsGoalies.length === 0 && onTeam.length) {
      jenningsGoalies = [[...onTeam].sort((a, b) => b.gamesPlayed - a.gamesPlayed)[0]]
    }
  }
  const jenningsNames = jenningsGoalies.map(g => g.lastName).join(' & ')

  const trophies = [
    {
      emoji: '🚨', name: 'Rocket Richard', criteria: 'Most goals',
      winner: richard && {
        name: richard.skaterFullName, team: teamOf(richard),
        value: pace(richard.goals, richard.gamesPlayed), unit: 'proj. goals',
        avatar: headshot(richard), fallback: logoFor(teamOf(richard)),
      },
    },
    {
      emoji: '🏆', name: 'Art Ross', criteria: 'Most points',
      winner: artRoss && {
        name: artRoss.skaterFullName, team: teamOf(artRoss),
        value: pace(artRoss.points, artRoss.gamesPlayed), unit: 'proj. points',
        avatar: headshot(artRoss), fallback: logoFor(teamOf(artRoss)),
      },
    },
    {
      emoji: '👑', name: "President's Trophy", criteria: 'Most regular-season points (team)',
      winner: presidents && {
        name: presidents.teamName.default,
        team: `${presidents.wins}-${presidents.losses}-${presidents.otLosses}`,
        value: pace(presidents.points, presidents.gamesPlayed), unit: 'proj. points',
        avatar: presidents.teamLogoDark, fallback: presidents.teamLogoDark,
      },
    },
    {
      emoji: '🥅', name: 'Jennings', criteria: 'Lowest team GAA · goalies with 25+ GP',
      winner: jenningsTeam && {
        name: jenningsTeam.teamName.default,
        team: jenningsNames || jenningsTeam.teamAbbrev.default,
        value: teamGAA(jenningsTeam).toFixed(2), unit: 'proj. GAA',
        avatar: jenningsTeam.teamLogoDark, fallback: jenningsTeam.teamLogoDark,
      },
    },
  ]

  const loading = !error && skaters.length === 0 && goalies.length === 0

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 sm:px-6 py-10">
      <div className="max-w-6xl mx-auto">

        <header className="mb-8">
          <h1 className="text-4xl font-bold">Predictions</h1>
          <p className="text-gray-400 mt-2 text-sm uppercase tracking-widest">2026-27 Season · On pace for 84 games</p>
          <p className="text-gray-500 text-sm mt-3 max-w-2xl">
            Full-season projections assume each player keeps their current per-game rate across all {GAMES_IN_SEASON} games.
            The <span className="text-emerald-400 font-semibold">green</span> figure is the projected pace.
          </p>
        </header>

        {error && <p className="text-red-400 text-sm">Couldn't load stats right now. Please try again later.</p>}
        {loading && <p className="text-gray-500 text-sm">Loading league stats…</p>}

        {!error && !loading && (
          <>
            {/* Trophy predictions */}
            <section className="mb-10">
              <h2 className="text-xl font-bold mb-4">Trophy Predictions</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {trophies.map(t => <TrophyCard key={t.name} {...t} />)}
              </div>
            </section>

            {/* Skater pace leaders */}
            <section className="mb-10">
              <h2 className="text-xl font-bold mb-4">Skater Leaders &amp; Pace</h2>
              <div className="grid lg:grid-cols-3 gap-4">
                <LeaderList title="Points" rows={pointsLeaders} />
                <LeaderList title="Goals" rows={goalLeaders} />
                <LeaderList title="Assists" rows={assistLeaders} />
              </div>
            </section>

            {/* Goalie leaders */}
            <section>
              <h2 className="text-xl font-bold mb-4">Goalie Leaders &amp; Pace</h2>
              <div className="grid lg:grid-cols-3 gap-4">
                <LeaderList title="Wins" rows={winLeaders} />
                <LeaderList title="Save % · GAA" rows={savePctLeaders} />
                <LeaderList title="Shutouts" rows={shutoutLeaders} />
              </div>
              <p className="text-xs text-gray-600 mt-3">
                Save % column shows current save % (now) and goals-against average (pace); both are season rates, not totals.
              </p>
            </section>
          </>
        )}
      </div>
    </div>
  )
}

export default Predictions
