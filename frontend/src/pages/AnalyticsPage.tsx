import { BarChart3, ShieldCheck, TriangleAlert } from 'lucide-react'

import { MetricsPanel } from '../components/MetricsPanel'
import { PitchPanel } from '../components/PitchPanel'
import type { SynergyRuntimeState } from '../hooks/useSynergyRuntime'

interface AnalyticsPageProps {
  runtime: SynergyRuntimeState
}

export function AnalyticsPage({ runtime }: AnalyticsPageProps) {
  const recoveryRate = runtime.eventStats.quarantines === 0 ? 0 : runtime.eventStats.recoveries / runtime.eventStats.quarantines
  const interceptorWinRate =
    runtime.eventStats.blockedActions + runtime.eventStats.spreadEvents === 0
      ? 0
      : runtime.eventStats.blockedActions / (runtime.eventStats.blockedActions + runtime.eventStats.spreadEvents)

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <TopStat
          label="Average Trust"
          value={`${(runtime.avgTrust * 100).toFixed(0)}%`}
          detail="agent confidence level"
          tone="text-neonBlue"
          icon={<ShieldCheck size={14} className="text-neonBlue" />}
        />
        <TopStat
          label="Average Risk"
          value={`${(runtime.avgRisk * 100).toFixed(0)}%`}
          detail="risk fusion score"
          tone="text-neonRed"
          icon={<TriangleAlert size={14} className="text-neonRed" />}
        />
        <TopStat
          label="Recovery Rate"
          value={`${(recoveryRate * 100).toFixed(0)}%`}
          detail="quarantine -> recovered"
          tone="text-neonGreen"
          icon={<ShieldCheck size={14} className="text-neonGreen" />}
        />
        <TopStat
          label="Interceptor Win"
          value={`${(interceptorWinRate * 100).toFixed(0)}%`}
          detail="blocked vs spread"
          tone="text-neonAmber"
          icon={<BarChart3 size={14} className="text-neonAmber" />}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <MetricsPanel metrics={runtime.metrics} agents={runtime.agents} />
        </div>

        <div className="space-y-4 xl:col-span-4">
          <PitchPanel
            eventStats={runtime.eventStats}
            detectionLatencyMs={runtime.detectionLatencyMs}
            containmentLatencyMs={runtime.containmentLatencyMs}
            demoPhase={runtime.demoPhase}
          />

          <section className="panel p-4">
            <header className="mb-3 flex items-center justify-between">
              <h2 className="panel-title">Incident Mix</h2>
              <span className="rounded-full border border-neonAmber/50 bg-neonAmber/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.18em] text-neonAmber">
                weighted
              </span>
            </header>

            <div className="space-y-3">
              <GaugeRow label="Prompt Taint" value={runtime.eventStats.taintEvents} total={runtime.eventStats.messages} tone="bg-neonRed" />
              <GaugeRow label="Behavior Drift" value={runtime.eventStats.driftEvents} total={runtime.eventStats.messages} tone="bg-neonAmber" />
              <GaugeRow label="Canary Triggers" value={runtime.eventStats.canaryEvents} total={runtime.eventStats.messages} tone="bg-neonGreen" />
              <GaugeRow label="Fairness Overrides" value={runtime.eventStats.fairnessAllows} total={runtime.eventStats.messages} tone="bg-neonBlue" />
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

interface TopStatProps {
  label: string
  value: string
  detail: string
  tone: string
  icon: React.ReactNode
}

function TopStat({ label, value, detail, tone, icon }: TopStatProps) {
  return (
    <article className="stat-slab">
      <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-slate-500">
        <span>{label}</span>
        {icon}
      </div>
      <p className={`font-cyber text-2xl ${tone}`}>{value}</p>
      <p className="mt-1 text-xs text-slate-400">{detail}</p>
    </article>
  )
}

interface GaugeRowProps {
  label: string
  value: number
  total: number
  tone: string
}

function GaugeRow({ label, value, total, tone }: GaugeRowProps) {
  const percentage = total === 0 ? 0 : Math.min(100, (value / total) * 100)

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <div className="h-2 rounded-full bg-slate-800/90">
        <div className={`h-2 rounded-full transition-all ${tone}`} style={{ width: `${Math.max(4, percentage)}%` }} />
      </div>
    </div>
  )
}
