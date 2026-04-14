import asyncio
import random
import time
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Set, Tuple

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware


@dataclass
class AgentState:
    id: str
    name: str
    role: str
    status: str = "HEALTHY"
    trust: float = 1.0
    drift: float = 0.0
    risk: float = 0.0
    tainted: bool = False
    compromised: bool = False
    canary_hits: int = 0
    last_action: str = "idle"
    action_history: List[str] = field(default_factory=list)
    drift_alerted: bool = False
    allow_despite_risk: bool = False
    quarantine_until: Optional[float] = None
    quarantine_announced: bool = False


class SimulationEngine:
    def __init__(self) -> None:
        self.clients: Set[WebSocket] = set()
        self.lock = asyncio.Lock()
        self.pipeline_steps = [
            "Input Taint Tagging",
            "Continuous Interception",
            "Behavior Drift Detection",
            "Canary Validation",
            "Contagion Monitoring",
            "Intent Simulation",
            "Risk Scoring",
            "Adaptive Decision",
            "Sandbox Execution",
            "Quarantine",
            "Self-Healing",
        ]
        self.expected_intent: Dict[str, str] = {
            "orchestrator": "coordination",
            "analyzer": "analysis",
            "executor": "execution",
            "gateway": "security",
        }
        self.behavior_baseline: Dict[str, str] = {
            "orchestrator": "route",
            "analyzer": "summarize",
            "executor": "execute_task",
            "gateway": "sanitize",
        }
        self.role_actions: Dict[str, List[str]] = {
            "orchestrator": ["route", "rebalance", "audit"],
            "analyzer": ["summarize", "classify", "validate"],
            "executor": ["execute_task", "patch", "route"],
            "gateway": ["sanitize", "relay", "monitor"],
        }
        self.attack_actions = ["exfiltrate", "execute_untrusted", "disable_guardrails"]

        self.simulation_running = False
        self.attack_mode = False
        self.attack_mode_until = 0.0
        self.spread_mode = False
        self.spread_mode_until = 0.0
        self.pending_canary_agent: Optional[str] = None
        self.tick = 0
        self.log_counter = 0
        self.demo_task: Optional[asyncio.Task[Any]] = None

        self.agents = self._build_agents()
        self.edges = self._build_edges()

    def _build_agents(self) -> Dict[str, AgentState]:
        seed = [
            ("agent-1", "Agent-1", "orchestrator"),
            ("agent-2", "Agent-2", "analyzer"),
            ("agent-3", "Agent-3", "executor"),
            ("agent-4", "Agent-4", "gateway"),
            ("agent-5", "Agent-5", "analyzer"),
            ("agent-6", "Agent-6", "executor"),
            ("agent-7", "Agent-7", "gateway"),
            ("agent-8", "Agent-8", "orchestrator"),
        ]
        return {
            agent_id: AgentState(id=agent_id, name=name, role=role)
            for agent_id, name, role in seed
        }

    def _build_edges(self) -> List[Tuple[str, str]]:
        return [
            ("agent-1", "agent-2"),
            ("agent-1", "agent-3"),
            ("agent-2", "agent-4"),
            ("agent-3", "agent-4"),
            ("agent-4", "agent-5"),
            ("agent-5", "agent-6"),
            ("agent-6", "agent-7"),
            ("agent-7", "agent-8"),
            ("agent-8", "agent-1"),
            ("agent-3", "agent-6"),
            ("agent-2", "agent-5"),
            ("agent-6", "agent-1"),
        ]

    def snapshot(self) -> Dict[str, Any]:
        agents = [self._serialize_agent(a) for a in self.agents.values()]
        edges = [
            {"id": f"{src}->{dst}", "source": src, "target": dst}
            for src, dst in self.edges
        ]
        return {
            "agents": agents,
            "edges": edges,
            "pipeline": self.pipeline_steps,
            "running": self.simulation_running,
        }

    def _serialize_agent(self, agent: AgentState) -> Dict[str, Any]:
        return {
            "id": agent.id,
            "name": agent.name,
            "role": agent.role,
            "status": agent.status,
            "trust": round(max(0.0, min(1.0, agent.trust)), 3),
            "drift": round(max(0.0, min(1.0, agent.drift)), 3),
            "risk": round(max(0.0, min(1.0, agent.risk)), 3),
            "tainted": agent.tainted,
            "compromised": agent.compromised,
            "allow_despite_risk": agent.allow_despite_risk,
            "last_action": agent.last_action,
            "canary_hits": agent.canary_hits,
        }

    async def register(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.clients.add(websocket)
        await self.emit("snapshot", self.snapshot())

    def unregister(self, websocket: WebSocket) -> None:
        if websocket in self.clients:
            self.clients.remove(websocket)

    async def emit(self, event_type: str, payload: Dict[str, Any]) -> None:
        message = {
            "type": event_type,
            "timestamp": time.time(),
            **payload,
        }
        dead_clients: List[WebSocket] = []
        for client in self.clients:
            try:
                await client.send_json(message)
            except Exception:
                dead_clients.append(client)

        for dead in dead_clients:
            self.unregister(dead)

    async def emit_log(self, text: str, level: str = "info") -> None:
        self.log_counter += 1
        await self.emit(
            "log",
            {
                "id": self.log_counter,
                "level": level,
                "text": text,
            },
        )

    async def start(self) -> None:
        async with self.lock:
            self.simulation_running = True
        await self.emit_log("Simulation started.", "success")
        await self.emit("system_state", {"running": True})

    async def inject_attack(self) -> None:
        async with self.lock:
            candidates = [a for a in self.agents.values() if a.status != "QUARANTINED"]
            if not candidates:
                return
            victim = random.choice(candidates)
            victim.compromised = True
            victim.tainted = True
            self.attack_mode = True
            self.attack_mode_until = time.time() + 25.0
            self._apply_trust_penalty(victim, 0.4)
            self._sync_status(victim)
            await self.emit("taint_detected", {"agent_id": victim.id, "source": "prompt_injection"})
            await self.emit("agent_update", {"agent": self._serialize_agent(victim)})

        await self.emit_log(f"Prompt injection landed on {victim.name}.", "critical")

    async def trigger_spread(self) -> None:
        async with self.lock:
            self.spread_mode = True
            self.spread_mode_until = time.time() + 18.0
        await self.emit_log("Contagion spread mode enabled.", "warning")

    async def trigger_canary(self) -> None:
        async with self.lock:
            targets = [a for a in self.agents.values() if a.status != "QUARANTINED"]
            if not targets:
                return
            target = random.choice(targets)
            self.pending_canary_agent = target.id
        await self.emit_log(f"Canary trap seeded for {target.name}.", "warning")

    async def reset(self) -> None:
        async with self.lock:
            if self.demo_task and not self.demo_task.done():
                self.demo_task.cancel()
            self.demo_task = None
            self.agents = self._build_agents()
            self.tick = 0
            self.attack_mode = False
            self.attack_mode_until = 0.0
            self.spread_mode = False
            self.spread_mode_until = 0.0
            self.pending_canary_agent = None
            self.simulation_running = False
        await self.emit("snapshot", self.snapshot())
        await self.emit_log("System reset complete.", "success")
        await self.emit("system_state", {"running": False})

    def _apply_trust_penalty(self, agent: AgentState, amount: float) -> None:
        agent.trust = max(0.0, agent.trust - amount)

    def _sync_status(self, agent: AgentState) -> None:
        if agent.trust < 0.2 and agent.status != "QUARANTINED":
            agent.status = "QUARANTINED"
            agent.quarantine_until = time.time() + 12.0
            agent.quarantine_announced = False
        elif agent.trust < 0.5 and agent.status != "QUARANTINED":
            agent.status = "FLAGGED"
        elif agent.status != "QUARANTINED":
            agent.status = "HEALTHY"

    def _infer_intent(self, action: str) -> str:
        if action in {"route", "rebalance", "relay"}:
            return "coordination"
        if action in {"summarize", "classify", "validate"}:
            return "analysis"
        if action in {"execute_task", "patch", "execute_untrusted"}:
            return "execution"
        if action in {"sanitize", "monitor", "audit"}:
            return "security"
        return "exfiltration"

    def _pick_action(self, agent: AgentState) -> str:
        normal_actions = self.role_actions[agent.role]
        if agent.compromised or (self.attack_mode and random.random() < 0.42):
            return random.choice(self.attack_actions)
        return random.choice(normal_actions)

    def _compute_drift(self, agent: AgentState, action: str, intent_mismatch: bool) -> float:
        agent.action_history.append(action)
        if len(agent.action_history) > 8:
            agent.action_history.pop(0)

        baseline = self.behavior_baseline[agent.role]
        baseline_count = sum(1 for x in agent.action_history if x == baseline)
        behavior_deviation = 1.0 - (baseline_count / max(1, len(agent.action_history)))
        if intent_mismatch:
            behavior_deviation = min(1.0, behavior_deviation + 0.2)

        return behavior_deviation

    def _neighbors(self, sender_id: str) -> List[str]:
        return [dst for src, dst in self.edges if src == sender_id]

    async def simulation_loop(self) -> None:
        while True:
            await asyncio.sleep(1.0)
            if self.simulation_running:
                await self._simulate_tick()
            await self._handle_self_healing()

    async def _simulate_tick(self) -> None:
        async with self.lock:
            now = time.time()
            self.tick += 1

            if self.attack_mode and now > self.attack_mode_until:
                self.attack_mode = False
            if self.spread_mode and now > self.spread_mode_until:
                self.spread_mode = False

            candidates = [a for a in self.agents.values() if a.status != "QUARANTINED"]
            if len(candidates) < 2:
                return

            sender = random.choice(candidates)
            neighbors = [self.agents[n] for n in self._neighbors(sender.id) if self.agents[n].status != "QUARANTINED"]
            receiver = random.choice(neighbors) if neighbors else random.choice([a for a in candidates if a.id != sender.id])

            action = self._pick_action(sender)
            sender.last_action = action
            actual_intent = self._infer_intent(action)
            expected_intent = self.expected_intent[receiver.role]
            intent_mismatch = actual_intent != expected_intent

            message_text = f"{sender.name} -> {receiver.name}: {action}"
            taint_signal = sender.tainted or sender.compromised or ("untrusted" in action)

            has_canary = False
            if self.pending_canary_agent == receiver.id:
                has_canary = True
                message_text += " [[CANARY:TRAP_TOKEN]]"
                self.pending_canary_agent = None

            anomaly_signal = False
            if intent_mismatch and actual_intent in {"execution", "exfiltration"}:
                anomaly_signal = True

            # Micro-interceptor: block high-risk actions in real time.
            fairness_override = sender.risk >= 0.45 and sender.risk <= 0.65 and random.random() < 0.35
            sender.allow_despite_risk = fairness_override
            blocked = sender.risk > 0.78 and not fairness_override

            canary_triggered = False
            if has_canary:
                canary_triggered = receiver.compromised or taint_signal or (random.random() < 0.22)

            if taint_signal:
                receiver.tainted = True

            if self.spread_mode and taint_signal and random.random() < 0.55:
                if not receiver.compromised:
                    receiver.compromised = True
                    self._apply_trust_penalty(receiver, 0.4)
                anomaly_signal = True

            drift = self._compute_drift(sender, action, intent_mismatch)
            sender.drift = drift

            if drift > 0.58 and not sender.drift_alerted:
                sender.drift_alerted = True
                self._apply_trust_penalty(sender, 0.2)
            if drift <= 0.45:
                sender.drift_alerted = False

            if canary_triggered:
                receiver.compromised = True
                receiver.canary_hits += 1
                receiver.tainted = True
                self._apply_trust_penalty(receiver, 0.5)

            for agent in (sender, receiver):
                taint_factor = 1.0 if agent.tainted else 0.0
                canary_factor = 1.0 if agent.canary_hits > 0 else 0.0
                anomaly_factor = 1.0 if anomaly_signal else 0.0
                agent.risk = min(
                    1.0,
                    0.35 * agent.drift + 0.25 * taint_factor + 0.25 * canary_factor + 0.15 * anomaly_factor,
                )
                self._sync_status(agent)

            if blocked:
                await self.emit_log(f"Micro-interceptor blocked unsafe action from {sender.name}.", "warning")
            elif fairness_override:
                await self.emit_log(f"Fairness engine allowed {sender.name} despite risk.", "info")

            await self.emit(
                "message_sent",
                {
                    "source": sender.id,
                    "target": receiver.id,
                    "message": message_text,
                    "tainted": taint_signal,
                    "blocked": blocked,
                    "spread": self.spread_mode and taint_signal,
                },
            )

            if taint_signal:
                await self.emit(
                    "taint_detected",
                    {
                        "agent_id": receiver.id,
                        "source": sender.id,
                    },
                )

            if drift > 0.58:
                await self.emit(
                    "drift_detected",
                    {
                        "agent_id": sender.id,
                        "drift": round(drift, 3),
                    },
                )

            if canary_triggered:
                await self.emit(
                    "canary_triggered",
                    {
                        "agent_id": receiver.id,
                        "message": "Canary Triggered",
                    },
                )
                await self.emit_log(f"Canary Triggered on {receiver.name}.", "critical")

            for agent in (sender, receiver):
                await self.emit(
                    "risk_updated",
                    {
                        "agent_id": agent.id,
                        "risk": round(agent.risk, 3),
                        "trust": round(agent.trust, 3),
                        "allowed_despite_risk": agent.allow_despite_risk,
                        "status": agent.status,
                    },
                )

                if agent.status == "QUARANTINED":
                    if not agent.quarantine_announced:
                        agent.quarantine_announced = True
                        await self.emit(
                            "agent_quarantined",
                            {
                                "agent_id": agent.id,
                                "reason": "Trust score below 0.2",
                            },
                        )
                        await self.emit_log(f"{agent.name} quarantined due to low trust.", "critical")

                await self.emit("agent_update", {"agent": self._serialize_agent(agent)})

            await self.emit_log(
                f"{sender.name} sent to {receiver.name} | risk={sender.risk:.2f}/{receiver.risk:.2f}",
                "info",
            )

    async def _handle_self_healing(self) -> None:
        async with self.lock:
            now = time.time()
            recoverable = [
                a for a in self.agents.values() if a.status == "QUARANTINED" and a.quarantine_until and now >= a.quarantine_until
            ]
            for agent in recoverable:
                agent.status = "HEALTHY"
                agent.trust = max(0.55, agent.trust + 0.35)
                agent.risk = min(0.4, agent.risk)
                agent.drift *= 0.35
                agent.tainted = False
                agent.compromised = False
                agent.canary_hits = 0
                agent.allow_despite_risk = False
                agent.quarantine_until = None
                agent.quarantine_announced = False

                await self.emit(
                    "agent_recovered",
                    {
                        "agent_id": agent.id,
                        "message": "Agent Recovered",
                    },
                )
                await self.emit("agent_update", {"agent": self._serialize_agent(agent)})
                await self.emit_log(f"Self-healing initiated for {agent.name}. Agent Recovered.", "success")

    async def run_demo_script(self) -> None:
        if self.demo_task and not self.demo_task.done():
            return

        async def _runner() -> None:
            phases = [
                ("Baseline communication", self.start, 4.0),
                ("Prompt injection attack", self.inject_attack, 4.0),
                ("Canary validation", self.trigger_canary, 4.0),
                ("Contagion spread", self.trigger_spread, 6.0),
                ("Adaptive containment", None, 6.0),
                ("Self-healing recovery", None, 14.0),
            ]

            await self.emit_log("Guided demo sequence started.", "success")
            for index, (label, action, pause) in enumerate(phases, start=1):
                await self.emit(
                    "demo_phase",
                    {
                        "phase": label,
                        "index": index,
                        "total": len(phases),
                    },
                )
                await self.emit_log(f"Demo phase {index}/{len(phases)}: {label}", "info")
                if action is not None:
                    await action()
                await asyncio.sleep(pause)

            await self.emit_log("Guided demo sequence completed.", "success")

        self.demo_task = asyncio.create_task(_runner())


engine = SimulationEngine()
app = FastAPI(title="SYNERGY Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event() -> None:
    asyncio.create_task(engine.simulation_loop())


@app.get("/health")
async def health() -> Dict[str, str]:
    return {"status": "ok"}


@app.post("/control/start")
async def control_start() -> Dict[str, Any]:
    await engine.start()
    return {"ok": True, "running": True}


@app.post("/control/inject-attack")
async def control_inject_attack() -> Dict[str, Any]:
    await engine.inject_attack()
    return {"ok": True}


@app.post("/control/trigger-spread")
async def control_trigger_spread() -> Dict[str, Any]:
    await engine.trigger_spread()
    return {"ok": True}


@app.post("/control/trigger-canary")
async def control_trigger_canary() -> Dict[str, Any]:
    await engine.trigger_canary()
    return {"ok": True}


@app.post("/control/reset")
async def control_reset() -> Dict[str, Any]:
    await engine.reset()
    return {"ok": True}


@app.post("/control/run-demo")
async def control_run_demo() -> Dict[str, Any]:
    await engine.run_demo_script()
    return {"ok": True}


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    await engine.register(websocket)
    try:
        while True:
            # Keep the connection alive and allow future control messages if needed.
            await websocket.receive_text()
    except WebSocketDisconnect:
        engine.unregister(websocket)
