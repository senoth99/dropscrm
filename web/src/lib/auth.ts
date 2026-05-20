import { cookies } from 'next/headers'

const COOKIE = 'drops_auth'

export async function isAuthenticated() {
  const store = await cookies()
  return store.get(COOKIE)?.value === '1'
}

export async function setAuthCookie() {
  const store = await cookies()
  store.set(COOKIE, '1', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
}

export async function clearAuthCookie() {
  const store = await cookies()
  store.delete(COOKIE)
}

export function checkPassword(password: string) {
  return password === (process.env.APP_PASSWORD || '1234')
}
