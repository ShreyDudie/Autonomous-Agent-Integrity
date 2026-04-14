import { Activity, RadioTower, Sparkles } from 'lucide-react'

import { AgentGrid } from '../components/AgentGrid'
import { EventLogs } from '../components/EventLogs'
import { NetworkCanvas } from '../components/NetworkCanvas'
import { PipelineStepper } from '../components/PipelineStepper'
import type { SynergyRuntimeState } from '../hooks/useSynergyRuntime'

interface NetworkPageProps {
  runtime: SynergyRuntimeState
}

export function NetworkPage({ runtime }: NetworkPageProps) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <MiniCard
          label="Hot Links"
          value={runtime.hotEdges.size.toString()}
          detail="currently propagating"
          icon={<Sparkles size={14} className="text-neonRed" />}
        />
        <MiniCard
          label="Quarantine Nodes"
          value={runtime.statusCounts.quarantined.toString()}
          detail="isolated agents"
          icon={<Activity size={14} className="text-neonAmber" />}
        />
        <MiniCard
          label="Telemetry Stream"
          value={runtime.running ? 'Live' : 'Standby'}
          detail="websocket heartbeat"
          icon={<RadioTower size={14} className="text-neonBlue" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-3">
          <AgentGrid agents={runtime.agents} />
        </div>

        <div className="space-y-4 xl:col-span-6">
          <NetworkCanvas agents={runtime.agents} edges={runtime.edges} hotEdges={runtime.hotEdges} />
          <EventLogs logs={runtime.logs} />
        </div>

        <div className="space-y-4 xl:col-span-3">
          <PipelineStepper steps={runtime.pipeline} activeStep={runtime.activeStep} />
          <section className="panel p-4">
            <header className="mb-3 flex items-center justify-between">
              <h2 className="panel-title">Propagation Snapshot</h2>
              <span className="text-[10px] uppercase tracking-[0.18em] text-slate-400">live</span>
            </header>

            <div className="space-y-3 text-sm">
              <Row label="Messages" value={runtime.eventStats.messages} tone="text-neonBlue" />
              <Row label="Taint Signals" value={runtime.eventStats.taintEvents} tone="text-neonRed" />
              <Row label="Drift Alerts" value={runtime.eventStats.driftEvents} tone="text-neonAmber" />
              <Row label="Canary Hits" value={runtime.eventStats.canaryEvents} tone="text-neonGreen" />
              <Row label="Blocked" value={runtime.eventStats.blockedActions} tone="text-neonBlue" />
              <Row label="Fairness Overrides" value={runtime.eventStats.fairnessAllows} tone="text-neonAmber" />
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

interface MiniCardProps {
  label: string
  value: string
  detail: string
  icon: React.ReactNode
}

function MiniCard({ label, value, detail, icon }: MiniCardProps) {
  return (
    <article className="stat-slab">
      <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-slate-500">
        <span>{label}</span>
        {icon}
      </div>
      <p className="font-cyber text-2xl text-slate-100">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{detail}</p>
    </article>
  )
}

interface RowProps {
  label: string
  value: number
  tone: string
}

function Row({ label, value, tone }: RowProps) {
  return (
    <div className="flex items-center justify-between rounded-md border border-slate-800 bg-slate-950/60 px-2 py-1.5">
      <span className="text-xs uppercase tracking-[0.16em] text-slate-500">{label}</span>
      <span className={`font-cyber text-sm ${tone}`}>{value}</span>
    </div>
  )
}
