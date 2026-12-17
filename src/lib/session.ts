import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { NextRequest } from 'next/server'

export const cookieName = 'editor_session'
export const lifetime = 8 * 60 * 60
export const cookieSettings = {
  path: '/', httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict' as const
}

function signature(value: string) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  const password = process.env.APP_PASSWORD
  if (!key || !password) throw new Error('Configuratie ontbreekt')
  return createHmac('sha256', key).update(JSON.stringify(['session', password, value])).digest('hex')
}

export function matches(a: string, b: string) {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

export function issueSession() {
  const value = (Date.now() + lifetime * 1000) + '.' + randomBytes(16).toString('hex')
  return value + '.' + signature(value)
}

export function signedIn(request: NextRequest) {
  const cookie = request.cookies.get(cookieName)?.value
  if (!cookie || !process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.APP_PASSWORD) return false
  const parts = cookie.split('.')
  if (parts.length !== 3 || !(Number(parts[0]) > Date.now())) return false
  return matches(signature(parts[0] + '.' + parts[1]), parts[2])
}
