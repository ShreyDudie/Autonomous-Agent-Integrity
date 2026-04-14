import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { Agent, MetricPoint } from '../types'

interface MetricsPanelProps {
  metrics: MetricPoint[]
  agents: Agent[]
}

const pieColors = ['#22c55e', '#f59e0b', '#f43f5e']

export function MetricsPanel({ metrics, agents }: MetricsPanelProps) {
  const healthy = agents.filter((a) => a.status === 'HEALTHY').length
  const flagged = agents.filter((a) => a.status === 'FLAGGED').length
  const quarantined = agents.filter((a) => a.status === 'QUARANTINED').length

  const pieData = [
    { name: 'Healthy', value: healthy },
    { name: 'Flagged', value: flagged },
    { name: 'Quarantined', value: quarantined },
  ]

  const riskBars = agents
    .map((a) => ({ name: a.name.replace('Agent-', 'A-'), risk: a.risk }))
    .sort((a, b) => b.risk - a.risk)

  return (
    <section className="panel mt-3 p-4">
      <header className="mb-4 flex items-center justify-between">
        <h2 className="panel-title">Risk Analytics</h2>
        <span className="rounded-full border border-neonAmber/40 bg-neonAmber/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-neonAmber">
          Multi-signal telemetry
        </span>
      </header>

      <div className="h-44 rounded-md border border-slate-800/70 bg-slate-950/35 p-2">
        <ResponsiveContainer>
          <LineChart data={metrics}>
            <CartesianGrid stroke="#1f2937" strokeDasharray="4 4" />
            <XAxis dataKey="tick" stroke="#64748b" fontSize={11} />
            <YAxis stroke="#64748b" fontSize={11} domain={[0, 1]} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="avgTrust" stroke="#38bdf8" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="avgRisk" stroke="#f43f5e" strokeWidth={2.4} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="h-40 rounded-md border border-slate-800/70 bg-slate-900/40 p-2">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={pieData} dataKey="value" outerRadius={58} label>
                {pieData.map((entry, index) => (
                  <Cell key={entry.name} fill={pieColors[index]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="h-40 rounded-md border border-slate-800/70 bg-slate-900/40 p-2">
          <ResponsiveContainer>
            <BarChart data={riskBars}>
              <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" />
              <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
              <YAxis stroke="#64748b" fontSize={10} domain={[0, 1]} />
              <Tooltip />
              <Bar dataKey="risk" fill="#f43f5e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  )
}
