'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { AppShell } from '@/components/app-shell'
import { ThemeToggle } from '@/components/theme-toggle'

const DEFAULT_GOAL_MINUTES = 60

export default function SettingsPage() {
  const router = useRouter()
  const [supabase] = useState(() => createClient())
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [goalMinutes, setGoalMinutes] = useState(DEFAULT_GOAL_MINUTES)
  const [saving, setSaving] = useState(false)
  const [savedMessage, setSavedMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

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
      setEmail(user.email ?? '')

      const { data: profile } = await supabase
        .from('profiles')
        .select('daily_goal_minutes')
        .eq('id', user.id)
        .maybeSingle()
      if (active && profile?.daily_goal_minutes != null) setGoalMinutes(profile.daily_goal_minutes)
      if (active) setLoading(false)
    }
    init()
    return () => {
      active = false
    }
  }, [supabase, router])

  const saveGoal = useCallback(
    async (minutes: number) => {
      setSaving(true)
      setError(null)
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return
      const { error: upsertError } = await supabase
        .from('profiles')
        .upsert({ id: user.id, daily_goal_minutes: minutes })
      setSaving(false)
      if (upsertError) {
        setError(upsertError.message)
      } else {
        setSavedMessage('Saved')
        setTimeout(() => setSavedMessage(null), 1500)
      }
    },
    [supabase]
  )

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.replace('/login')
    router.refresh()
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
      <div className="px-6 pt-8">
        <h1 className="mb-6 text-lg font-semibold tracking-tight text-ink dark:text-bone">
          Settings
        </h1>

        {error && (
          <p className="mb-4 rounded-md border border-hair bg-paper-sunken px-3 py-2 text-xs text-ink dark:border-seam dark:bg-midnight-sunken dark:text-bone">
            {error}
          </p>
        )}

        <div className="mb-6 flex items-center justify-between border-b border-hair pb-6 dark:border-seam">
          <div>
            <p className="text-sm text-ink dark:text-bone">Appearance</p>
            <p className="text-xs text-ink-soft dark:text-bone-soft">Dark mode is on by default</p>
          </div>
          <ThemeToggle />
        </div>

        <div className="mb-6 border-b border-hair pb-6 dark:border-seam">
          <label className="mb-2 block text-sm text-ink dark:text-bone" htmlFor="goal">
            Daily study goal
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              id="goal"
              type="number"
              min={5}
              max={1440}
              step={5}
              value={goalMinutes}
              onChange={(e) => setGoalMinutes(Number(e.target.value))}
              onBlur={() => saveGoal(goalMinutes)}
              className="w-24 rounded-md border border-hair bg-paper-raised px-3 py-2 text-sm text-ink focus:border-brass dark:border-seam dark:bg-midnight-raised dark:text-bone dark:focus:border-brass-dark"
            />
            <span className="text-sm text-ink-soft dark:text-bone-soft">minutes / day</span>
            {saving && <span className="text-xs text-ink-soft dark:text-bone-soft">Saving…</span>}
            {savedMessage && (
              <span className="text-xs text-moss dark:text-moss-dark">{savedMessage}</span>
            )}
          </div>
          <p className="mt-2 text-xs text-ink-soft dark:text-bone-soft">
            Used for your daily progress bar and the activity heatmap on the Dashboard.
          </p>
        </div>

        <div className="mb-6 border-b border-hair pb-6 dark:border-seam">
          <p className="mb-1 text-sm text-ink dark:text-bone">Signed in as</p>
          <p className="text-xs text-ink-soft dark:text-bone-soft">{email}</p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full rounded-md border border-hair py-2.5 text-sm text-ink transition-colors hover:bg-paper-sunken dark:border-seam dark:text-bone dark:hover:bg-midnight-sunken"
        >
          Sign out
        </button>
      </div>
    </AppShell>
  )
}
