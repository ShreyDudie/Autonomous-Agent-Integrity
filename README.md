# SYNERGY

Runtime Integrity Enforcement for Autonomous Agent Networks.

This prototype demonstrates:

- Autonomous agent communication network
- Prompt injection attack simulation
- Multi-signal runtime detection
- Trust scoring and quarantine
- Attack propagation in a live graph
- Fairness-aware interception
- Self-healing recovery

## Project Structure

- `frontend/` React + Vite + TypeScript + Tailwind + Framer Motion + React Flow + Recharts
- `backend/` FastAPI + WebSocket simulation engine (in-memory)

## Backend Setup

```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on http://localhost:5173.
Backend runs on http://127.0.0.1:8000.

## Optional Frontend Env Vars

Create `frontend/.env` if needed:

```bash
VITE_API_BASE=http://127.0.0.1:8000
VITE_WS_URL=ws://127.0.0.1:8000/ws
```

## Demo Flow

### Fastest Judge-Friendly Flow (Recommended)

1. Click **Run Guided Demo**.
2. Narrate phases shown in the scorecard: baseline -> injection -> canary -> spread -> containment -> self-healing.
3. Highlight KPI cards:
	- MTTD (time-to-detect)
	- Containment latency
	- Recovery rate
	- Interceptor win rate
4. End by showing recovered agents and quarantine history in the logs.

### Manual Flow (Alternative)

1. Click **Start Simulation**.
2. Observe normal agent communications.
3. Click **Inject Attack** to trigger prompt injection and taint.
4. Click **Trigger Canary** to validate compromise detection.
5. Click **Trigger Spread** to animate attack propagation in graph edges.
6. Watch trust/risk updates and quarantine transitions.
7. Observe fairness events: "allowed despite risk".
8. Wait for automatic self-healing to recover quarantined agents.
9. Click **Reset System** to restart the scenario.

## Problem-Challenge Coverage

- No trust boundary between untrusted input and privileged actions:
	handled by taint tracking + intent validation + micro-interceptors.
- Prompt injection through indirect channels:
	handled by canary traps + multi-signal risk fusion.
- Behavioral drift from agent memory evolution:
	handled by Behavior DNA drift scoring.
- Unconstrained inter-agent communication:
	handled by contagion graph monitoring + trust-aware quarantine.
- Real-time operational latency constraints:
	handled by WebSocket-based live interception and updates.

## Implemented Core Engines

1. Behavior DNA Engine (drift score per agent)
2. Canary Trap System
3. Contagion Graph Engine
4. Micro-Interceptors
5. Taint Tracking System
6. Intent Validation Layer
7. Trust Scoring Engine
8. Multi-Signal Risk Engine
9. Satisfaction and Fairness Engine
10. Self-Healing Mechanism

## WebSocket Event Types

- `agent_update`
- `message_sent`
- `taint_detected`
- `drift_detected`
- `canary_triggered`
- `risk_updated`
- `agent_quarantined`
- `agent_recovered`
- `demo_phase`

Additional events:

- `snapshot`
- `system_state`
- `log`
