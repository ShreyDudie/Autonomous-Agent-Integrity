import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import 'reactflow/dist/style.css'

import { AgentGrid } from './components/AgentGrid'
import { ControlsPanel } from './components/ControlsPanel'
import { EventLogs } from './components/EventLogs'
import { MetricsPanel } from './components/MetricsPanel'
import { NetworkCanvas } from './components/NetworkCanvas'
import { PipelineStepper } from './components/PipelineStepper'
import { PitchPanel } from './components/PitchPanel'
import { triggerControl, WS_URL } from './lib/api'
import type {
  Agent,
  LinkEdge,
  LogEntry,
  MessageSentEvent,
  MetricPoint,
  RiskUpdatedEvent,
  SnapshotPayload,
} from './types'

const fallbackPipeline = [
  'Input Taint Tagging',
  'Continuous Interception',
  'Behavior Drift Detection',
  'Canary Validation',
  'Contagion Monitoring',
  'Intent Simulation',
  'Risk Scoring',
  'Adaptive Decision',
  'Sandbox Execution',
  'Quarantine',
  'Self-Healing',
]

const eventToStage: Record<string, number> = {
  taint_detected: 0,
  drift_detected: 2,
  canary_triggered: 3,
  message_sent: 4,
  risk_updated: 6,
  agent_quarantined: 9,
  agent_recovered: 10,
}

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

const initialEventStats: EventStats = {
  messages: 0,
  taintEvents: 0,
  driftEvents: 0,
  canaryEvents: 0,
  quarantines: 0,
  recoveries: 0,
  blockedActions: 0,
  spreadEvents: 0,
  fairnessAllows: 0,
}

function App() {
  const [agents, setAgents] = useState<Agent[]>([])
  const [edges, setEdges] = useState<LinkEdge[]>([])
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [metrics, setMetrics] = useState<MetricPoint[]>([])
  const [pipeline, setPipeline] = useState<string[]>(fallbackPipeline)
  const [activeStep, setActiveStep] = useState(0)
  const [running, setRunning] = useState(false)
  const [busy, setBusy] = useState(false)
  const [hotEdges, setHotEdges] = useState<Set<string>>(new Set())
  const [eventStats, setEventStats] = useState<EventStats>(initialEventStats)
  const [demoPhase, setDemoPhase] = useState('Manual operation mode')
  const [detectionLatencyMs, setDetectionLatencyMs] = useState<number | null>(null)
  const [containmentLatencyMs, setContainmentLatencyMs] = useState<number | null>(null)
  const tickRef = useRef(0)
  const attackStartedAtRef = useRef<number | null>(null)
  const detectionLatencyRef = useRef<number | null>(null)
  const containmentLatencyRef = useRef<number | null>(null)

  const markFirstDetection = (eventTime: number) => {
    if (attackStartedAtRef.current === null || detectionLatencyRef.current !== null) {
      return
    }
    const value = Math.max(0, (eventTime - attackStartedAtRef.current) * 1000)
    detectionLatencyRef.current = value
    setDetectionLatencyMs(value)
  }

  const appendLog = (entry: Omit<LogEntry, 'id'>) => {
    setLogs((prev) => {
      const next: LogEntry = {
        ...entry,
        id: prev.length === 0 ? 1 : prev[prev.length - 1].id + 1,
      }
      return [...prev.slice(-179), next]
    })
  }

  const updateAgent = (updatedAgent: Agent) => {
    setAgents((prev) => {
      const found = prev.find((agent) => agent.id === updatedAgent.id)
      if (!found) {
        return [...prev, updatedAgent]
      }
      return prev.map((agent) => (agent.id === updatedAgent.id ? updatedAgent : agent))
    })
  }

  useEffect(() => {
    const socket = new WebSocket(WS_URL)

    socket.onopen = () => {
      appendLog({
        level: 'success',
        text: 'Connected to SYNERGY runtime stream.',
        timestamp: Date.now() / 1000,
      })
      socket.send('sync')
    }

    socket.onmessage = (event) => {
      const payload = JSON.parse(event.data) as Record<string, unknown>
      const type = String(payload.type ?? '')

      if (type in eventToStage) {
        setActiveStep(eventToStage[type])
      }

      if (type === 'snapshot') {
        const snapshot = payload as unknown as SnapshotPayload
        setAgents(snapshot.agents)
        setEdges(snapshot.edges)
        setPipeline(snapshot.pipeline)
        setRunning(snapshot.running)
        return
      }

      if (type === 'system_state') {
        setRunning(Boolean(payload.running))
        return
      }

      if (type === 'agent_update') {
        updateAgent(payload.agent as Agent)
        return
      }

      if (type === 'message_sent') {
        const msg = payload as unknown as MessageSentEvent
        const eventTime = Number(payload.timestamp ?? Date.now() / 1000)
        const edgeId = `${msg.source}->${msg.target}`
        setEventStats((prev) => ({
          ...prev,
          messages: prev.messages + 1,
          blockedActions: prev.blockedActions + (msg.blocked ? 1 : 0),
          spreadEvents: prev.spreadEvents + (msg.spread ? 1 : 0),
        }))
        if (msg.tainted || msg.spread) {
          setHotEdges((prev) => new Set(prev).add(edgeId))
          setTimeout(() => {
            setHotEdges((prev) => {
              const next = new Set(prev)
              next.delete(edgeId)
              return next
            })
          }, 2200)
        }
        markFirstDetection(eventTime)
        return
      }

      if (type === 'taint_detected') {
        const eventTime = Number(payload.timestamp ?? Date.now() / 1000)
        setEventStats((prev) => ({ ...prev, taintEvents: prev.taintEvents + 1 }))
        if (String(payload.source ?? '') === 'prompt_injection' && attackStartedAtRef.current === null) {
          attackStartedAtRef.current = eventTime
        }
        markFirstDetection(eventTime)
        return
      }

      if (type === 'drift_detected') {
        const eventTime = Number(payload.timestamp ?? Date.now() / 1000)
        setEventStats((prev) => ({ ...prev, driftEvents: prev.driftEvents + 1 }))
        markFirstDetection(eventTime)
        return
      }

      if (type === 'canary_triggered') {
        const eventTime = Number(payload.timestamp ?? Date.now() / 1000)
        setEventStats((prev) => ({ ...prev, canaryEvents: prev.canaryEvents + 1 }))
        markFirstDetection(eventTime)
        return
      }

      if (type === 'agent_quarantined') {
        const eventTime = Number(payload.timestamp ?? Date.now() / 1000)
        setEventStats((prev) => ({ ...prev, quarantines: prev.quarantines + 1 }))
        if (attackStartedAtRef.current !== null && containmentLatencyRef.current === null) {
          const value = Math.max(0, (eventTime - attackStartedAtRef.current) * 1000)
          containmentLatencyRef.current = value
          setContainmentLatencyMs(value)
        }
        return
      }

      if (type === 'agent_recovered') {
        setEventStats((prev) => ({ ...prev, recoveries: prev.recoveries + 1 }))
        return
      }

      if (type === 'demo_phase') {
        const phase = String(payload.phase ?? 'Live phase')
        const index = Number(payload.index ?? 0)
        const total = Number(payload.total ?? 0)
        setDemoPhase(`Phase ${index}/${total}: ${phase}`)
        return
      }

      if (type === 'risk_updated') {
        const riskPayload = payload as unknown as RiskUpdatedEvent
        setAgents((prev) =>
          prev.map((agent) =>
            agent.id === riskPayload.agent_id
              ? {
                  ...agent,
                  risk: riskPayload.risk,
                  trust: riskPayload.trust,
                  status: riskPayload.status,
                  allow_despite_risk: riskPayload.allowed_despite_risk,
                }
              : agent,
          ),
        )
        return
      }

      if (type === 'log') {
        const level = String(payload.level ?? 'info') as LogEntry['level']
        const text = String(payload.text ?? '')
        if (text.includes('Fairness engine allowed')) {
          setEventStats((prev) => ({ ...prev, fairnessAllows: prev.fairnessAllows + 1 }))
        }
        appendLog({
          level,
          text,
          timestamp: Number(payload.timestamp ?? Date.now() / 1000),
        })
      }
    }

    socket.onclose = () => {
      appendLog({
        level: 'warning',
        text: 'WebSocket disconnected from backend.',
        timestamp: Date.now() / 1000,
      })
    }

    return () => socket.close()
  }, [])

  useEffect(() => {
    if (!running) {
      return
    }

    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % pipeline.length)
    }, 1400)

    return () => clearInterval(interval)
  }, [pipeline.length, running])

  useEffect(() => {
    if (!running || agents.length === 0) {
      return
    }

    const interval = setInterval(() => {
      tickRef.current += 1
      const avgTrust = agents.reduce((acc, agent) => acc + agent.trust, 0) / agents.length
      const avgRisk = agents.reduce((acc, agent) => acc + agent.risk, 0) / agents.length
      const quarantined = agents.filter((agent) => agent.status === 'QUARANTINED').length

      setMetrics((prev) => [
        ...prev.slice(-39),
        {
          tick: tickRef.current,
          avgTrust: Number(avgTrust.toFixed(3)),
          avgRisk: Number(avgRisk.toFixed(3)),
          quarantined,
        },
      ])
    }, 1300)

    return () => clearInterval(interval)
  }, [agents, running])

  const statusCounts = useMemo(() => {
    return {
      healthy: agents.filter((a) => a.status === 'HEALTHY').length,
      flagged: agents.filter((a) => a.status === 'FLAGGED').length,
      quarantined: agents.filter((a) => a.status === 'QUARANTINED').length,
    }
  }, [agents])

  const avgTrust = useMemo(() => {
    if (agents.length === 0) {
      return 0
    }
    return agents.reduce((acc, agent) => acc + agent.trust, 0) / agents.length
  }, [agents])

  const threatPosture = useMemo(() => {
    const score = 1 - avgTrust
    if (score > 0.72 || statusCounts.quarantined > 1) {
      return { label: 'Critical', color: 'text-neonRed', width: '82%' }
    }
    if (score > 0.45 || statusCounts.flagged > 0) {
      return { label: 'Elevated', color: 'text-neonAmber', width: '58%' }
    }
    return { label: 'Stable', color: 'text-neonGreen', width: '30%' }
  }, [avgTrust, statusCounts.flagged, statusCounts.quarantined])

  const runControl = async (action: string, label: string) => {
    setBusy(true)
    try {
      await triggerControl(action)
      appendLog({
        level: 'info',
        text: `${label} command issued.`,
        timestamp: Date.now() / 1000,
      })
      if (action === 'reset') {
        setMetrics([])
        setEventStats(initialEventStats)
        setDemoPhase('Manual operation mode')
        setDetectionLatencyMs(null)
        setContainmentLatencyMs(null)
        detectionLatencyRef.current = null
        containmentLatencyRef.current = null
        attackStartedAtRef.current = null
        tickRef.current = 0
      }
      if (action === 'inject-attack') {
        attackStartedAtRef.current = Date.now() / 1000
        setDetectionLatencyMs(null)
        setContainmentLatencyMs(null)
        detectionLatencyRef.current = null
        containmentLatencyRef.current = null
      }
      if (action === 'run-demo') {
        setDemoPhase('Guided demo queued')
        setDetectionLatencyMs(null)
        setContainmentLatencyMs(null)
        detectionLatencyRef.current = null
        containmentLatencyRef.current = null
        attackStartedAtRef.current = null
      }
    } catch {
      appendLog({
        level: 'critical',
        text: `${label} command failed.`,
        timestamp: Date.now() / 1000,
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="app-shell relative min-h-screen bg-cyberBg px-4 py-4 text-slate-100 lg:px-6">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_20%,rgba(56,189,248,0.14),transparent_40%),radial-gradient(circle_at_80%_0%,rgba(244,63,94,0.18),transparent_36%),radial-gradient(circle_at_50%_90%,rgba(34,197,94,0.12),transparent_34%)]" />

      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 shadow-glow"
      >
        <p className="font-terminal text-xs uppercase tracking-[0.32em] text-neonBlue">SYNERGY Platform</p>
        <div className="mt-2 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-cyber text-2xl text-slate-50 lg:text-3xl">Runtime Integrity Enforcement for Autonomous Agent Networks</h1>
            <p className="mt-2 text-sm text-slate-300">
              Live simulation of prompt injection, taint spread, trust collapse, quarantine, and autonomous recovery.
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.16em] text-slate-300">
              <span className="rounded-full border border-neonBlue/50 bg-neonBlue/10 px-3 py-1">No Trust Boundary Mode</span>
              <span className="rounded-full border border-neonAmber/50 bg-neonAmber/10 px-3 py-1">Realtime Interception</span>
              <span className="rounded-full border border-neonGreen/50 bg-neonGreen/10 px-3 py-1">Autonomous Recovery Loop</span>
            </div>
          </div>
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <Stat label="Healthy" value={statusCounts.healthy} color="text-neonGreen" />
              <Stat label="Flagged" value={statusCounts.flagged} color="text-neonAmber" />
              <Stat label="Quarantine" value={statusCounts.quarantined} color="text-neonRed" />
            </div>
            <div className="rounded-md border border-slate-700/80 bg-slate-950/60 p-2">
              <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-[0.16em]">
                <span className="text-slate-400">Threat Posture</span>
                <span className={threatPosture.color}>{threatPosture.label}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800">
                <div
                  className={`h-2 rounded-full transition-all duration-700 ${
                    threatPosture.label === 'Critical'
                      ? 'bg-neonRed'
                      : threatPosture.label === 'Elevated'
                        ? 'bg-neonAmber'
                        : 'bg-neonGreen'
                  }`}
                  style={{ width: threatPosture.width }}
                />
              </div>
            </div>
          </div>
        </div>
      </motion.header>

      <PipelineStepper steps={pipeline} activeStep={activeStep} />

      <main className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="xl:col-span-3">
          <AgentGrid agents={agents} />
        </div>

        <div className="xl:col-span-6">
          <NetworkCanvas agents={agents} edges={edges} hotEdges={hotEdges} />
          <EventLogs logs={logs} />
        </div>

        <div className="xl:col-span-3">
          <ControlsPanel
            running={running}
            busy={busy}
            onStart={() => runControl('start', 'Start simulation')}
            onInjectAttack={() => runControl('inject-attack', 'Inject attack')}
            onTriggerSpread={() => runControl('trigger-spread', 'Trigger spread')}
            onTriggerCanary={() => runControl('trigger-canary', 'Trigger canary')}
            onRunDemo={() => runControl('run-demo', 'Run guided demo')}
            onReset={() => runControl('reset', 'Reset system')}
          />
          <PitchPanel
            eventStats={eventStats}
            detectionLatencyMs={detectionLatencyMs}
            containmentLatencyMs={containmentLatencyMs}
            demoPhase={demoPhase}
          />
          <MetricsPanel metrics={metrics} agents={agents} />
        </div>
      </main>
    </div>
  )
}

interface StatProps {
  label: string
  value: number
  color: string
}

function Stat({ label, value, color }: StatProps) {
  return (
    <div className="rounded-md border border-slate-800 bg-slate-950/50 px-3 py-2">
      <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className={`font-cyber text-lg ${color}`}>{value}</p>
    </div>
  )
}

export default App
