import { motion } from 'framer-motion'

interface PipelineStepperProps {
  steps: string[]
  activeStep: number
}

export function PipelineStepper({ steps, activeStep }: PipelineStepperProps) {
  return (
    <section className="panel p-4">
      <header className="mb-3 flex items-center justify-between">
        <h2 className="panel-title">Integrity Pipeline</h2>
        <span className="text-xs uppercase tracking-[0.2em] text-slate-400">11-stage runtime flow</span>
      </header>

      <div className="overflow-x-auto pb-1">
        <div className="flex min-w-max items-center gap-2">
          {steps.map((step, index) => {
            const isActive = index === activeStep
            const isDone = index < activeStep
            return (
              <motion.div
                key={step}
                animate={{
                  scale: isActive ? 1.02 : 1,
                  opacity: isDone || isActive ? 1 : 0.5,
                }}
                className={`relative rounded-md border px-3 py-2 text-xs transition ${
                  isActive
                    ? 'border-neonBlue bg-gradient-to-b from-neonBlue/20 to-neonBlue/5 text-neonBlue shadow-[0_0_16px_rgba(56,189,248,0.35)]'
                    : isDone
                      ? 'border-neonGreen/50 bg-gradient-to-b from-neonGreen/20 to-neonGreen/5 text-neonGreen'
                      : 'border-slate-700 bg-slate-900/80 text-slate-400'
                }`}
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.18em]">{index + 1}</p>
                <p>{step}</p>
                {index < steps.length - 1 && (
                  <span className="pointer-events-none absolute -right-2 top-1/2 h-px w-2 -translate-y-1/2 bg-slate-600" />
                )}
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
