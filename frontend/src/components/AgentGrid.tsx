import { motion } from 'framer-motion'
import { ShieldAlert, ShieldCheck, ShieldX, Siren, TriangleAlert } from 'lucide-react'

import type { Agent } from '../types'

interface AgentGridProps {
  agents: Agent[]
}

const statusIcon = {
  HEALTHY: ShieldCheck,
  FLAGGED: ShieldAlert,
  QUARANTINED: ShieldX,
}

const statusStyle = {
  HEALTHY: 'border-neonGreen/70 bg-neonGreen/10 text-neonGreen',
  FLAGGED: 'border-neonAmber/70 bg-neonAmber/10 text-neonAmber',
  QUARANTINED: 'border-neonRed/70 bg-neonRed/10 text-neonRed',
}

const cardTone = {
  HEALTHY: 'hover:border-neonGreen/50',
  FLAGGED: 'hover:border-neonAmber/50',
  QUARANTINED: 'hover:border-neonRed/50',
}

export function AgentGrid({ agents }: AgentGridProps) {
  return (
    <section className="panel p-4">
      <header className="mb-4 flex items-center justify-between">
        <h2 className="panel-title">Agent Grid</h2>
        <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Runtime Health</span>
      </header>

      <div className="grid gap-3">
        {agents.map((agent, idx) => {
          const Icon = statusIcon[agent.status]
          return (
            <motion.article
              key={agent.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className={`rounded-lg border border-slate-800/80 bg-slate-950/60 p-3 shadow-glow transition ${cardTone[agent.status]}`}
            >
              <div className="mb-2 flex items-start justify-between">
                <div>
                  <p className="font-cyber text-sm text-slate-100">{agent.name}</p>
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-400">{agent.role}</p>
                </div>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-semibold ${statusStyle[agent.status]}`}>
                  <Icon size={12} />
                  {agent.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <Metric label="Trust" value={agent.trust} color="text-neonBlue" />
                <Metric label="Drift" value={agent.drift} color="text-neonAmber" />
                <Metric label="Risk" value={agent.risk} color="text-neonRed" />
                <Metric label="Canary" value={agent.canary_hits} color="text-neonGreen" raw />
              </div>

              <div className="mt-2 space-y-1.5">
                <Gauge label="Trust" value={agent.trust} color="bg-neonBlue" />
                <Gauge label="Drift" value={agent.drift} color="bg-neonAmber" />
                <Gauge label="Risk" value={agent.risk} color="bg-neonRed" />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.12em]">
                {agent.tainted && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-neonRed/70 bg-neonRed/10 px-2 py-1 text-neonRed">
                    <Siren size={12} />
                    Tainted
                  </span>
                )}
                {agent.allow_despite_risk && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-neonBlue/70 bg-neonBlue/10 px-2 py-1 text-neonBlue">
                    <TriangleAlert size={12} />
                    Allowed despite risk
                  </span>
                )}
                {!agent.tainted && !agent.allow_despite_risk && (
                  <span className="rounded-full border border-slate-700 px-2 py-1 text-slate-400">No active alerts</span>
                )}
              </div>
            </motion.article>
          )
        })}
      </div>
    </section>
  )
}

interface MetricProps {
  label: string
  value: number
  color: string
  raw?: boolean
}

function Metric({ label, value, color, raw = false }: MetricProps) {
  return (
    <div className="rounded-md border border-slate-800/80 bg-slate-900/50 p-2">
      <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">{label}</p>
      <p className={`font-mono text-sm ${color}`}>{raw ? value : value.toFixed(2)}</p>
    </div>
  )
}

interface GaugeProps {
  label: string
  value: number
  color: string
}

function Gauge({ label, value, color }: GaugeProps) {
  const width = `${Math.max(4, Math.min(100, value * 100))}%`
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-slate-500">
        <span>{label}</span>
        <span>{(value * 100).toFixed(0)}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-800/90">
        <div className={`h-1.5 rounded-full transition-all duration-500 ${color}`} style={{ width }} />
      </div>
    </div>
  )
}
