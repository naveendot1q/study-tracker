'use client'

import { formatDuration, type SubjectTotal } from '@/lib/stats'

export function SubjectBreakdown({ subjects }: { subjects: SubjectTotal[] }) {
  if (subjects.length === 0) return null

  return (
    <ul className="flex flex-col gap-3">
      {subjects.slice(0, 6).map((s) => (
        <li key={s.subject}>
          <div className="mb-1 flex items-center justify-between gap-2 text-xs">
            <span className="truncate text-ink dark:text-bone">{s.subject}</span>
            <span className="shrink-0 font-mono tabular-nums text-ink-soft dark:text-bone-soft">
              {formatDuration(s.seconds)} · {s.percent}%
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-paper-sunken dark:bg-midnight-sunken">
            <div
              className="h-full rounded-full bg-brass dark:bg-brass-dark"
              style={{ width: `${s.percent}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
