import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { patientAPI, getErrorMessage } from '../services/api'
import { Notice } from './ui'
import TriageResult from './TriageResult'

const EMPTY_FORM = {
  name: '',
  age: '',
  gender: '',
  chief_complaint: '',
  bp_systolic: '',
  bp_diastolic: '',
  heart_rate: '',
  temperature: '',
  o2_saturation: '',
  respiratory_rate: '',
  pain_scale: 0,
  consciousness_level: 'Alert',
  bleeding: false,
  breathing_difficulty: false,
  trauma_indicator: false,
}

const VITALS = [
  { name: 'heart_rate', label: 'Heart rate', unit: 'bpm', min: 30, max: 200 },
  { name: 'respiratory_rate', label: 'Breathing rate', unit: 'per min', min: 8, max: 40 },
  { name: 'o2_saturation', label: 'Oxygen', unit: '%', min: 70, max: 100 },
  { name: 'temperature', label: 'Temperature', unit: '°C', min: 32, max: 42, step: 0.1 },
]

const NUMBERS = ['age', 'bp_systolic', 'bp_diastolic', ...VITALS.map((v) => v.name)]

// AVPU scale
const CONSCIOUSNESS = [
  { value: 'Alert', label: 'Alert' },
  { value: 'Voice', label: 'Responds to voice' },
  { value: 'Pain', label: 'Responds to pain' },
  { value: 'Unresponsive', label: 'Unresponsive' },
]

const SIGNS = [
  { name: 'breathing_difficulty', label: 'Difficulty breathing' },
  { name: 'bleeding', label: 'Active bleeding' },
  { name: 'trauma_indicator', label: 'Trauma' },
]

const PatientIntake = () => {
  const [form, setForm] = useState(EMPTY_FORM)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const errorRef = useRef(null)

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'center' })
  }, [error])

  const set = (name, value) => setForm((prev) => ({ ...prev, [name]: value }))
  const bind = (name) => ({ id: name, name, value: form[name], onChange: (e) => set(name, e.target.value) })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const numbers = Object.fromEntries(NUMBERS.map((n) => [n, form[n] === '' ? null : Number(form[n])]))
      const { data } = await patientAPI.create({ ...form, ...numbers, name: form.name.trim() })
      setResult(data)
      setForm(EMPTY_FORM)
      window.scrollTo(0, 0)
    } catch (err) {
      setError(
        err.response
          ? `Patient not registered. ${getErrorMessage(err)}`
          : 'Patient not registered because the server is not responding. Your entries are still here, so you can try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (result) {
    return (
      <TriageResult patient={result}>
        <button type="button" onClick={() => setResult(null)} className="btn btn-primary">Register another patient</button>
        <Link to="/queue" className="btn btn-secondary">Open queue</Link>
      </TriageResult>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-5xl space-y-6">
      <div>
        <h1>Register patient</h1>
        <p className="mt-1 text-ink-soft">The AI suggests an urgency level from the complaint, vital signs and condition.</p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <section className="sheet space-y-4">
            <h2>Patient</h2>
            <div>
              <label htmlFor="name" className="label">Full name</label>
              <input {...bind('name')} type="text" autoComplete="off" autoFocus required className="field" />
            </div>
            <div className="grid grid-cols-[7rem_1fr] gap-4">
              <div>
                <label htmlFor="age" className="label">Age</label>
                <input {...bind('age')} type="number" min="0" max="120" required className="field" />
              </div>
              <div>
                <label htmlFor="gender" className="label">Gender</label>
                <select {...bind('gender')} required className="field">
                  <option value="" disabled>Select</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="chief_complaint" className="label">Main complaint</label>
              <textarea
                {...bind('chief_complaint')}
                rows="3"
                required
                className="field"
                placeholder="For example, chest pain since this morning"
              />
            </div>
          </section>

          <section className="sheet space-y-4">
            <h2>Vital signs</h2>
            <fieldset>
              <legend className="label">Blood pressure <span className="font-normal text-ink-soft">(mmHg)</span></legend>
              <div className="flex items-center gap-2">
                <input {...bind('bp_systolic')} type="number" min="60" max="250" required aria-label="Systolic" placeholder="Systolic" className="field" />
                <span aria-hidden="true">/</span>
                <input {...bind('bp_diastolic')} type="number" min="40" max="150" required aria-label="Diastolic" placeholder="Diastolic" className="field" />
              </div>
            </fieldset>
            <div className="grid grid-cols-2 gap-4">
              {VITALS.map(({ name, label, unit, ...limits }) => (
                <div key={name}>
                  <label htmlFor={name} className="label">
                    {label} <span className="font-normal whitespace-nowrap text-ink-soft">({unit})</span>
                  </label>
                  <input {...bind(name)} type="number" required className="field" {...limits} />
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="sheet space-y-6">
          <h2>Condition</h2>

          <fieldset>
            <legend className="label">Select any that apply</legend>
            <div className="grid gap-2">
              {SIGNS.map(({ name, label }) => (
                <label key={name} className="choice">
                  <input type="checkbox" checked={form[name]} onChange={(e) => set(name, e.target.checked)} className="sr-only" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="label">Consciousness</legend>
            <div className="grid grid-cols-2 gap-2">
              {CONSCIOUSNESS.map(({ value, label }) => (
                <label key={value} className="choice">
                  <input
                    type="radio"
                    name="consciousness_level"
                    checked={form.consciousness_level === value}
                    onChange={() => set('consciousness_level', value)}
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="label">Pain</legend>
            <div className="grid grid-cols-6 gap-2">
              {Array.from({ length: 11 }, (_, n) => (
                <label key={n} className="choice">
                  <input
                    type="radio"
                    name="pain_scale"
                    checked={form.pain_scale === n}
                    onChange={() => set('pain_scale', n)}
                    className="sr-only"
                  />
                  {n}
                </label>
              ))}
            </div>
            <p className="mt-2 text-sm text-ink-soft">0 is no pain. 10 is the worst pain imaginable.</p>
          </fieldset>
        </section>
      </div>

      {error && <div ref={errorRef}><Notice onClose={() => setError('')}>{error}</Notice></div>}

      <button type="submit" disabled={submitting} className="btn btn-primary w-full sm:w-auto">
        {submitting ? 'Registering…' : 'Register patient'}
      </button>
    </form>
  )
}

export default PatientIntake
