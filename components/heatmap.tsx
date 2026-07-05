'use client'

import type { DayCell } from '@/lib/stats'

const LEVEL_CLASSES = [
  'bg-paper-sunken dark:bg-midnight-sunken',
  'bg-brass-soft dark:bg-brass-soft-dark',
  'bg-brass/45 dark:bg-brass-dark/40',
  'bg-brass/75 dark:bg-brass-dark/75',
  'bg-brass dark:bg-brass-dark',
]

const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

export function Heatmap({ cells }: { cells: DayCell[] }) {
  if (cells.length === 0) return null

  // Pad the front so weeks line up into real Sun-Sat calendar columns.
  const firstDow = cells[0].date.getDay()
  const padded: (DayCell | null)[] = [...Array(firstDow).fill(null), ...cells]
  const columns: (DayCell | null)[][] = []
  for (let i = 0; i < padded.length; i += 7) {
    columns.push(padded.slice(i, i + 7))
  }

  const monthLabelForColumn = new Map<number, string>()
  let lastMonth = -1
  columns.forEach((col, colIndex) => {
    for (const cell of col) {
      if (cell && cell.date.getMonth() !== lastMonth) {
        lastMonth = cell.date.getMonth()
        monthLabelForColumn.set(colIndex, MONTH_LABELS[lastMonth])
        break
      }
    }
  })

  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div className="mb-1 flex gap-[3px]">
          {columns.map((_, i) => (
            <div
              key={i}
              className="w-[11px] shrink-0 whitespace-nowrap text-[9px] text-ink-soft dark:text-bone-soft"
            >
              {monthLabelForColumn.get(i) ?? ''}
            </div>
          ))}
        </div>
        <div className="flex gap-[3px]">
          {columns.map((col, i) => (
            <div key={i} className="flex shrink-0 flex-col gap-[3px]">
              {col.map((cell, j) =>
                cell ? (
                  <div
                    key={j}
                    title={`${cell.date.toDateString()}: ${Math.round(cell.seconds / 60)} min`}
                    className={`h-[11px] w-[11px] rounded-[2px] ${LEVEL_CLASSES[cell.level]}`}
                  />
                ) : (
                  <div key={j} className="h-[11px] w-[11px]" />
                )
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-1 text-[10px] text-ink-soft dark:text-bone-soft">
        <span>Less</span>
        {LEVEL_CLASSES.map((cls, i) => (
          <div key={i} className={`h-[10px] w-[10px] rounded-[2px] ${cls}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  )
}
