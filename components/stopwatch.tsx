'use client'

import { useEffect, useRef, useState } from 'react'
import { formatDuration } from '@/lib/stats'

type Status = 'idle' | 'running' | 'paused'

interface ActiveSession {
  status: 'running' | 'paused'
  startedAt: number
  accumulatedMs: number
  lastResumedAt: number
  subject: string
  note: string
}

export interface FinishedSession {
  startedAt: Date
  endedAt: Date
  durationSeconds: number
  subject: string
  note: string | null
}

const STORAGE_KEY = 'study-tracker:active-session'
const LAST_SUBJECT_KEY = 'study-tracker:last-subject'

interface StopwatchProps {
  todaySecondsBeforeThisSession: number
  dailyGoalMinutes: number
  onFinish: (session: FinishedSession) => Promise<void> | void
}

function loadActiveSession(): ActiveSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as ActiveSession
    if (parsed.status !== 'running' && parsed.status !== 'paused') return null
    return parsed
  } catch {
    return null
  }
}

function saveActiveSession(session: ActiveSession | null) {
  try {
    if (session) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // localStorage can be unavailable (private browsing, quota) - the
    // timer still works for this tab, it just won't survive a reload.
  }
}

export function Stopwatch({ todaySecondsBeforeThisSession, dailyGoalMinutes, onFinish }: StopwatchProps) {
  const [status, setStatus] = useState<Status>('idle')
  const [subject, setSubject] = useState('General')
  const [note, setNote] = useState('')
  const [elapsedMs, setElapsedMs] = useState(0)
  const [saving, setSaving] = useState(false)
  const sessionRef = useRef<ActiveSession | null>(null)

  // Restore any in-progress session (e.g. the tab was closed mid-study).
  useEffect(() => {
    const stored = window.localStorage.getItem(LAST_SUBJECT_KEY)
    if (stored) setSubject(stored)

    const active = loadActiveSession()
    if (active) {
      sessionRef.current = active
      setStatus(active.status)
      setSubject(active.subject)
      setNote(active.note)
    }
  }, [])

  // Tick while running. Recomputed from real timestamps each tick (not a
  // naive counter), so it self-corrects after the tab is backgrounded.
  useEffect(() => {
    const compute = () => {
      const s = sessionRef.current
      if (!s) return 0
      const running = s.status === 'running' ? Date.now() - s.lastResumedAt : 0
      return s.accumulatedMs + running
    }
    setElapsedMs(compute())
    if (status !== 'running') return
    const id = window.setInterval(() => setElapsedMs(compute()), 250)
    return () => window.clearInterval(id)
  }, [status])

  // Quick keyboard shortcut: space bar starts/pauses/resumes, unless the
  // person is typing in the subject or note field.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toLowerCase()
      if (tag === 'input' || tag === 'textarea') return
      if (e.code !== 'Space') return
      e.preventDefault()
      if (status === 'idle') handleStart()
      else if (status === 'running') handlePause()
      else if (status === 'paused') handleResume()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  function handleStart() {
    const now = Date.now()
    const session: ActiveSession = {
      status: 'running',
      startedAt: now,
      accumulatedMs: 0,
      lastResumedAt: now,
      subject: subject.trim() || 'General',
      note: '',
    }
    sessionRef.current = session
    saveActiveSession(session)
    window.localStorage.setItem(LAST_SUBJECT_KEY, session.subject)
    setStatus('running')
    setNote('')
  }

  function handlePause() {
    const s = sessionRef.current
    if (!s) return
    const updated: ActiveSession = {
      ...s,
      status: 'paused',
      accumulatedMs: s.accumulatedMs + (Date.now() - s.lastResumedAt),
    }
    sessionRef.current = updated
    saveActiveSession(updated)
    setStatus('paused')
  }

  function handleResume() {
    const s = sessionRef.current
    if (!s) return
    const updated: ActiveSession = { ...s, status: 'running', lastResumedAt: Date.now() }
    sessionRef.current = updated
    saveActiveSession(updated)
    setStatus('running')
  }

  function syncNote(value: string) {
    setNote(value)
    const s = sessionRef.current
    if (s) {
      const updated = { ...s, note: value }
      sessionRef.current = updated
      saveActiveSession(updated)
    }
  }

  async function handleFinish() {
    const s = sessionRef.current
    if (!s) return
    const now = Date.now()
    const totalMs = s.accumulatedMs + (s.status === 'running' ? now - s.lastResumedAt : 0)
    const durationSeconds = Math.round(totalMs / 1000)

    if (durationSeconds < 1) {
      handleDiscard()
      return
    }

    setSaving(true)
    try {
      await onFinish({
        startedAt: new Date(s.startedAt),
        endedAt: new Date(now),
        durationSeconds,
        subject: s.subject,
        note: note.trim() ? note.trim() : null,
      })
      sessionRef.current = null
      saveActiveSession(null)
      setStatus('idle')
      setElapsedMs(0)
      setNote('')
    } finally {
      setSaving(false)
    }
  }

  function handleDiscard() {
    sessionRef.current = null
    saveActiveSession(null)
    setStatus('idle')
    setElapsedMs(0)
    setNote('')
  }

  const combinedTodaySeconds = todaySecondsBeforeThisSession + Math.floor(elapsedMs / 1000)
  const goalSeconds = Math.max(1, dailyGoalMinutes * 60)
  const progress = Math.min(1, combinedTodaySeconds / goalSeconds)
  const goalMet = combinedTodaySeconds >= goalSeconds

  return (
    <div className="flex flex-col items-center px-6 pt-10">
      <div className="mb-8 h-5 text-xs uppercase tracking-[0.2em] text-ink-soft dark:text-bone-soft">
        {status === 'idle' ? 'Ready to focus' : status === 'running' ? 'Studying' : 'Paused'}
      </div>

      {status === 'idle' ? (
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject (e.g. Calculus)"
          maxLength={60}
          className="mb-8 w-full max-w-[240px] rounded-md border border-hair bg-paper-raised px-3 py-2 text-center text-sm text-ink placeholder:text-ink-soft/70 focus:border-brass dark:border-seam dark:bg-midnight-raised dark:text-bone dark:placeholder:text-bone-soft/70 dark:focus:border-brass-dark"
        />
      ) : (
        <div className="mb-8 rounded-full border border-hair px-4 py-1 text-sm text-ink dark:border-seam dark:text-bone">
          {subject}
        </div>
      )}

      <div className="font-mono text-6xl font-medium tabular-nums text-ink sm:text-7xl dark:text-bone">
        {formatDuration(elapsedMs / 1000, 'clock')}
      </div>

      <div className="mt-6 flex items-center gap-2 text-xs text-ink-soft dark:text-bone-soft">
        <span className="font-mono tabular-nums">{formatDuration(combinedTodaySeconds)}</span>
        <span>/ {dailyGoalMinutes}m today</span>
        {goalMet && <span className="text-moss dark:text-moss-dark">- goal met</span>}
      </div>
      <div className="mt-2 h-1 w-48 overflow-hidden rounded-full bg-paper-sunken dark:bg-midnight-sunken">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${goalMet ? 'bg-moss dark:bg-moss-dark' : 'bg-brass dark:bg-brass-dark'}`}
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      <div className="mt-10 flex items-center gap-4">
        {status === 'idle' && (
          <button
            type="button"
            onClick={handleStart}
            className="flex h-20 w-20 items-center justify-center rounded-full bg-brass text-paper-raised shadow-sm transition-transform active:scale-95 dark:bg-brass-dark dark:text-midnight"
            aria-label="Start studying"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        )}

        {status === 'running' && (
          <>
            <button
              type="button"
              onClick={handlePause}
              className="flex h-14 w-14 items-center justify-center rounded-full border border-hair text-ink transition-transform active:scale-95 dark:border-seam dark:text-bone"
              aria-label="Pause"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleFinish}
              disabled={saving}
              className="flex h-20 w-20 items-center justify-center rounded-full bg-brass text-paper-raised shadow-sm transition-transform active:scale-95 disabled:opacity-60 dark:bg-brass-dark dark:text-midnight"
              aria-label="Finish and save"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="6" y="6" width="12" height="12" rx="1.5" />
              </svg>
            </button>
          </>
        )}

        {status === 'paused' && (
          <>
            <button
              type="button"
              onClick={handleResume}
              className="flex h-14 w-14 items-center justify-center rounded-full border border-hair text-ink transition-transform active:scale-95 dark:border-seam dark:text-bone"
              aria-label="Resume"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleFinish}
              disabled={saving}
              className="flex h-20 w-20 items-center justify-center rounded-full bg-brass text-paper-raised shadow-sm transition-transform active:scale-95 disabled:opacity-60 dark:bg-brass-dark dark:text-midnight"
              aria-label="Finish and save"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="6" y="6" width="12" height="12" rx="1.5" />
              </svg>
            </button>
          </>
        )}
      </div>

      {status !== 'idle' && (
        <>
          <textarea
            value={note}
            onChange={(e) => syncNote(e.target.value)}
            placeholder="What are you covering? (optional)"
            rows={2}
            maxLength={280}
            className="mt-8 w-full max-w-sm resize-none rounded-md border border-hair bg-paper-raised px-3 py-2 text-sm text-ink placeholder:text-ink-soft/70 focus:border-brass dark:border-seam dark:bg-midnight-raised dark:text-bone dark:placeholder:text-bone-soft/70 dark:focus:border-brass-dark"
          />
          <button
            type="button"
            onClick={handleDiscard}
            className="mt-4 text-xs text-ink-soft underline decoration-dotted underline-offset-4 dark:text-bone-soft"
          >
            Discard session
          </button>
        </>
      )}

      <p className="mt-8 hidden text-center text-[11px] text-ink-soft sm:block dark:text-bone-soft">
        Tip: press space to start, pause, or resume.
      </p>
    </div>
  )
}
