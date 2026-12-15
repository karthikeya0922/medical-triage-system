import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Mic, Square } from 'lucide-react'
import { API_BASE_URL, WS_BASE_URL, tokenStorage } from '../services/api'
import { Notice } from './ui'
import TriageResult from './TriageResult'

const FIELDS = [
  { name: 'name', label: 'Name', required: true },
  { name: 'age', label: 'Age', required: true },
  { name: 'chief_complaint', label: 'Main complaint', required: true },
  { name: 'pain_scale', label: 'Pain, 0 to 10' },
  { name: 'bp_systolic', label: 'Systolic pressure, mmHg' },
  { name: 'bp_diastolic', label: 'Diastolic pressure, mmHg' },
  { name: 'heart_rate', label: 'Heart rate, bpm' },
  { name: 'o2_saturation', label: 'Oxygen, %' },
  { name: 'temperature', label: 'Temperature' },
]

const SAMPLE_PHRASES = [
  'My name is John Doe and I am 35 years old',
  'I have severe chest pain, level 8 out of 10',
  'Blood pressure 140 over 90, heart rate 95',
]

const VoicePatientIntake = () => {
  const [isRecording, setIsRecording] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [sessionId, setSessionId] = useState(null)
  const [collectedData, setCollectedData] = useState({})
  const [isProcessing, setIsProcessing] = useState(false)
  const [agentResponse, setAgentResponse] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [completedPatient, setCompletedPatient] = useState(null)

  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])
  const wsRef = useRef(null)

  const API_BASE = `${API_BASE_URL}/voice-conversation`
  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${tokenStorage.get()}`
  })

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (wsRef.current) {
        wsRef.current.close()
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop()
      }
    }
  }, [])

  const startVoiceConversation = async () => {
    try {
      setErrorMessage('')
      setIsProcessing(true)

      // Start conversation session
      const response = await fetch(`${API_BASE}/conversations/start`, {
        method: 'POST',
        headers: authHeaders()
      })

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        throw new Error(body.detail || response.statusText)
      }

      const result = await response.json()
      setSessionId(result.session_id)
      setIsConnected(true)

      // Initialize WebSocket connection
      initializeWebSocket(result.session_id)

    } catch (error) {
      console.error('Failed to start voice conversation:', error)
      setErrorMessage(
        error.message.includes('API key not configured')
          ? 'Voice intake is not set up: the server has no ElevenLabs API key. Register the patient with the form instead.'
          : `Could not start the conversation. ${error.message}`
      )
    } finally {
      setIsProcessing(false)
    }
  }

  const initializeWebSocket = (sessionId) => {
    // Browsers can't send headers on WebSockets, so the token goes in the query string
    const wsUrl = `${WS_BASE_URL}/voice-conversation/conversations/${sessionId}/ws?token=${encodeURIComponent(tokenStorage.get() || '')}`
    wsRef.current = new WebSocket(wsUrl)

    wsRef.current.onopen = () => {
      console.log('WebSocket connected')

      // Start the conversation with the agent
      wsRef.current.send(JSON.stringify({
        type: 'start_conversation'
      }))
    }

    wsRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data)
      handleWebSocketMessage(data)
    }

    wsRef.current.onclose = () => {
      console.log('WebSocket disconnected')
      setIsConnected(false)
    }

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error)
      setErrorMessage('Connection error occurred')
    }
  }

  const handleWebSocketMessage = (data) => {
    console.log('WebSocket message:', data)

    switch (data.type) {
      case 'conversation_started':
        if (data.success) {
          setAgentResponse('Hello! I\'m your triage assistant. Let\'s collect your information.')
        } else {
          setErrorMessage('Failed to start conversation with agent')
        }
        break

      case 'audio_processed':
        if (data.success) {
          setCollectedData(prev => ({ ...prev, ...data.data.extracted_data }))
          if (data.data.agent_response) {
            setAgentResponse(data.data.agent_response.text || 'Processing your response...')
          }
        } else {
          setErrorMessage('Failed to process audio')
        }
        break

      case 'conversation_completed':
        if (data.success) {
          setCompletedPatient(data.patient_data)
        } else {
          setErrorMessage('Failed to complete conversation')
        }
        break

      case 'status_update':
        if (data.data) {
          setCollectedData(data.data.patient_data || {})
        }
        break

      case 'error':
        setErrorMessage(data.message)
        break

      default:
        console.log('Unknown message type:', data.type)
    }
  }

  const startRecording = async () => {
    try {
      if (!isConnected) {
        setErrorMessage('Please start the conversation first')
        return
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        }
      })

      mediaRecorderRef.current = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      })

      audioChunksRef.current = []

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm;codecs=opus' })
        sendAudioToAgent(audioBlob)

        // Stop all tracks to free up the microphone
        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorderRef.current.start()
      setIsRecording(true)

    } catch (error) {
      console.error('Failed to start recording:', error)
      setErrorMessage('Failed to access microphone. Please check permissions.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      setIsProcessing(true)
    }
  }

  const sendAudioToAgent = async (audioBlob) => {
    try {
      // Convert blob to base64 for WebSocket transmission
      const arrayBuffer = await audioBlob.arrayBuffer()
      // Convert in chunks: spreading a long recording into one call overflows the stack
      const bytes = new Uint8Array(arrayBuffer)
      let binary = ''
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
      }
      const base64Audio = btoa(binary)

      wsRef.current.send(JSON.stringify({
        type: 'audio_data',
        audio: base64Audio
      }))

    } catch (error) {
      console.error('Failed to send audio:', error)
      setErrorMessage('Failed to send audio data')
    } finally {
      setIsProcessing(false)
    }
  }

  const simulateTextInput = async (text) => {
    try {
      if (!sessionId) return

      const response = await fetch(`${API_BASE}/conversations/${sessionId}/simulate-audio`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ text })
      })

      if (response.ok) {
        const result = await response.json()
        setCollectedData(prev => ({ ...prev, ...result.extracted_data }))
        setAgentResponse('Data received and processed')
      }
    } catch (error) {
      console.error('Failed to simulate text input:', error)
    }
  }

  const completeConversation = () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'complete_conversation'
      }))
    }
  }

  const endConversation = () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'end_conversation'
      }))
    }

    setIsConnected(false)
    setSessionId(null)
    setCollectedData({})
    setAgentResponse('')
    setCompletedPatient(null)
  }

  const isFilled = (field) => collectedData[field] != null && collectedData[field] !== ''
  const canComplete = FIELDS.filter((f) => f.required).every((f) => isFilled(f.name))

  if (completedPatient) {
    return (
      <TriageResult patient={completedPatient}>
        <button type="button" onClick={endConversation} className="btn btn-primary">Start another conversation</button>
        <Link to="/queue" className="btn btn-secondary">Open queue</Link>
      </TriageResult>
    )
  }

  const status = isProcessing
    ? 'Working on it…'
    : isRecording
      ? 'Listening. Press again when the patient has finished.'
      : 'Press to record the patient.'

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1>Voice intake</h1>
          <p className="mt-1 text-ink-soft">Record the patient answering questions. Details are filled in as they speak.</p>
        </div>
        {isConnected && (
          <button type="button" onClick={endConversation} className="btn btn-secondary">End without registering</button>
        )}
      </div>

      {errorMessage && <Notice onClose={() => setErrorMessage('')}>{errorMessage}</Notice>}

      {!isConnected ? (
        <section className="sheet flex flex-col items-start gap-4 sm:py-10">
          <p className="max-w-prose">
            You need at least the patient's name, age and main complaint. Your browser will ask to use the microphone.
          </p>
          <button type="button" onClick={startVoiceConversation} disabled={isProcessing} className="btn btn-primary">
            <Mic size={18} aria-hidden="true" />
            {isProcessing ? 'Connecting…' : 'Start conversation'}
          </button>
        </section>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <section className="sheet flex flex-col items-center gap-5 py-10 text-center">
            {agentResponse && <p className="max-w-prose text-xl font-semibold">{agentResponse}</p>}
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isProcessing}
              aria-label={isRecording ? 'Stop recording' : 'Start recording'}
              className={`inline-flex size-24 items-center justify-center rounded-full disabled:opacity-55 ${
                isRecording ? 'bg-white text-ink ring-8 ring-ink' : 'bg-ink text-white hover:bg-[#22396a]'
              }`}
            >
              {isRecording ? <Square size={32} fill="currentColor" /> : <Mic size={36} />}
            </button>
            <p role="status">{status}</p>
          </section>

          <section className="sheet">
            <h2 className="mb-2">Patient details</h2>
            <dl className="divide-y divide-line">
              {FIELDS.map(({ name, label, required }) => (
                <div key={name} className="flex items-baseline justify-between gap-4 py-2">
                  <dt>{label}</dt>
                  <dd className={`text-right ${isFilled(name) ? 'font-bold' : 'text-ink-soft'}`}>
                    {isFilled(name) ? String(collectedData[name]) : required ? 'Needed' : 'Not given'}
                  </dd>
                </div>
              ))}
            </dl>
            <button type="button" onClick={completeConversation} disabled={!canComplete} className="btn btn-primary mt-4 w-full">
              Register patient
            </button>
            {!canComplete && <p className="mt-2 text-sm text-ink-soft">Name, age and main complaint are needed first.</p>}
          </section>
        </div>
      )}

      {/* Lets developers test without a microphone */}
      {isConnected && import.meta.env.DEV && (
        <details className="sheet">
          <summary className="font-semibold">Developer testing</summary>
          <div className="mt-4 flex flex-wrap gap-2">
            {SAMPLE_PHRASES.map((phrase) => (
              <button key={phrase} type="button" onClick={() => simulateTextInput(phrase)} className="btn btn-secondary !h-auto py-2 !whitespace-normal">
                {phrase}
              </button>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}

export default VoicePatientIntake
