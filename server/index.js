require('dotenv').config()
const express = require('express')
const cors = require('cors')
const rateLimit = require('express-rate-limit')
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args))

const app = express()
const PORT = process.env.PORT || 3001

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later.' }
})

app.use(cors({
  origin: [
    'https://padthestats.com',
    'https://www.padthestats.com',
    'https://nhl-dashboard-nine.vercel.app',
    'http://localhost:5173',
  ],
}))
app.use(express.json())
app.use(limiter)

app.get('/schedule/:team', async (req, res) => {
  const { team } = req.params
  try {
    const response = await fetch(`https://api-web.nhle.com/v1/club-schedule-season/${team}/now`)
    const data = await response.json()

    const now = new Date()
    const upcomingGames = data.games.filter(game => new Date(game.startTimeUTC) > now)

    res.json({ games: upcomingGames })
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch schedule' })
  }
})

app.get('/game/:gameId', async (req, res) => {
  const { gameId } = req.params
  try {
    const response = await fetch(`https://api-web.nhle.com/v1/gamecenter/${gameId}/landing`)
    console.log('Fetching game:', gameId)
    const data = await response.json()
    res.json(data)

  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch schedule' })
  }
})

app.get('/teams', async (req, res) => {
  try {
    const response = await fetch('https://api-web.nhle.com/v1/standings/now')
    const data = await response.json()
    res.json(data)
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch teams' })
  }
})

// Returns the NHL season id (e.g. "20262027") for a given date. The season
// starts in the fall, so anything from July onward belongs to the season that
// begins that calendar year.
function currentSeasonId(date = new Date()) {
  const year = date.getFullYear()
  const startYear = date.getMonth() >= 6 ? year : year - 1
  return `${startYear}${startYear + 1}`
}

const STATS_BASE = 'https://api.nhle.com/stats/rest/en'

// Shared helper for the two leaderboard endpoints below.
async function fetchStatLeaders(resource, { sort, limit, season }) {
  const seasonId = season || currentSeasonId()
  const params = new URLSearchParams({
    isAggregate: 'false',
    isGame: 'false',
    start: '0',
    limit: String(limit),
    sort: JSON.stringify(sort),
    cayenneExp: `seasonId=${seasonId} and gameTypeId=2`,
  })
  const response = await fetch(`${STATS_BASE}/${resource}/summary?${params}`)
  const data = await response.json()
  return { seasonId, data: data.data || [], total: data.total || 0 }
}

// Top skaters for the current regular season, sorted by points. The payload
// carries goals, assists, games played, etc. so the client can derive the
// goals/assists leaderboards and full-season pace projections itself.
app.get('/skater-stats', async (req, res) => {
  try {
    const result = await fetchStatLeaders('skater', {
      sort: [
        { property: 'points', direction: 'DESC' },
        { property: 'goals', direction: 'DESC' },
      ],
      limit: 100,
      season: req.query.season,
    })
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch skater stats' })
  }
})

// All qualified goalies for the current regular season.
app.get('/goalie-stats', async (req, res) => {
  try {
    const result = await fetchStatLeaders('goalie', {
      sort: [
        { property: 'wins', direction: 'DESC' },
        { property: 'savePct', direction: 'DESC' },
      ],
      limit: 100,
      season: req.query.season,
    })
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch goalie stats' })
  }
})

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})