'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Mode = 'sign-in' | 'sign-up'

export function AuthForm() {
  const router = useRouter()
  const [supabase] = useState(() => createClient())
  const [mode, setMode] = useState<Mode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setMessage(null)
    setLoading(true)

    try {
      if (mode === 'sign-in') {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        if (signInError) {
          setError(signInError.message)
          return
        }
        router.replace('/')
        router.refresh()
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({ email, password })
        if (signUpError) {
          setError(signUpError.message)
          return
        }
        if (data.session) {
          // Email confirmation is turned off for this project - already signed in.
          router.replace('/')
          router.refresh()
        } else {
          setMessage('Check your email to confirm your account, then sign in below.')
          setMode('sign-in')
        }
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-xs">
      <div className="mb-6 flex rounded-md border border-hair p-1 dark:border-seam">
        {(['sign-in', 'sign-up'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m)
              setError(null)
              setMessage(null)
            }}
            className={`flex-1 rounded py-1.5 text-sm transition-colors ${
              mode === m
                ? 'bg-brass text-paper-raised dark:bg-brass-dark dark:text-midnight'
                : 'text-ink-soft dark:text-bone-soft'
            }`}
          >
            {m === 'sign-in' ? 'Sign in' : 'Create account'}
          </button>
        ))}
      </div>

      <label className="mb-3 block text-xs text-ink-soft dark:text-bone-soft">
        Email
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-md border border-hair bg-paper-raised px-3 py-2 text-sm text-ink focus:border-brass dark:border-seam dark:bg-midnight-raised dark:text-bone dark:focus:border-brass-dark"
        />
      </label>

      <label className="mb-5 block text-xs text-ink-soft dark:text-bone-soft">
        Password
        <input
          type="password"
          required
          minLength={6}
          autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-md border border-hair bg-paper-raised px-3 py-2 text-sm text-ink focus:border-brass dark:border-seam dark:bg-midnight-raised dark:text-bone dark:focus:border-brass-dark"
        />
      </label>

      {error && (
        <p className="mb-4 rounded-md border border-hair bg-paper-sunken px-3 py-2 text-xs text-ink dark:border-seam dark:bg-midnight-sunken dark:text-bone">
          {error}
        </p>
      )}
      {message && (
        <p className="mb-4 rounded-md border border-hair bg-paper-sunken px-3 py-2 text-xs text-ink dark:border-seam dark:bg-midnight-sunken dark:text-bone">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-brass py-2.5 text-sm font-medium text-paper-raised transition-opacity disabled:opacity-60 dark:bg-brass-dark dark:text-midnight"
      >
        {loading ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}
      </button>
    </form>
  )
}
