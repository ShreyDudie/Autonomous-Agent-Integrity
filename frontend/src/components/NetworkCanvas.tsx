import { useMemo } from 'react'
import ReactFlow, { Background, Controls, MarkerType, type Edge, type Node } from 'reactflow'

import type { Agent, LinkEdge } from '../types'

interface NetworkCanvasProps {
  agents: Agent[]
  edges: LinkEdge[]
  hotEdges: Set<string>
}

export function NetworkCanvas({ agents, edges, hotEdges }: NetworkCanvasProps) {
  const nodes = useMemo<Node[]>(() => {
    return agents.map((agent, index) => {
      const angle = (index / Math.max(agents.length, 1)) * Math.PI * 2
      const radius = 220
      const x = 290 + Math.cos(angle) * radius
      const y = 220 + Math.sin(angle) * radius

      return {
        id: agent.id,
        data: { label: `${agent.name} (${agent.status})` },
        position: { x, y },
        style: {
          border: `1px solid ${
            agent.status === 'QUARANTINED' ? '#f43f5e' : agent.status === 'FLAGGED' ? '#f59e0b' : '#22c55e'
          }`,
          background: agent.tainted ? 'rgba(244,63,94,0.2)' : 'rgba(15,23,42,0.88)',
          color: '#e2e8f0',
          width: 180,
          borderRadius: 10,
          fontSize: 12,
          boxShadow:
            agent.status === 'QUARANTINED'
              ? '0 0 20px rgba(244,63,94,0.35)'
              : agent.status === 'FLAGGED'
                ? '0 0 16px rgba(245,158,11,0.3)'
                : '0 0 12px rgba(34,197,94,0.22)',
        },
      }
    })
  }, [agents])

  const flowEdges = useMemo<Edge[]>(() => {
    const taintedAgents = new Set(agents.filter((a) => a.tainted).map((a) => a.id))

    return edges.map((edge) => {
      const id = `${edge.source}->${edge.target}`
      const hot = hotEdges.has(id)
      const taintedPath = taintedAgents.has(edge.source) || taintedAgents.has(edge.target)

      return {
        id,
        source: edge.source,
        target: edge.target,
        animated: hot || taintedPath,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: hot ? '#f43f5e' : taintedPath ? '#f59e0b' : '#38bdf8',
        },
        style: {
          stroke: hot ? '#f43f5e' : taintedPath ? '#f59e0b' : '#38bdf8',
          strokeWidth: hot ? 2.5 : 1.6,
          filter: hot ? 'drop-shadow(0 0 8px rgba(244,63,94,0.6))' : undefined,
        },
      }
    })
  }, [agents, edges, hotEdges])

  return (
    <section className="panel h-[460px] p-2">
      <header className="flex items-center justify-between px-2 py-1">
        <h2 className="panel-title">Contagion Graph Engine</h2>
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-neonBlue" />
            Normal
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-neonAmber" />
            Tainted path
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-neonRed" />
            Active spread
          </span>
        </div>
      </header>
      <div className="h-[410px] overflow-hidden rounded-md border border-slate-700/70 bg-[radial-gradient(circle_at_50%_10%,rgba(56,189,248,0.08),rgba(2,6,23,0.8))]">
        <ReactFlow nodes={nodes} edges={flowEdges} fitView panOnDrag={false} zoomOnScroll={false}>
          <Background color="#1e293b" gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
    </section>
  )
}
