'use client'

import { useEffect } from 'react'

export function PwaRegister() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Safe to ignore - happens in unsupported browsers or over
        // non-HTTPS local development.
      })
    }
  }, [])

  return null
}
