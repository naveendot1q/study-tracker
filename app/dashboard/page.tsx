'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { AppShell } from '@/components/app-shell'
import { Heatmap } from '@/components/heatmap'
import { SessionList } from '@/components/session-list'
import { SubjectBreakdown } from '@/components/subject-breakdown'
import {
  computeStats,
  buildHeatmap,
  subjectBreakdown,
  secondsByDay,
  formatDuration,
  type StudySession,
} from '@/lib/stats'

const DEFAULT_GOAL_MINUTES = 60

export default function DashboardPage() {
  const router = useRouter()
  const [supabase] = useState(() => createClient())
  const [loading, setLoading] = useState(true)
  const [sessions, setSessions] = useState<StudySession[]>([])
  const [goalMinutes, setGoalMinutes] = useState(DEFAULT_GOAL_MINUTES)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      router.replace('/login')
      return
    }

    const [{ data: profile }, { data: sessionRows, error: sessionsError }] = await Promise.all([
      supabase.from('profiles').select('daily_goal_minutes').eq('id', user.id).maybeSingle(),
      supabase
        .from('study_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('started_at', { ascending: false })
        .limit(5000),
    ])

    if (sessionsError) setError(sessionsError.message)
    if (profile?.daily_goal_minutes != null) setGoalMinutes(profile.daily_goal_minutes)
    setSessions((sessionRows as StudySession[]) ?? [])
    setLoading(false)
  }, [supabase, router])

  useEffect(() => {
    load()
  }, [load])

  async function handleDelete(id: string) {
    const previous = sessions
    setSessions((s) => s.filter((row) => row.id !== id))
    const { error: deleteError } = await supabase.from('study_sessions').delete().eq('id', id)
    if (deleteError) {
      setError(deleteError.message)
      setSessions(previous)
    }
  }

  if (loading) {
    return (
      <AppShell>
        <div className="flex h-[70vh] items-center justify-center text-sm text-ink-soft dark:text-bone-soft">
          Loading…
        </div>
      </AppShell>
    )
  }

  const stats = computeStats(sessions)
  const byDay = secondsByDay(sessions)
  const cells = buildHeatmap(byDay, new Date(), goalMinutes)
  const subjects = subjectBreakdown(sessions)

  return (
    <AppShell>
      <div className="px-6 pt-8">
        <h1 className="mb-6 text-lg font-semibold tracking-tight text-ink dark:text-bone">
          Dashboard
        </h1>

        {error && (
          <p className="mb-4 rounded-md border border-hair bg-paper-sunken px-3 py-2 text-xs text-ink dark:border-seam dark:bg-midnight-sunken dark:text-bone">
            {error}
          </p>
        )}

        <div className="mb-2 grid grid-cols-2 gap-3">
          <StatCard label="Current streak" value={`${stats.currentStreak}d`} accent />
          <StatCard label="Best streak" value={`${stats.bestStreak}d`} />
          <StatCard label="Today" value={formatDuration(stats.todaySeconds)} />
          <StatCard label="This week" value={formatDuration(stats.last7Seconds)} />
          <StatCard label="Daily avg (7d)" value={formatDuration(stats.last7AverageSeconds)} />
          <StatCard label="Consistency (30d)" value={`${stats.consistency30}%`} />
        </div>

        <Section title="Activity">
          <Heatmap cells={cells} />
        </Section>

        <Section title="All time">
          <p className="font-mono text-2xl tabular-nums text-ink dark:text-bone">
            {formatDuration(stats.allTimeSeconds)}
          </p>
          <p className="mt-1 text-xs text-ink-soft dark:text-bone-soft">
            {formatDuration(stats.allTimeAverageSeconds)} average per day since your first session
          </p>
        </Section>

        {subjects.length > 0 && (
          <Section title="By subject">
            <SubjectBreakdown subjects={subjects} />
          </Section>
        )}

        <Section title="Recent sessions" last>
          <SessionList sessions={sessions.slice(0, 20)} onDelete={handleDelete} />
        </Section>
      </div>
    </AppShell>
  )
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg border border-hair p-3 dark:border-seam">
      <p className="mb-1 text-[11px] uppercase tracking-wide text-ink-soft dark:text-bone-soft">
        {label}
      </p>
      <p
        className={`font-mono text-xl tabular-nums ${
          accent ? 'text-brass dark:text-brass-dark' : 'text-ink dark:text-bone'
        }`}
      >
        {value}
      </p>
    </div>
  )
}

function Section({ title, children, last }: { title: string; children: ReactNode; last?: boolean }) {
  return (
    <div className={`border-b border-hair py-6 dark:border-seam ${last ? 'border-b-0 pb-2' : ''}`}>
      <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-ink-soft dark:text-bone-soft">
        {title}
      </h2>
      {children}
    </div>
  )
}
