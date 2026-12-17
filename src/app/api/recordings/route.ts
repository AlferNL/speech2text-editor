import { NextRequest, NextResponse } from 'next/server'
import { signedIn } from '@/lib/session'
import { createServerClient } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  if (!signedIn(request)) return NextResponse.json({ error: 'Log opnieuw in' }, { status: 401 })
  try {
    const client = createServerClient()
    const { data, error } = await client.from('recordings')
      .select('id,transcription,audio_path,created_at')
      .order('created_at', { ascending: false }).limit(50)
    if (error) throw error
    const recordings = await Promise.all(data.map(async ({ audio_path, ...recording }) => {
      const link = audio_path ? await client.storage.from('audio').createSignedUrl(audio_path, 3600) : null
      return { ...recording, audio_url: link?.data?.signedUrl ?? null }
    }))
    return NextResponse.json({ recordings }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch {
    return NextResponse.json({ error: 'Opnames laden is mislukt' }, { status: 502 })
  }
}
