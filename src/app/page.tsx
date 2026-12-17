'use client'

import { useState, useRef, useEffect } from 'react'

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [password, setPassword] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [transcription, setTranscription] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [recordings, setRecordings] = useState<any[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [language, setLanguage] = useState('auto')
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Check session on mount
  useEffect(() => {
    fetch('/api/auth', { cache: 'no-store' }).then(r => r.json()).then(data => {
      if (data.authenticated) {
        setIsAuthenticated(true)
        fetchRecordings()
      }
    }).catch(() => setError('Verbindingsfout'))
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      
      if (res.ok) {
        setIsAuthenticated(true)
        setPassword('')
        fetchRecordings()
      } else {
        setError('Onjuist wachtwoord')
      }
    } catch {
      setError('Verbindingsfout')
    }
  }

  const fetchRecordings = async () => {
    try {
      const res = await fetch('/api/recordings', { cache: 'no-store' })
      if (res.status === 401) return setIsAuthenticated(false)
      if (res.ok) {
        const data = await res.json()
        setRecordings(data.recordings || [])
      }
    } catch (err) {
      setError('Opnames laden is mislukt')
    }
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      })
      
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data)
        }
      }

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        setAudioBlob(blob)
        setAudioUrl(URL.createObjectURL(blob))
        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorder.start()
      setIsRecording(true)
      setError('')
      setTranscription('')
    } catch (err) {
      setError('Kon microfoon niet openen. Controleer permissies.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }

  const transcribeAudio = async () => {
    if (!audioBlob) return
    
    setIsLoading(true)
    setError('')

    try {
      const formData = new FormData()
      const fileName = audioBlob instanceof File ? audioBlob.name : 'recording.webm'
      formData.append('audio', audioBlob, fileName)
      formData.append('language', language)

      const res = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (res.ok) {
        setTranscription(data.text)
        if (data.warning) setError(data.warning)
        fetchRecordings() // Refresh list
      } else {
        if (res.status === 401) setIsAuthenticated(false)
        setError(data.error || 'Transcriptie mislukt')
      }
    } catch {
      setError('Netwerkfout bij transcriptie')
    } finally {
      setIsLoading(false)
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(transcription)
  }

  const clearRecording = () => {
    setAudioBlob(null)
    setAudioUrl(null)
    setTranscription('')
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const allowedTypes = ['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/m4a', 'audio/wav', 'audio/webm', 'audio/ogg', 'audio/flac', 'audio/x-m4a', 'video/mp4', 'video/webm']
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(mp3|mp4|m4a|wav|webm|ogg|flac|mpeg|mpga)$/i)) {
      setError('Ongeldig bestandstype. Gebruik MP3, MP4, M4A, WAV, WEBM, OGG of FLAC.')
      return
    }

    const MAX_SIZE_MB = 25
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`Bestand is te groot (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximaal ${MAX_SIZE_MB}MB.`)
      return
    }

    setAudioBlob(file)
    setAudioUrl(URL.createObjectURL(file))
    setTranscription('')
    setError('')
    // Reset file input so the same file can be re-selected
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const startNewRecording = () => {
    // Clear current recording and start fresh
    setAudioBlob(null)
    setAudioUrl(null)
    setTranscription('')
    setError('')
    // Refresh history to show the saved recording
    fetchRecordings()
  }

  // Login screen
  if (!isAuthenticated) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <div className="glass rounded-3xl p-8 w-full max-w-md shadow-2xl">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
              Speech to Text
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-2">
              Voer je wachtwoord in om door te gaan
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Wachtwoord"
              className="w-full px-4 py-3 rounded-xl bg-white/50 dark:bg-white/10 border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              autoFocus
            />
            
            {error && (
              <p className="text-red-500 text-sm text-center">{error}</p>
            )}
            
            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-transform"
            >
              Inloggen
            </button>
          </form>
        </div>
      </main>
    )
  }

  // Main app
  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
            Speech to Text
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2">
            Powered by OpenAI GPT-4o Transcribe
          </p>
        </div>

        {/* Recording Card */}
        <div className="glass rounded-3xl p-6 md:p-8 shadow-xl mb-6">
          {/* Recording Button */}
          <div className="flex justify-center mb-6">
            <button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isLoading}
              className={`w-24 h-24 rounded-full flex items-center justify-center transition-all shadow-lg ${
                isRecording 
                  ? 'bg-red-500 hover:bg-red-600 recording-indicator' 
                  : 'bg-gradient-to-br from-indigo-500 to-purple-600 hover:shadow-xl hover:scale-105'
              } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isRecording ? (
                <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                </svg>
              ) : (
                <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              )}
            </button>
          </div>

          <p className="text-center text-gray-600 dark:text-gray-400 mb-2">
            {isRecording ? 'Opname bezig... Klik om te stoppen' : 'Klik om op te nemen'}
          </p>

          {/* File Upload */}
          <div className="flex justify-center mb-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.mp3,.mp4,.m4a,.wav,.webm,.ogg,.flac"
              onChange={handleFileUpload}
              className="hidden"
              id="file-upload"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isRecording || isLoading}
              className="px-4 py-2 text-sm text-indigo-600 dark:text-indigo-400 border border-indigo-300 dark:border-indigo-600 rounded-xl hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Of upload een bestand
            </button>
          </div>

          {/* Language Selector */}
          <div className="flex justify-center mb-6">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="px-4 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm text-gray-900 dark:text-gray-100"
            >
              <option value="auto">🌍 Automatisch detecteren</option>
              <option value="nl">🇳🇱 Nederlands</option>
              <option value="de">🇩🇪 Deutsch</option>
              <option value="en">🇬🇧 English</option>
              <option value="fr">🇫🇷 Français</option>
              <option value="es">🇪🇸 Español</option>
              <option value="it">🇮🇹 Italiano</option>
              <option value="pt">🇵🇹 Português</option>
              <option value="pl">🇵🇱 Polski</option>
              <option value="uk">🇺🇦 Українська</option>
              <option value="ru">🇷🇺 Русский</option>
              <option value="ja">🇯🇵 日本語</option>
              <option value="zh">🇨🇳 中文</option>
              <option value="ko">🇰🇷 한국어</option>
              <option value="ar">🇸🇦 العربية</option>
              <option value="tr">🇹🇷 Türkçe</option>
            </select>
          </div>

          {/* Audio Player */}
          {audioUrl && (
            <div className="mb-6">
              <audio 
                src={audioUrl} 
                controls 
                className="w-full rounded-xl"
              />
            </div>
          )}

          {/* Action Buttons - Only show when no transcription yet or still loading */}
          {audioBlob && !isRecording && (!transcription || isLoading) && (
            <div className="flex gap-3 justify-center mb-6">
              <button
                onClick={transcribeAudio}
                disabled={isLoading}
                className="px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-transform disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isLoading ? (
                  <>
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Transcriberen...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Transcriberen
                  </>
                )}
              </button>
              
              <button
                onClick={clearRecording}
                disabled={isLoading}
                className="px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
              >
                Wissen
              </button>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-red-600 dark:text-red-400 text-center mb-4">
              {error}
            </div>
          )}

          {/* Transcription Result */}
          {transcription && (
            <div className="relative">
              <div className="p-4 bg-white/50 dark:bg-black/20 rounded-xl border border-gray-200 dark:border-gray-700">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-medium text-gray-700 dark:text-gray-300">Transcriptie</h3>
                  <button
                    onClick={copyToClipboard}
                    className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    title="Kopiëren"
                  >
                    <svg className="w-5 h-5 text-gray-600 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                </div>
                <p className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap">{transcription}</p>
              </div>
              
              {/* New Recording Button */}
              <div className="mt-4 flex justify-center">
                <button
                  onClick={startNewRecording}
                  className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-medium hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-transform flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Nieuwe opname
                </button>
              </div>
            </div>
          )}
        </div>

        {/* History Toggle */}
        <div className="text-center mb-4">
          <button
            onClick={() => {
              setShowHistory(!showHistory)
              if (!showHistory) fetchRecordings()
            }}
            className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-2 mx-auto"
          >
            <svg className={`w-5 h-5 transition-transform ${showHistory ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
            {showHistory ? 'Verberg geschiedenis' : `Toon geschiedenis (${recordings.length})`}
          </button>
        </div>

        {/* Recording History */}
        {showHistory && recordings.length > 0 && (
          <div className="glass rounded-3xl p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                Opname Geschiedenis
              </h2>
              <button
                onClick={fetchRecordings}
                className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title="Vernieuwen"
              >
                <svg className="w-5 h-5 text-gray-600 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            </div>
            
            {/* Search Input */}
            <div className="mb-4">
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Zoeken in transcripties..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-white/50 dark:bg-white/10 border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto">
              {recordings
                .filter(rec => 
                  !searchQuery || 
                  (rec.transcription && rec.transcription.toLowerCase().includes(searchQuery.toLowerCase()))
                )
                .map((rec) => (
                <div 
                  key={rec.id} 
                  className="p-4 bg-white/50 dark:bg-black/20 rounded-xl border border-gray-200 dark:border-gray-700"
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      {new Date(rec.created_at).toLocaleString('nl-NL')}
                    </span>
                    <div className="flex items-center gap-2">
                      {rec.transcription && (
                        <button
                          onClick={() => navigator.clipboard.writeText(rec.transcription)}
                          className="text-indigo-600 dark:text-indigo-400 text-sm hover:underline"
                          title="Kopieer transcriptie"
                        >
                          Kopiëren
                        </button>
                      )}
                      {rec.audio_url && (
                        <a 
                          href={rec.audio_url} 
                          download
                          className="text-indigo-600 dark:text-indigo-400 text-sm hover:underline"
                        >
                          Download
                        </a>
                      )}
                    </div>
                  </div>
                  <p className="text-gray-800 dark:text-gray-200 text-sm">
                    {rec.transcription || 'Geen transcriptie'}
                  </p>
                </div>
              ))}
              {recordings.filter(rec => 
                !searchQuery || 
                (rec.transcription && rec.transcription.toLowerCase().includes(searchQuery.toLowerCase()))
              ).length === 0 && searchQuery && (
                <div className="text-center text-gray-500 dark:text-gray-400 py-4">
                  Geen resultaten voor "{searchQuery}"
                </div>
              )}
            </div>
          </div>
        )}

        {showHistory && recordings.length === 0 && (
          <div className="glass rounded-3xl p-6 shadow-xl text-center text-gray-500 dark:text-gray-400">
            Nog geen opnames
          </div>
        )}

        {/* Footer */}
        <footer className="text-center mt-8 text-gray-400 text-sm">
          <button
            onClick={async () => {
              const response = await fetch('/api/auth', { method: 'DELETE' }).catch(() => null)
              if (!response?.ok) return setError('Uitloggen mislukt. Probeer het opnieuw.')
              if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop()
              window.location.reload()
            }}
            className="hover:text-gray-600 dark:hover:text-gray-300"
          >
            Uitloggen
          </button>
        </footer>
      </div>
    </main>
  )
}
