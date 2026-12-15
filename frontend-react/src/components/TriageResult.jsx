import { ESI, targetText } from '../lib/triage'
import { EsiTag } from './ui'

// Shown after a patient is registered, by form or by voice. Children are the follow-up actions.
const TriageResult = ({ patient, children }) => {
  const level = ESI[patient.esi_level]

  return (
    <div className="max-w-2xl space-y-6" role="status">
      <h1>{patient.name || 'Patient'} is registered</h1>
      <section className="sheet">
        {level ? (
          <>
            <div className="flex items-center gap-4">
              <EsiTag level={patient.esi_level} large />
              <div>
                <h2>{level.name}</h2>
                <p>{level.meaning}. {targetText(patient.esi_level)}.</p>
              </div>
            </div>
            <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-3 border-t border-line pt-4">
              {patient.queue_position != null && (
                <div>
                  <dt className="text-ink-soft">Place in queue</dt>
                  <dd className="text-xl font-bold">{patient.queue_position}</dd>
                </div>
              )}
              {patient.ai_confidence != null && (
                <div>
                  <dt className="text-ink-soft">AI confidence</dt>
                  <dd className="text-xl font-bold">{Math.round(patient.ai_confidence * 100)}%</dd>
                </div>
              )}
            </dl>
            <p className="mt-4 text-ink-soft">The level is an AI suggestion. Confirm it with your own assessment.</p>
          </>
        ) : (
          <p>No urgency level was assigned. Assess this patient yourself.</p>
        )}
      </section>
      <div className="flex flex-wrap gap-3">{children}</div>
    </div>
  )
}

export default TriageResult
