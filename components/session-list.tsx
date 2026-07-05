'use client'

import { formatDuration, type StudySession } from '@/lib/stats'

interface SessionListProps {
  sessions: StudySession[]
  onDelete: (id: string) => void
}

export function SessionList({ sessions, onDelete }: SessionListProps) {
  if (sessions.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-ink-soft dark:text-bone-soft">
        No sessions yet — start the timer on the Timer tab to log your first one.
      </p>
    )
  }

  return (
    <ul className="divide-y divide-hair dark:divide-seam">
      {sessions.map((s) => (
        <li key={s.id} className="flex items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm text-ink dark:text-bone">{s.subject}</p>
            <p className="truncate text-xs text-ink-soft dark:text-bone-soft">
              {new Date(s.started_at).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
              {s.note ? ` · ${s.note}` : ''}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="font-mono text-sm tabular-nums text-ink dark:text-bone">
              {formatDuration(s.duration_seconds)}
            </span>
            <button
              type="button"
              onClick={() => onDelete(s.id)}
              aria-label={`Delete session: ${s.subject}`}
              className="text-ink-soft transition-colors hover:text-ink dark:text-bone-soft dark:hover:text-bone"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6h16z" />
              </svg>
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
