import { AnimatePresence, motion } from 'framer-motion'
import { Activity, BarChart3, Compass, Network, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { NavLinkRenderProps } from 'react-router-dom'
import 'reactflow/dist/style.css'

import { useSynergyRuntime } from './hooks/useSynergyRuntime'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { MissionControlPage } from './pages/MissionControlPage'
import { NetworkPage } from './pages/NetworkPage'
import { OperationsPage } from './pages/OperationsPage'

interface NavItem {
  to: string
  label: string
  hint: string
  icon: LucideIcon
}

const navItems: NavItem[] = [
  {
    to: '/',
    label: 'Mission',
    hint: 'overview',
    icon: Compass,
  },
  {
    to: '/network',
    label: 'Network',
    hint: 'live graph',
    icon: Network,
  },
  {
    to: '/analytics',
    label: 'Analytics',
    hint: 'risk metrics',
    icon: BarChart3,
  },
  {
    to: '/operations',
    label: 'Operations',
    hint: 'command playbook',
    icon: Wrench,
  },
]

const viewMeta: Record<string, { title: string; subtitle: string }> = {
  '/': {
    title: 'Mission Control',
    subtitle: 'Launch, inject, and monitor end-to-end integrity defenses from one control surface.',
  },
  '/network': {
    title: 'Network Observatory',
    subtitle: 'Track taint propagation, quarantine pivots, and link-level spread in real time.',
  },
  '/analytics': {
    title: 'Analytics Lab',
    subtitle: 'Inspect risk fusion telemetry, trend lines, and containment performance metrics.',
  },
  '/operations': {
    title: 'Operations Deck',
    subtitle: 'Drive the incident runbook and evaluate runtime response latency as events unfold.',
  },
}

function App() {
  const runtime = useSynergyRuntime()
  const location = useLocation()
  const activeView = viewMeta[location.pathname] ?? viewMeta['/']

  return (
    <div className="app-shell page-shell relative min-h-screen px-4 py-5 text-slate-100 lg:px-8">
      <div className="ambient-orb ambient-orb-left" />
      <div className="ambient-orb ambient-orb-right" />

      <motion.header
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        className="hero-panel"
      >
        <div className="max-w-3xl">
          <p className="font-terminal text-xs uppercase tracking-[0.35em] text-neonBlue/90">SYNERGY Platform</p>
          <h1 className="mt-3 font-cyber text-3xl leading-tight text-slate-50 lg:text-4xl">
            Autonomous Agent Runtime Command Deck
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-slate-300 lg:text-base">
            A multi-room incident cockpit for validating taint interception, drift detection, canary routing, and
            adaptive quarantine in one continuous simulation.
          </p>

          <div className="mt-4 flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.16em] text-slate-300">
            <span className="rounded-full border border-neonBlue/50 bg-neonBlue/10 px-3 py-1">No Trust Boundary</span>
            <span className="rounded-full border border-neonAmber/50 bg-neonAmber/10 px-3 py-1">Realtime Interceptors</span>
            <span className="rounded-full border border-neonGreen/50 bg-neonGreen/10 px-3 py-1">Self-Healing Loop</span>
          </div>
        </div>

        <div className="w-full max-w-md space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <StatusCard label="Healthy" value={runtime.statusCounts.healthy} tone="text-neonGreen" />
            <StatusCard label="Flagged" value={runtime.statusCounts.flagged} tone="text-neonAmber" />
            <StatusCard label="Quarantine" value={runtime.statusCounts.quarantined} tone="text-neonRed" />
          </div>

          <div className="rounded-xl border border-slate-700/70 bg-slate-950/70 p-3">
            <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-slate-400">
              <span>Threat Posture</span>
              <span className={runtime.threatPosture.textClass}>{runtime.threatPosture.label}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-800">
              <div
                className={`h-2 rounded-full transition-all duration-700 ${runtime.threatPosture.meterClass}`}
                style={{ width: runtime.threatPosture.meterWidth }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-700/70 bg-slate-950/70 px-3 py-2">
            <p className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-slate-400">
              <Activity size={12} className={runtime.running ? 'text-neonGreen' : 'text-neonAmber'} />
              Runtime State
            </p>
            <p className="mt-1 font-cyber text-base text-slate-100">
              {runtime.running ? 'Simulation running' : 'Awaiting operator command'}
            </p>
          </div>
        </div>
      </motion.header>

      <section className="mt-4 rounded-2xl border border-slate-800/85 bg-slate-950/55 p-4 shadow-[0_16px_40px_rgba(2,6,23,0.45)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500">Current View</p>
            <h2 className="mt-1 font-cyber text-2xl text-slate-100">{activeView.title}</h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-400">{activeView.subtitle}</p>
          </div>

          <nav className="route-nav">
            {navItems.map((item) => (
              <RouteLink key={item.to} item={item} />
            ))}
          </nav>
        </div>
      </section>

      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.22 }}
          className="mt-4"
        >
          <Routes location={location}>
            <Route path="/" element={<MissionControlPage runtime={runtime} />} />
            <Route path="/network" element={<NetworkPage runtime={runtime} />} />
            <Route path="/analytics" element={<AnalyticsPage runtime={runtime} />} />
            <Route path="/operations" element={<OperationsPage runtime={runtime} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
    </div>
  )
}

interface RouteLinkProps {
  item: NavItem
}

function RouteLink({ item }: RouteLinkProps) {
  const Icon = item.icon

  return (
    <NavLink
      to={item.to}
      className={({ isActive }: NavLinkRenderProps) =>
        `nav-link ${
          isActive
            ? 'border-neonBlue/80 bg-neonBlue/15 text-neonBlue shadow-[0_0_18px_rgba(56,189,248,0.22)]'
            : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-slate-100'
        }`
      }
      end={item.to === '/'}
    >
      <Icon size={14} />
      <div>
        <p className="font-cyber text-xs uppercase tracking-[0.14em]">{item.label}</p>
        <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">{item.hint}</p>
      </div>
    </NavLink>
  )
}

interface StatusCardProps {
  label: string
  value: number
  tone: string
}

function StatusCard({ label, value, tone }: StatusCardProps) {
  return (
    <article className="rounded-lg border border-slate-800/85 bg-slate-950/70 px-3 py-2">
      <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">{label}</p>
      <p className={`font-cyber text-lg ${tone}`}>{value}</p>
    </article>
  )
}

export default App
