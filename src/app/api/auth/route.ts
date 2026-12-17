import { NextRequest, NextResponse } from 'next/server'
import { cookieName, cookieSettings, issueSession, lifetime, matches, signedIn } from '@/lib/session'

export function GET(request: NextRequest) {
  return NextResponse.json({ authenticated: signedIn(request) }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: NextRequest) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return NextResponse.json({ error: 'JSON vereist' }, { status: 415 })
  }
  const input = await request.json().catch(() => null)
  const password = process.env.APP_PASSWORD
  if (!password || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: 'Configuratie ontbreekt' }, { status: 503 })
  }
  if (typeof input?.password !== 'string' || !matches(input.password, password)) {
    return NextResponse.json({ error: 'Onjuist wachtwoord' }, { status: 401 })
  }
  const response = NextResponse.json({ success: true })
  response.cookies.set(cookieName, issueSession(), { ...cookieSettings, maxAge: lifetime })
  return response
}

export function DELETE() {
  const response = NextResponse.json({ success: true })
  response.cookies.set(cookieName, '', { ...cookieSettings, maxAge: 0 })
  return response
}
