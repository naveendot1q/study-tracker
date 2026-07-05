// Pure, framework-free helpers for turning a list of study sessions into
// the numbers the dashboard shows: streaks, totals, averages, consistency,
// a calendar heatmap, and a per-subject breakdown.
//
// All "day" math is done via calendar Y/M/D keys converted through
// Date.UTC(), which keeps day-difference arithmetic exact across DST
// transitions (subtracting raw local Date objects can be off by an hour
// on the days clocks change).

export interface StudySession {
  id: string
  user_id: string
  subject: string
  note: string | null
  started_at: string
  ended_at: string
  duration_seconds: number
  created_at: string
}

export interface DayCell {
  key: string
  date: Date
  seconds: number
  level: 0 | 1 | 2 | 3 | 4
}

export interface SubjectTotal {
  subject: string
  seconds: number
  percent: number
}

export interface Stats {
  todaySeconds: number
  last7Seconds: number
  last7AverageSeconds: number
  last30Seconds: number
  last30AverageSeconds: number
  allTimeSeconds: number
  allTimeAverageSeconds: number
  consistency30: number
  currentStreak: number
  bestStreak: number
  firstSessionKey: string | null
}

export function dateKeyFromDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function keyToUtcDayNumber(key: string): number {
  const [y, m, d] = key.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / 86400000
}

export function addDaysToKey(key: string, delta: number): string {
  const num = keyToUtcDayNumber(key) + delta
  const d = new Date(num * 86400000)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate()
  ).padStart(2, '0')}`
}

export function secondsByDay(sessions: StudySession[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const s of sessions) {
    const key = dateKeyFromDate(new Date(s.started_at))
    map.set(key, (map.get(key) ?? 0) + s.duration_seconds)
  }
  return map
}

export function computeStreaks(byDay: Map<string, number>, today: Date) {
  const days = Array.from(byDay.entries())
    .filter(([, secs]) => secs > 0)
    .map(([key]) => keyToUtcDayNumber(key))
    .sort((a, b) => a - b)

  let best = 0
  let run = 0
  let prev: number | null = null
  for (const d of days) {
    run = prev !== null && d === prev + 1 ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }

  const daySet = new Set(days)
  const todayNum = keyToUtcDayNumber(dateKeyFromDate(today))
  let current = 0
  if (daySet.has(todayNum)) {
    let d = todayNum
    while (daySet.has(d)) {
      current++
      d--
    }
  } else if (daySet.has(todayNum - 1)) {
    // Haven't logged anything yet today - the streak isn't broken until
    // the day actually ends, so keep counting from yesterday.
    let d = todayNum - 1
    while (daySet.has(d)) {
      current++
      d--
    }
  }
  return { current, best }
}

export function computeStats(sessions: StudySession[], today: Date = new Date()): Stats {
  const byDay = secondsByDay(sessions)
  const todayKey = dateKeyFromDate(today)

  const sumLastNDays = (n: number) => {
    let total = 0
    for (let i = 0; i < n; i++) {
      total += byDay.get(addDaysToKey(todayKey, -i)) ?? 0
    }
    return total
  }

  const countStudyDaysLastN = (n: number) => {
    let count = 0
    for (let i = 0; i < n; i++) {
      if ((byDay.get(addDaysToKey(todayKey, -i)) ?? 0) > 0) count++
    }
    return count
  }

  const allTimeSeconds = sessions.reduce((sum, s) => sum + s.duration_seconds, 0)

  let firstSessionKey: string | null = null
  for (const s of sessions) {
    const key = dateKeyFromDate(new Date(s.started_at))
    if (!firstSessionKey || key < firstSessionKey) firstSessionKey = key
  }

  const daysSinceFirst = firstSessionKey
    ? keyToUtcDayNumber(todayKey) - keyToUtcDayNumber(firstSessionKey) + 1
    : 1

  const { current, best } = computeStreaks(byDay, today)
  const last7Seconds = sumLastNDays(7)
  const last30Seconds = sumLastNDays(30)

  return {
    todaySeconds: byDay.get(todayKey) ?? 0,
    last7Seconds,
    last7AverageSeconds: Math.round(last7Seconds / 7),
    last30Seconds,
    last30AverageSeconds: Math.round(last30Seconds / 30),
    allTimeSeconds,
    allTimeAverageSeconds: Math.round(allTimeSeconds / Math.max(1, daysSinceFirst)),
    consistency30: Math.round((countStudyDaysLastN(30) / 30) * 100),
    currentStreak: current,
    bestStreak: best,
    firstSessionKey,
  }
}

/**
 * Builds a calendar-style heatmap of the last `totalDays` days (oldest
 * first). `level` is a 0-4 bucket of that day's minutes relative to the
 * daily goal, used to shade each cell.
 */
export function buildHeatmap(
  byDay: Map<string, number>,
  today: Date,
  goalMinutes: number,
  totalDays = 105
): DayCell[] {
  const todayKey = dateKeyFromDate(today)
  const cells: DayCell[] = []
  for (let i = totalDays - 1; i >= 0; i--) {
    const key = addDaysToKey(todayKey, -i)
    const seconds = byDay.get(key) ?? 0
    const minutes = seconds / 60
    let level: DayCell['level'] = 0
    if (minutes > 0) {
      const ratio = goalMinutes > 0 ? minutes / goalMinutes : minutes / 60
      if (ratio >= 1) level = 4
      else if (ratio >= 0.5) level = 3
      else if (ratio >= 0.25) level = 2
      else level = 1
    }
    const [y, m, d] = key.split('-').map(Number)
    cells.push({ key, date: new Date(y, m - 1, d), seconds, level })
  }
  return cells
}

export function subjectBreakdown(sessions: StudySession[]): SubjectTotal[] {
  const totals = new Map<string, number>()
  let grand = 0
  for (const s of sessions) {
    totals.set(s.subject, (totals.get(s.subject) ?? 0) + s.duration_seconds)
    grand += s.duration_seconds
  }
  return Array.from(totals.entries())
    .map(([subject, seconds]) => ({
      subject,
      seconds,
      percent: grand > 0 ? Math.round((seconds / grand) * 100) : 0,
    }))
    .sort((a, b) => b.seconds - a.seconds)
}

export function formatDuration(totalSeconds: number, style: 'clock' | 'short' = 'short'): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(safeSeconds / 3600)
  const m = Math.floor((safeSeconds % 3600) / 60)
  const s = Math.floor(safeSeconds % 60)
  if (style === 'clock') {
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':')
  }
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m`
  return `${s}s`
}
