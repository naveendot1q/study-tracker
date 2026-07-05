import { AuthForm } from '@/components/auth-form'

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6">
      <div className="mb-10 flex flex-col items-center">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="mb-3 text-brass dark:text-brass-dark" aria-hidden="true">
          <circle cx="12" cy="13" r="8" />
          <path d="M12 9v4l2.5 1.5M9 2h6M12 2v2" />
        </svg>
        <h1 className="text-lg font-semibold tracking-tight text-ink dark:text-bone">Study Tracker</h1>
        <p className="mt-1 text-xs text-ink-soft dark:text-bone-soft">Track your focus. Build your streak.</p>
      </div>
      <AuthForm />
    </div>
  )
}
