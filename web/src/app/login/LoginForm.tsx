'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginForm() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    setLoading(false)
    if (!res.ok) {
      setError('Неверный пароль')
      setPassword('')
      return
    }
    router.push('/')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="password"
        value={password}
        onChange={e => { setPassword(e.target.value); setError('') }}
        placeholder="Пароль"
        autoFocus
        className={`input-field text-center text-lg tracking-widest ${error ? 'border-[#14C97A]' : ''}`}
      />
      {error && <p className="mt-2 text-center text-xs text-[#14C97A]">{error}</p>}
      <button type="submit" disabled={loading} className="btn-green mt-4 w-full disabled:cursor-not-allowed">
        {loading ? '...' : 'ВОЙТИ'}
      </button>
    </form>
  )
}
