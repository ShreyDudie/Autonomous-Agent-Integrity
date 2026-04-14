export type AgentStatus = 'HEALTHY' | 'FLAGGED' | 'QUARANTINED'

export interface Agent {
  id: string
  name: string
  role: string
  status: AgentStatus
  trust: number
  drift: number
  risk: number
  tainted: boolean
  compromised: boolean
  allow_despite_risk: boolean
  canary_hits: number
  last_action: string
}

export interface LinkEdge {
  id: string
  source: string
  target: string
}

export interface LogEntry {
  id: number
  level: 'info' | 'warning' | 'critical' | 'success'
  text: string
  timestamp: number
}

export interface MetricPoint {
  tick: number
  avgTrust: number
  avgRisk: number
  quarantined: number
}

export interface EventStats {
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

export interface SnapshotPayload {
  agents: Agent[]
  edges: LinkEdge[]
  pipeline: string[]
  running: boolean
}

export interface MessageSentEvent {
  source: string
  target: string
  message: string
  tainted: boolean
  blocked: boolean
  spread: boolean
}

export interface RiskUpdatedEvent {
  agent_id: string
  risk: number
  trust: number
  allowed_despite_risk: boolean
  status: AgentStatus
}
