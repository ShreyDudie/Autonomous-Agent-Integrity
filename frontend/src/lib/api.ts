const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'

export const WS_URL =
  import.meta.env.VITE_WS_URL ??
  API_BASE.replace(/^http/, 'ws').replace(/\/$/, '') +
    '/ws'

export async function triggerControl(action: string): Promise<void> {
  const response = await fetch(`${API_BASE}/control/${action}`, {
    method: 'POST',
  })

  if (!response.ok) {
    throw new Error(`Control action failed: ${action}`)
  }
}
