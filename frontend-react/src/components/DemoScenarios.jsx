import { useState } from 'react'
import { Check } from 'lucide-react'
import { ESI, ESI_LEVELS } from '../lib/triage'
import { EsiTag } from './ui'

const Section = ({ title, children }) => (
  <section className="sheet">
    <h2 className="mb-4">{title}</h2>
    {children}
  </section>
)

const Facts = ({ items }) => (
  <dl className="divide-y divide-line">
    {items.map(([label, value]) => (
      <div key={label} className="flex items-baseline justify-between gap-4 py-2">
        <dt>{label}</dt>
        <dd className="text-right font-bold">{value}</dd>
      </div>
    ))}
  </dl>
)

const Checklist = ({ items }) => (
  <ul className="space-y-2">
    {items.map((item) => (
      <li key={item} className="flex gap-3">
        <Check size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
        {item}
      </li>
    ))}
  </ul>
)

const CASUALTIES = { 1: 5, 2: 10, 3: 15, 4: 15, 5: 5 }
const RESOURCES = [
  { name: 'Trauma bays', used: 5, total: 5 },
  { name: 'Operating rooms', used: 3, total: 4 },
  { name: 'ICU beds', used: 8, total: 10 },
  { name: 'General beds', used: 20, total: 35 },
  { name: 'Staff called in', used: 15, total: 20 },
]

const MassCasualty = () => (
  <div className="grid items-start gap-6 lg:grid-cols-2">
    <Section title="50 patients by urgency">
      <ul className="space-y-3">
        {ESI_LEVELS.map((level) => (
          <li key={level} className="grid grid-cols-[9rem_1fr_2rem] items-center gap-3">
            <EsiTag level={level} showName />
            <div className="h-4" aria-hidden="true">
              <div className={`h-full rounded-sm ${ESI[level].bar}`} style={{ width: `${(CASUALTIES[level] / 15) * 100}%` }} />
            </div>
            <span className="text-right font-bold">{CASUALTIES[level]}</span>
          </li>
        ))}
      </ul>
    </Section>
    <Section title="Triage speed">
      <Facts items={[['Time to triage everyone', '3.2 min'], ['Patients per minute', '15.6'], ['Time saved compared with manual triage', '85%']]} />
    </Section>
    <Section title="Resources in use">
      <ul className="space-y-4">
        {RESOURCES.map(({ name, used, total }) => (
          <li key={name}>
            <div className="mb-1 flex justify-between gap-4">
              <span>{name}</span>
              <span className="font-bold">{used} of {total}</span>
            </div>
            <div className="h-3 rounded-sm bg-ceil" aria-hidden="true">
              <div className="h-full rounded-sm bg-ink" style={{ width: `${(used / total) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Section>
    <Section title="Seen first">
      <ul className="divide-y divide-line">
        {[['P1001', 'Trauma'], ['P1002', 'Breathing difficulty'], ['P1008', 'Trauma'], ['P1017', 'Breathing difficulty'], ['P1021', 'Laceration']].map(
          ([id, complaint]) => (
            <li key={id} className="flex items-center gap-4 py-2">
              <EsiTag level={1} />
              <span className="font-semibold">{id}</span>
              <span>{complaint}</span>
            </li>
          )
        )}
      </ul>
    </Section>
  </div>
)

const PediatricEmergency = () => (
  <div className="grid items-start gap-6 lg:grid-cols-2">
    <Section title="Triage decision">
      <div className="flex items-center gap-4">
        <EsiTag level={1} large />
        <div>
          <div className="text-xl font-bold">{ESI[1].name}</div>
          <p>3-year-old with anaphylaxis. See immediately.</p>
        </div>
      </div>
      <div className="mt-4">
        <Facts items={[['Detection to alert', 'Under 5 seconds'], ['Team response', 'Under 30 seconds']]} />
      </div>
    </Section>
    <Section title="Actions taken">
      <Checklist items={['Pediatric team alerted', 'Epinephrine prepared', 'Resuscitation bay ready', 'Airway team on standby', 'Patient stabilized and moved to pediatric intensive care']} />
    </Section>
  </div>
)

const CrowdedDepartment = () => (
  <div className="grid items-start gap-6 lg:grid-cols-2">
    <Section title="Before and after">
      <table className="w-full">
        <thead>
          <tr className="border-b border-line text-left">
            <th scope="col" className="py-2 font-semibold">Measure</th>
            <th scope="col" className="py-2 text-right font-semibold">Before</th>
            <th scope="col" className="py-2 text-right font-semibold">After</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {[['Average wait', '95 min', '57 min'], ['Critical patient wait', '25 min', '8 min'], ['Patients seen per hour', '3.2', '5.1'], ['Satisfaction, out of 5', '2.8', '4.1']].map(
            ([measure, before, after]) => (
              <tr key={measure}>
                <th scope="row" className="py-2 text-left font-normal">{measure}</th>
                <td className="py-2 text-right text-ink-soft">{before}</td>
                <td className="py-2 text-right font-bold">{after}</td>
              </tr>
            )
          )}
        </tbody>
      </table>
    </Section>
    <Section title="Actions taken">
      <Checklist items={['18 patients moved to urgent care', '12 patients identified for discharge', 'Beds and equipment reassigned', 'Staff assignments rebalanced']} />
    </Section>
  </div>
)

const SCENARIOS = [
  {
    id: 'mass-casualty',
    title: 'Bus accident with 50 casualties',
    description: 'A highway bus accident sends 50 patients at once. See how they are sorted and where they go.',
    View: MassCasualty,
  },
  {
    id: 'pediatric-emergency',
    title: 'Child with a severe allergic reaction',
    description: 'A 3-year-old arrives in anaphylaxis and needs a team within seconds.',
    View: PediatricEmergency,
  },
  {
    id: 'overcrowded-er',
    title: 'Department at 120% capacity',
    description: '80 patients are waiting at peak hours. Compare waits before and after the queue is reordered.',
    View: CrowdedDepartment,
  },
]

const DemoScenarios = () => {
  const [activeId, setActiveId] = useState(SCENARIOS[0].id)
  const { title, description, View } = SCENARIOS.find((s) => s.id === activeId)

  return (
    <div className="space-y-6">
      <div>
        <h1>Demo scenarios</h1>
        <p className="mt-1 text-ink-soft">Example figures for presentations. Nothing here comes from your patient records.</p>
      </div>

      <div className="grid gap-2 md:grid-cols-3" role="group" aria-label="Choose a scenario">
        {SCENARIOS.map((scenario) => (
          <button
            key={scenario.id}
            type="button"
            aria-pressed={scenario.id === activeId}
            onClick={() => setActiveId(scenario.id)}
            className={`min-h-14 rounded-lg px-4 py-3 text-left font-semibold ${
              scenario.id === activeId ? 'bg-ink text-white' : 'bg-ceil-deep hover:bg-white'
            }`}
          >
            {scenario.title}
          </button>
        ))}
      </div>

      <div>
        <h2 className="sr-only">{title}</h2>
        <p className="max-w-prose">{description}</p>
      </div>
      <View />
    </div>
  )
}

export default DemoScenarios
