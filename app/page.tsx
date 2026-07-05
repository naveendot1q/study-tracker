'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { AppShell } from '@/components/app-shell'
import { Stopwatch, type FinishedSession } from '@/components/stopwatch'

const DEFAULT_GOAL_MINUTES = 60

export default function TrackerPage() {
  const router = useRouter()
  const [supabase] = useState(() => createClient())
  const [loading, setLoading] = useState(true)
  const [todaySeconds, setTodaySeconds] = useState(0)
  const [goalMinutes, setGoalMinutes] = useState(DEFAULT_GOAL_MINUTES)
  const [userId, setUserId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadToday = useCallback(
    async (uid: string) => {
      const startOfToday = new Date()
      startOfToday.setHours(0, 0, 0, 0)
      const { data, error: fetchError } = await supabase
        .from('study_sessions')
        .select('duration_seconds')
        .eq('user_id', uid)
        .gte('started_at', startOfToday.toISOString())

      if (fetchError) {
        setError(fetchError.message)
        return
      }
      const total = (data ?? []).reduce((sum, row) => sum + row.duration_seconds, 0)
      setTodaySeconds(total)
    },
    [supabase]
  )

  useEffect(() => {
    let active = true

    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.replace('/login')
        return
      }
      if (!active) return
      setUserId(user.id)

      const { data: profile } = await supabase
        .from('profiles')
        .select('daily_goal_minutes')
        .eq('id', user.id)
        .maybeSingle()

      let goal = profile?.daily_goal_minutes
      if (goal == null) {
        const { data: created } = await supabase
          .from('profiles')
          .insert({ id: user.id })
          .select('daily_goal_minutes')
          .single()
        goal = created?.daily_goal_minutes ?? DEFAULT_GOAL_MINUTES
      }
      if (active) setGoalMinutes(goal)

      await loadToday(user.id)
      if (active) setLoading(false)
    }

    init()
    return () => {
      active = false
    }
  }, [supabase, router, loadToday])

  async function handleFinish(session: FinishedSession) {
    if (!userId) return
    const { error: insertError } = await supabase.from('study_sessions').insert({
      user_id: userId,
      subject: session.subject,
      note: session.note,
      started_at: session.startedAt.toISOString(),
      ended_at: session.endedAt.toISOString(),
      duration_seconds: session.durationSeconds,
    })
    if (insertError) {
      setError(insertError.message)
      return
    }
    setError(null)
    await loadToday(userId)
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

  return (
    <AppShell>
      {error && (
        <p className="mx-6 mt-4 rounded-md border border-hair bg-paper-sunken px-3 py-2 text-xs text-ink dark:border-seam dark:bg-midnight-sunken dark:text-bone">
          {error}
        </p>
      )}
      <Stopwatch
        todaySecondsBeforeThisSession={todaySeconds}
        dailyGoalMinutes={goalMinutes}
        onFinish={handleFinish}
      />
    </AppShell>
  )
}
