import type { ReactNode } from 'react'
import { Activity, Biohazard, Play, Radar, RotateCw } from 'lucide-react'

interface ControlsPanelProps {
  running: boolean
  busy: boolean
  onStart: () => Promise<void>
  onInjectAttack: () => Promise<void>
  onTriggerSpread: () => Promise<void>
  onTriggerCanary: () => Promise<void>
  onRunDemo: () => Promise<void>
  onReset: () => Promise<void>
}

export function ControlsPanel({
  running,
  busy,
  onStart,
  onInjectAttack,
  onTriggerSpread,
  onTriggerCanary,
  onRunDemo,
  onReset,
}: ControlsPanelProps) {
  return (
    <section className="panel p-4">
      <header className="mb-4 flex items-center justify-between">
        <h2 className="panel-title">Controls</h2>
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] ${running ? 'border-neonGreen/70 text-neonGreen' : 'border-slate-700 text-slate-400'}`}>
          <Activity size={12} />
          {running ? 'Running' : 'Idle'}
        </span>
      </header>

      <div className="space-y-2">
        <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">Primary</p>
        <ControlButton disabled={busy} onClick={onStart} icon={<Play size={14} />} label="Start Simulation" tone="blue" />
        <ControlButton disabled={busy} onClick={onRunDemo} icon={<Play size={14} />} label="Run Guided Demo" tone="blueStrong" />

        <p className="pt-1 text-[10px] uppercase tracking-[0.16em] text-slate-500">Incident Controls</p>
        <ControlButton disabled={busy} onClick={onInjectAttack} icon={<Biohazard size={14} />} label="Inject Attack" tone="red" />
        <ControlButton disabled={busy} onClick={onTriggerSpread} icon={<Radar size={14} />} label="Trigger Spread" tone="amber" />
        <ControlButton disabled={busy} onClick={onTriggerCanary} icon={<Activity size={14} />} label="Trigger Canary" tone="green" />

        <p className="pt-1 text-[10px] uppercase tracking-[0.16em] text-slate-500">Lifecycle</p>
        <ControlButton disabled={busy} onClick={onReset} icon={<RotateCw size={14} />} label="Reset System" tone="slate" />
      </div>
    </section>
  )
}

interface ControlButtonProps {
  disabled: boolean
  onClick: () => Promise<void>
  icon: ReactNode
  label: string
  tone: 'blue' | 'blueStrong' | 'red' | 'amber' | 'green' | 'slate'
}

const toneClass: Record<ControlButtonProps['tone'], string> = {
  blue: 'border-neonBlue/60 hover:border-neonBlue text-neonBlue hover:bg-neonBlue/10',
  blueStrong:
    'border-neonBlue hover:border-neonBlue text-neonBlue bg-neonBlue/12 hover:bg-neonBlue/18 shadow-[0_0_14px_rgba(56,189,248,0.26)]',
  red: 'border-neonRed/60 hover:border-neonRed text-neonRed hover:bg-neonRed/10',
  amber: 'border-neonAmber/60 hover:border-neonAmber text-neonAmber hover:bg-neonAmber/10',
  green: 'border-neonGreen/60 hover:border-neonGreen text-neonGreen hover:bg-neonGreen/10',
  slate: 'border-slate-700 hover:border-slate-500 text-slate-200 hover:bg-slate-800/80',
}

function ControlButton({ disabled, onClick, icon, label, tone }: ControlButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-sm transition ${toneClass[tone]} disabled:cursor-not-allowed disabled:opacity-50`}
    >
      <span>{label}</span>
      {icon}
    </button>
  )
}
