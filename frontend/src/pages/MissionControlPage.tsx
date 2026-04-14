import { motion } from 'framer-motion'
import { ArrowRightLeft, Shield, Timer } from 'lucide-react'

import { ControlsPanel } from '../components/ControlsPanel'
import { PipelineStepper } from '../components/PipelineStepper'
import { PitchPanel } from '../components/PitchPanel'
import type { SynergyRuntimeState } from '../hooks/useSynergyRuntime'

interface MissionControlPageProps {
  runtime: SynergyRuntimeState
}

export function MissionControlPage({ runtime }: MissionControlPageProps) {
  const recentSignals = [...runtime.logs].slice(-5).reverse()

  const summaryCards = [
    {
      label: 'Messages Observed',
      value: formatWhole(runtime.eventStats.messages),
      detail: `${runtime.eventStats.spreadEvents} spread events detected`,
      tone: 'text-neonBlue',
      icon: ArrowRightLeft,
    },
    {
      label: 'Interceptors Blocked',
      value: formatWhole(runtime.eventStats.blockedActions),
      detail: `${runtime.eventStats.fairnessAllows} fairness overrides`,
      tone: 'text-neonGreen',
      icon: Shield,
    },
    {
      label: 'MTTD',
      value: formatMs(runtime.detectionLatencyMs),
      detail: 'first prompt-injection detection',
      tone: 'text-neonAmber',
      icon: Timer,
    },
    {
      label: 'Containment',
      value: formatMs(runtime.containmentLatencyMs),
      detail: `${runtime.eventStats.quarantines} quarantine events`,
      tone: 'text-neonRed',
      icon: Timer,
    },
  ]

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon
          return (
            <article key={card.label} className="stat-slab">
              <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-slate-400">
                <span>{card.label}</span>
                <Icon size={14} className={card.tone} />
              </div>
              <p className={`font-cyber text-2xl ${card.tone}`}>{card.value}</p>
              <p className="mt-1 text-xs text-slate-400">{card.detail}</p>
            </article>
          )
        })}
      </div>

      <PipelineStepper steps={runtime.pipeline} activeStep={runtime.activeStep} />

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-4">
          <ControlsPanel
            running={runtime.running}
            busy={runtime.busy}
            onStart={() => runtime.runControl('start')}
            onInjectAttack={() => runtime.runControl('inject-attack')}
            onTriggerSpread={() => runtime.runControl('trigger-spread')}
            onTriggerCanary={() => runtime.runControl('trigger-canary')}
            onRunDemo={() => runtime.runControl('run-demo')}
            onReset={() => runtime.runControl('reset')}
          />
        </div>

        <div className="xl:col-span-4">
          <PitchPanel
            eventStats={runtime.eventStats}
            detectionLatencyMs={runtime.detectionLatencyMs}
            containmentLatencyMs={runtime.containmentLatencyMs}
            demoPhase={runtime.demoPhase}
          />
        </div>

        <section className="panel xl:col-span-4 p-4">
          <header className="mb-4 flex items-center justify-between">
            <h2 className="panel-title">Signal Timeline</h2>
            <span className="rounded-full border border-neonBlue/50 bg-neonBlue/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.18em] text-neonBlue">
              last 5 events
            </span>
          </header>

          <div className="space-y-2">
            {recentSignals.length === 0 ? (
              <p className="rounded-md border border-slate-800 bg-slate-950/50 px-3 py-2 text-sm text-slate-400">
                Waiting for runtime telemetry.
              </p>
            ) : (
              recentSignals.map((log) => (
                <motion.article
                  key={log.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-md border border-slate-800/90 bg-slate-950/65 px-3 py-2"
                >
                  <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">
                    {new Date(log.timestamp * 1000).toLocaleTimeString()}
                  </p>
                  <p className="mt-1 text-xs text-slate-200">{log.text}</p>
                </motion.article>
              ))
            )}
          </div>

          <div className="mt-4 space-y-2">
            <SignalBar label="Average Trust" value={runtime.avgTrust} tone="bg-neonBlue" />
            <SignalBar label="Average Risk" value={runtime.avgRisk} tone="bg-neonRed" />
          </div>
        </section>
      </div>
    </div>
  )
}

interface SignalBarProps {
  label: string
  value: number
  tone: string
}

function SignalBar({ label, value, tone }: SignalBarProps) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-slate-500">
        <span>{label}</span>
        <span>{(value * 100).toFixed(0)}%</span>
      </div>
      <div className="h-2 rounded-full bg-slate-800/90">
        <div className={`h-2 rounded-full ${tone}`} style={{ width: `${Math.max(4, Math.min(100, value * 100))}%` }} />
      </div>
    </div>
  )
}

function formatWhole(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

function formatMs(value: number | null): string {
  if (value === null) {
    return 'N/A'
  }
  return `${value.toFixed(0)} ms`
}
