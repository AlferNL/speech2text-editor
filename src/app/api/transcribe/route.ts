import { NextRequest, NextResponse } from 'next/server'
import { signedIn } from '@/lib/session'
import OpenAI from 'openai'
import { createServerClient } from '@/lib/supabase'

// Allow up to 25MB uploads (OpenAI transcription API limit)
export const maxDuration = 60 // seconds


export async function POST(request: NextRequest) {
  if (!signedIn(request)) return NextResponse.json({ error: 'Log opnieuw in' }, { status: 401 })
  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    const formData = await request.formData()
    const audioFile = formData.get('audio') as File
    const language = formData.get('language') as string | null
    
    if (!(audioFile instanceof File) || !audioFile.size || audioFile.size > 25 * 1024 * 1024) {
      return NextResponse.json({ error: 'Kies een audiobestand van maximaal 25 MB.' }, { status: 400 })
    }

    // Convert to buffer
    const arrayBuffer = await audioFile.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    
    // Determine file extension and content type from uploaded file
    const originalName = audioFile.name || 'audio.webm'
    const ext = originalName.split('.').pop()?.toLowerCase() || 'webm'
    if (!/^(mp3|mp4|m4a|wav|webm|ogg|flac|mpeg|mpga)$/.test(ext)) {
      return NextResponse.json({ error: 'Ongeldig bestandstype' }, { status: 400 })
    }
    const contentType = ext === 'mp3' ? 'audio/mpeg' : 'audio/' + ext
    
    // Create a File object for OpenAI
    const file = new File([buffer], `audio.${ext}`, { type: contentType })

    // Build prompt to guide transcription quality
    const languagePrompts: Record<string, string> = {
      nl: 'Transcribeer de volgende Nederlandse spraakopname nauwkeurig.',
      de: 'Transkribiere die folgende deutsche Sprachaufnahme genau.',
      en: 'Transcribe the following English speech recording accurately.',
    }
    const autoPrompt = 'This audio contains speech in Dutch (Nederlands) or German (Deutsch). Transcribe accurately, preserving the original language.'
    const prompt = language && language !== 'auto'
      ? languagePrompts[language] || undefined
      : autoPrompt

    // Transcribe with OpenAI
    const transcription = await openai.audio.transcriptions.create({
      file: file,
      model: 'gpt-4o-transcribe',
      ...(language && language !== 'auto' ? { language } : {}),
      ...(prompt ? { prompt } : {}),
      temperature: 0,
      response_format: 'text',
    })

    // Save to Supabase
    const supabase = createServerClient()
    
    // Upload audio file to storage
    const fileName = `recordings/${crypto.randomUUID()}.${ext}`
    const { error: uploadError } = await supabase.storage
      .from('audio').upload(fileName, buffer, { contentType, upsert: false })
    const { error: saveError } = await supabase.from('recordings').insert({
      transcription,
      audio_path: uploadError ? null : fileName
    })
    const warning = saveError ? 'Transcriptie niet opgeslagen. Kopieer de tekst nu.'
      : uploadError ? 'De tekst is opgeslagen, de audio kon niet worden bewaard.' : undefined
    return NextResponse.json({ text: transcription, warning }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Transcriptie mislukt. Probeer het opnieuw.' }, { status: 500 })
  }
}
