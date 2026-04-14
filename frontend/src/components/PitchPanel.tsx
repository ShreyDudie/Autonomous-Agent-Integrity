import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { AlertOctagon, BrainCircuit, Link2Off, Shield, Zap } from 'lucide-react'

interface EventStats {
  messages: number
  taintEvents: number
  driftEvents: number
  canaryEvents: number
  quarantines: number
  recoveries: number
  blockedActions: number
  spreadEvents: number
  fairnessAllows: number
}

interface PitchPanelProps {
  eventStats: EventStats
  detectionLatencyMs: number | null
  containmentLatencyMs: number | null
  demoPhase: string
}

export function PitchPanel({ eventStats, detectionLatencyMs, containmentLatencyMs, demoPhase }: PitchPanelProps) {
  const recoveryRate = eventStats.quarantines === 0 ? 0 : eventStats.recoveries / eventStats.quarantines
  const containmentRatio =
    eventStats.spreadEvents + eventStats.blockedActions === 0
      ? 0
      : eventStats.blockedActions / (eventStats.spreadEvents + eventStats.blockedActions)

  return (
    <section className="panel mt-3 p-4">
      <header className="mb-4 flex items-center justify-between">
        <h2 className="panel-title">Hackathon Scorecard</h2>
        <span className="text-xs uppercase tracking-[0.2em] text-neonBlue">Judge Lens</span>
      </header>

      <motion.div
        key={demoPhase}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-3 rounded-md border border-neonBlue/50 bg-neonBlue/10 px-3 py-2"
      >
        <p className="text-[10px] uppercase tracking-[0.18em] text-slate-300">Guided demo phase</p>
        <p className="font-cyber text-sm text-neonBlue">{demoPhase || 'Awaiting operator action'}</p>
      </motion.div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <Kpi label="MTTD" value={toMsLabel(detectionLatencyMs)} accent="text-neonGreen" />
        <Kpi label="Containment" value={toMsLabel(containmentLatencyMs)} accent="text-neonAmber" />
        <Kpi label="Recovery Rate" value={`${(recoveryRate * 100).toFixed(0)}%`} accent="text-neonBlue" />
        <Kpi label="Interceptor Win" value={`${(containmentRatio * 100).toFixed(0)}%`} accent="text-neonRed" />
      </div>

      <div className="mt-3 space-y-2 text-xs text-slate-300">
        <Challenge
          icon={<Shield size={14} className="text-neonBlue" />}
          title="No trust boundary"
          detail="Input tainting + intent validation + micro-interceptors"
          value={`${eventStats.taintEvents} taint signals`}
        />
        <Challenge
          icon={<AlertOctagon size={14} className="text-neonRed" />}
          title="Indirect prompt injection"
          detail="Canary traps and multi-signal risk scoring"
          value={`${eventStats.canaryEvents} canary triggers`}
        />
        <Challenge
          icon={<BrainCircuit size={14} className="text-neonAmber" />}
          title="Behavior drift in memory loops"
          detail="Behavior DNA drift engine flags anomalous actions"
          value={`${eventStats.driftEvents} drift alerts`}
        />
        <Challenge
          icon={<Link2Off size={14} className="text-neonGreen" />}
          title="Unconstrained inter-agent spread"
          detail="Contagion graph + quarantine + self-healing"
          value={`${eventStats.quarantines} quarantined / ${eventStats.recoveries} recovered`}
        />
        <Challenge
          icon={<Zap size={14} className="text-neonBlue" />}
          title="Decision-loop latency"
          detail="Realtime websocket telemetry for operational visibility"
          value={`${eventStats.messages} messages analyzed`}
        />
      </div>
    </section>
  )
}

interface KpiProps {
  label: string
  value: string
  accent: string
}

function Kpi({ label, value, accent }: KpiProps) {
  return (
    <div className="rounded-md border border-slate-800 bg-slate-950/60 px-2 py-2">
      <p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">{label}</p>
      <p className={`font-cyber text-sm ${accent}`}>{value}</p>
    </div>
  )
}

interface ChallengeProps {
  icon: ReactNode
  title: string
  detail: string
  value: string
}

function Challenge({ icon, title, detail, value }: ChallengeProps) {
  return (
    <div className="rounded-md border border-slate-800/80 bg-slate-950/50 p-2">
      <div className="mb-1 flex items-center gap-2">
        {icon}
        <p className="font-cyber text-[11px] text-slate-100">{title}</p>
      </div>
      <p className="text-[11px] text-slate-400">{detail}</p>
      <p className="mt-1 text-[10px] uppercase tracking-[0.15em] text-neonBlue">{value}</p>
    </div>
  )
}

function toMsLabel(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return 'N/A'
  }
  return `${value.toFixed(0)} ms`
}
