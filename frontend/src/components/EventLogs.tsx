import { useMemo } from 'react'
import { motion } from 'framer-motion'

import type { LogEntry } from '../types'

interface EventLogsProps {
  logs: LogEntry[]
}

const levelStyle = {
  info: 'text-neonBlue',
  warning: 'text-neonAmber',
  critical: 'text-neonRed',
  success: 'text-neonGreen',
}

export function EventLogs({ logs }: EventLogsProps) {
  const recentLogs = useMemo(() => [...logs].slice(-18).reverse(), [logs])

  return (
    <section className="panel mt-3 h-[300px] p-4">
      <header className="mb-2 flex items-center justify-between">
        <h2 className="panel-title">Live Event Logs</h2>
        <span className="rounded-full border border-neonBlue/40 bg-neonBlue/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-neonBlue">
          Terminal stream
        </span>
      </header>

      <div className="h-[240px] overflow-y-auto rounded-md border border-slate-800/80 bg-[linear-gradient(180deg,rgba(2,6,23,0.8),rgba(0,0,0,0.92))] p-3 font-mono text-xs">
        <div className="mb-2 flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-neonRed/80" />
          <span className="h-2 w-2 rounded-full bg-neonAmber/80" />
          <span className="h-2 w-2 rounded-full bg-neonGreen/80" />
          <span className="ml-2 text-[10px] uppercase tracking-[0.16em] text-slate-500">Runtime console</span>
        </div>
        {recentLogs.length === 0 ? (
          <p className="text-slate-500">Awaiting telemetry...</p>
        ) : (
          recentLogs.map((log) => (
            <motion.p
              key={log.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className="mb-1 rounded-sm px-1 py-0.5 leading-relaxed hover:bg-slate-900/60"
            >
              <span className="text-slate-500">[{new Date(log.timestamp * 1000).toLocaleTimeString()}]</span>{' '}
              <span className={`${levelStyle[log.level]} uppercase`}>{log.level}</span>{' '}
              <span className="text-slate-200">{log.text}</span>
            </motion.p>
          ))
        )}
      </div>
    </section>
  )
}
