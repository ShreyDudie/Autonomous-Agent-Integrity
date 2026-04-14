import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { triggerControl, WS_URL } from '../lib/api'
import type {
  Agent,
  EventStats,
  LinkEdge,
  LogEntry,
  MessageSentEvent,
  MetricPoint,
  RiskUpdatedEvent,
  SnapshotPayload,
} from '../types'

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

const controlLabels = {
  start: 'Start simulation',
  'inject-attack': 'Inject attack',
  'trigger-spread': 'Trigger spread',
  'trigger-canary': 'Trigger canary',
  'run-demo': 'Run guided demo',
  reset: 'Reset system',
} as const

export type RuntimeAction = keyof typeof controlLabels

interface StatusCounts {
  healthy: number
  flagged: number
  quarantined: number
}

interface ThreatPosture {
  label: 'Critical' | 'Elevated' | 'Stable'
  meterWidth: string
  textClass: string
  meterClass: string
}

export interface SynergyRuntimeState {
  agents: Agent[]
  edges: LinkEdge[]
  logs: LogEntry[]
  metrics: MetricPoint[]
  pipeline: string[]
  activeStep: number
  running: boolean
  busy: boolean
  hotEdges: Set<string>
  eventStats: EventStats
  demoPhase: string
  detectionLatencyMs: number | null
  containmentLatencyMs: number | null
  statusCounts: StatusCounts
  avgTrust: number
  avgRisk: number
  threatPosture: ThreatPosture
  runControl: (action: RuntimeAction) => Promise<void>
}

export function useSynergyRuntime(): SynergyRuntimeState {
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

  const markFirstDetection = useCallback((eventTime: number) => {
    if (attackStartedAtRef.current === null || detectionLatencyRef.current !== null) {
      return
    }
    const value = Math.max(0, (eventTime - attackStartedAtRef.current) * 1000)
    detectionLatencyRef.current = value
    setDetectionLatencyMs(value)
  }, [])

  const appendLog = useCallback((entry: Omit<LogEntry, 'id'>) => {
    setLogs((prev) => {
      const next: LogEntry = {
        ...entry,
        id: prev.length === 0 ? 1 : prev[prev.length - 1].id + 1,
      }
      return [...prev.slice(-179), next]
    })
  }, [])

  const updateAgent = useCallback((updatedAgent: Agent) => {
    setAgents((prev) => {
      const found = prev.find((agent) => agent.id === updatedAgent.id)
      if (!found) {
        return [...prev, updatedAgent]
      }
      return prev.map((agent) => (agent.id === updatedAgent.id ? updatedAgent : agent))
    })
  }, [])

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
        const message = payload as unknown as MessageSentEvent
        const eventTime = Number(payload.timestamp ?? Date.now() / 1000)
        const edgeId = `${message.source}->${message.target}`
        setEventStats((prev) => ({
          ...prev,
          messages: prev.messages + 1,
          blockedActions: prev.blockedActions + (message.blocked ? 1 : 0),
          spreadEvents: prev.spreadEvents + (message.spread ? 1 : 0),
        }))
        if (message.tainted || message.spread) {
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
  }, [appendLog, markFirstDetection, updateAgent])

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
      const trustAverage = agents.reduce((acc, agent) => acc + agent.trust, 0) / agents.length
      const riskAverage = agents.reduce((acc, agent) => acc + agent.risk, 0) / agents.length
      const quarantined = agents.filter((agent) => agent.status === 'QUARANTINED').length

      setMetrics((prev) => [
        ...prev.slice(-39),
        {
          tick: tickRef.current,
          avgTrust: Number(trustAverage.toFixed(3)),
          avgRisk: Number(riskAverage.toFixed(3)),
          quarantined,
        },
      ])
    }, 1300)

    return () => clearInterval(interval)
  }, [agents, running])

  const statusCounts = useMemo<StatusCounts>(() => {
    return {
      healthy: agents.filter((agent) => agent.status === 'HEALTHY').length,
      flagged: agents.filter((agent) => agent.status === 'FLAGGED').length,
      quarantined: agents.filter((agent) => agent.status === 'QUARANTINED').length,
    }
  }, [agents])

  const avgTrust = useMemo(() => {
    if (agents.length === 0) {
      return 0
    }
    return agents.reduce((acc, agent) => acc + agent.trust, 0) / agents.length
  }, [agents])

  const avgRisk = useMemo(() => {
    if (agents.length === 0) {
      return 0
    }
    return agents.reduce((acc, agent) => acc + agent.risk, 0) / agents.length
  }, [agents])

  const threatPosture = useMemo<ThreatPosture>(() => {
    const score = 1 - avgTrust
    if (score > 0.72 || statusCounts.quarantined > 1) {
      return {
        label: 'Critical',
        meterWidth: '82%',
        textClass: 'text-neonRed',
        meterClass: 'bg-neonRed',
      }
    }
    if (score > 0.45 || statusCounts.flagged > 0) {
      return {
        label: 'Elevated',
        meterWidth: '58%',
        textClass: 'text-neonAmber',
        meterClass: 'bg-neonAmber',
      }
    }
    return {
      label: 'Stable',
      meterWidth: '32%',
      textClass: 'text-neonGreen',
      meterClass: 'bg-neonGreen',
    }
  }, [avgTrust, statusCounts.flagged, statusCounts.quarantined])

  const runControl = useCallback(
    async (action: RuntimeAction) => {
      setBusy(true)
      const label = controlLabels[action]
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
    },
    [appendLog],
  )

  return {
    agents,
    edges,
    logs,
    metrics,
    pipeline,
    activeStep,
    running,
    busy,
    hotEdges,
    eventStats,
    demoPhase,
    detectionLatencyMs,
    containmentLatencyMs,
    statusCounts,
    avgTrust,
    avgRisk,
    threatPosture,
    runControl,
  }
}
