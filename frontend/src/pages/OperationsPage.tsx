import { CheckCircle2, Clock4, Radar } from 'lucide-react'

import { ControlsPanel } from '../components/ControlsPanel'
import { EventLogs } from '../components/EventLogs'
import { PipelineStepper } from '../components/PipelineStepper'
import type { SynergyRuntimeState } from '../hooks/useSynergyRuntime'

interface OperationsPageProps {
  runtime: SynergyRuntimeState
}

const runbook = [
  {
    title: 'Warm Start',
    detail: 'Start simulation and verify websocket heartbeat before triggering incidents.',
  },
  {
    title: 'Inject and Observe',
    detail: 'Introduce prompt attack, then validate taint and canary correlation.',
  },
  {
    title: 'Contain and Recover',
    detail: 'Trigger spread, confirm quarantine, and monitor self-healing completion.',
  },
]

export function OperationsPage({ runtime }: OperationsPageProps) {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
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

        <section className="panel p-4">
          <header className="mb-4 flex items-center justify-between">
            <h2 className="panel-title">Operator Runbook</h2>
            <span className="rounded-full border border-neonGreen/50 bg-neonGreen/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] text-neonGreen">
              guided
            </span>
          </header>

          <div className="space-y-3">
            {runbook.map((step, index) => (
              <article key={step.title} className="rounded-md border border-slate-800 bg-slate-950/60 p-3">
                <div className="mb-1 flex items-center justify-between">
                  <p className="font-cyber text-sm text-slate-100">
                    {index + 1}. {step.title}
                  </p>
                  <CheckCircle2 size={14} className="text-neonGreen" />
                </div>
                <p className="text-xs text-slate-400">{step.detail}</p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <div className="space-y-4 xl:col-span-8">
        <div className="grid gap-3 sm:grid-cols-3">
          <OpsStat
            icon={<Clock4 size={14} className="text-neonAmber" />}
            label="Detection"
            value={formatMs(runtime.detectionLatencyMs)}
          />
          <OpsStat
            icon={<Radar size={14} className="text-neonBlue" />}
            label="Containment"
            value={formatMs(runtime.containmentLatencyMs)}
          />
          <OpsStat
            icon={<CheckCircle2 size={14} className="text-neonGreen" />}
            label="Recoveries"
            value={runtime.eventStats.recoveries.toString()}
          />
        </div>

        <PipelineStepper steps={runtime.pipeline} activeStep={runtime.activeStep} />
        <EventLogs logs={runtime.logs} />
      </div>
    </div>
  )
}

interface OpsStatProps {
  icon: React.ReactNode
  label: string
  value: string
}

function OpsStat({ icon, label, value }: OpsStatProps) {
  return (
    <article className="stat-slab">
      <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-slate-500">
        <span>{label}</span>
        {icon}
      </div>
      <p className="font-cyber text-2xl text-slate-100">{value}</p>
    </article>
  )
}

function formatMs(value: number | null): string {
  if (value === null) {
    return 'N/A'
  }
  return `${value.toFixed(0)} ms`
}
