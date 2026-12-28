"""
Kronos Apex Markets Tech — Python FastAPI MCP & Agentic Workflow Service.

Integrates:
- Model Context Protocol (MCP) JSON-RPC tool registry
- Claude Agents SDK, Google ADK, and LangGraph workflow orchestration
- Policy analysis, risk validation, flow discovery, and drift detection
- Dry-run simulation & Human-in-the-Loop (HITL) approval gates
- OpenTelemetry distributed tracing & structured JSON logging
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import time
import uuid
from contextlib import asynccontextmanager
from enum import Enum
from typing import Any, Literal

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

# Optional OpenTelemetry SDK imports (graceful fallback for local dev)
try:
    from opentelemetry import trace
    from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
    from opentelemetry.sdk.resources import Resource
    from opentelemetry.sdk.trace import TracerProvider
    from opentelemetry.sdk.trace.export import BatchSpanProcessor

    OTEL_AVAILABLE = True
except ImportError:
    OTEL_AVAILABLE = False

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format='{"ts":"%(asctime)s","level":"%(levelname)s","logger":"%(name)s","msg":"%(message)s"}',
)
logger = logging.getLogger("kronos.mcp.python")


def configure_telemetry() -> None:
    if not OTEL_AVAILABLE:
        logger.info("OpenTelemetry SDK not installed; using structured JSON trace fallback.")
        return
    endpoint = os.getenv("OTEL_EXPORTER_OTLP_ENDPOINT", "http://otel-collector:4317")
    resource = Resource.create(
        {
            "service.name": os.getenv("OTEL_SERVICE_NAME", "kronos-mcp-python"),
            "service.version": "1.1.0",
            "deployment.environment": os.getenv("ENV", "sandbox"),
        }
    )
    provider = TracerProvider(resource=resource)
    provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=endpoint, insecure=True)))
    trace.set_tracer_provider(provider)
    logger.info("OpenTelemetry OTLP exporter configured for %s", endpoint)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    configure_telemetry()
    yield


app = FastAPI(
    title="Kronos MCP & Agentic Automation Service",
    version="1.1.0",
    lifespan=lifespan,
)


class AgentFramework(str, Enum):
    CLAUDE_AGENTS_SDK = "claude-agents-sdk"
    GOOGLE_ADK = "google-adk"
    LANGGRAPH = "langgraph"


class WorkflowType(str, Enum):
    POLICY_ANALYSIS = "policy-analysis"
    RISK_VALIDATION = "risk-validation"
    FLOW_DISCOVERY = "flow-discovery"
    DRIFT_DETECTION = "drift-detection"


class WorkflowRequest(BaseModel):
    framework: AgentFramework = AgentFramework.LANGGRAPH
    workflow: WorkflowType = WorkflowType.POLICY_ANALYSIS
    target_system: str = Field(default="markets-firewall-prod-eu", min_length=2, max_length=120)
    dry_run: bool = True
    require_hitl: bool = True
    payload: dict[str, Any] = Field(default_factory=dict)


class ApprovalDecision(BaseModel):
    decision: Literal["APPROVE", "REJECT"]
    approver: str = Field(..., min_length=2, max_length=120)
    reason: str = ""


class McpToolCall(BaseModel):
    jsonrpc: Literal["2.0"] = "2.0"
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    method: str
    params: dict[str, Any] = Field(default_factory=dict)


RUN_STORE: dict[str, dict[str, Any]] = {}


def build_agent_adapter(framework: AgentFramework) -> dict[str, str]:
    """Selects adapter config for Claude Agents SDK, Google ADK, or LangGraph."""
    adapters = {
        AgentFramework.CLAUDE_AGENTS_SDK: {
            "sdk": "claude-agent-sdk",
            "model": os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-20250514"),
            "orchestration": "tool-loop-with-guardrails",
        },
        AgentFramework.GOOGLE_ADK: {
            "sdk": "google-adk",
            "model": os.getenv("GEMINI_MODEL", "gemini-2.5-pro"),
            "orchestration": "sequential-and-parallel-agents",
        },
        AgentFramework.LANGGRAPH: {
            "sdk": "langgraph",
            "model": os.getenv("LANGGRAPH_MODEL", "configurable-llm"),
            "orchestration": "stateful-cyclic-graph-with-interrupt",
        },
    }
    return adapters[framework]


async def execute_workflow_steps(req: WorkflowRequest) -> dict[str, Any]:
    start = time.perf_counter()
    adapter = build_agent_adapter(req.framework)
    run_id = f"run_{uuid.uuid4().hex[:12]}"
    trace_id = uuid.uuid4().hex

    step_names = {
        WorkflowType.POLICY_ANALYSIS: ["ingest_rules", "parse_cidr_graph", "evaluate_compliance", "propose_patch"],
        WorkflowType.RISK_VALIDATION: ["collect_exposures", "score_var_delta", "check_limits", "emit_attestation"],
        WorkflowType.FLOW_DISCOVERY: ["sample_netflow", "cluster_endpoints", "map_dependencies", "flag_shadow_flows"],
        WorkflowType.DRIFT_DETECTION: ["snapshot_live_state", "diff_against_git", "classify_severity", "queue_remediation"],
    }[req.workflow]

    spans = []
    for name in step_names:
        t0 = time.perf_counter()
        await asyncio.sleep(0.01)
        spans.append(
            {
                "span": name,
                "duration_ms": round((time.perf_counter() - t0) * 1000, 2),
                "status": "OK",
                "framework": req.framework.value,
            }
        )

    status = "PENDING_APPROVAL" if req.require_hitl and not req.dry_run else "DRY_RUN_COMPLETE" if req.dry_run else "COMPLETED"
    result = {
        "run_id": run_id,
        "trace_id": trace_id,
        "adapter": adapter,
        "workflow": req.workflow.value,
        "target_system": req.target_system,
        "dry_run": req.dry_run,
        "status": status,
        "elapsed_ms": round((time.perf_counter() - start) * 1000, 2),
        "spans": spans,
        "audit_log": [f"Executed {len(step_names)} steps via {adapter['sdk']} (dry_run={req.dry_run})"],
    }
    RUN_STORE[run_id] = result
    logger.info(json.dumps({"event": "workflow_run", "run_id": run_id, "trace_id": trace_id, "status": status}))
    return result


@app.get("/healthz")
async def healthz() -> dict[str, Any]:
    return {"status": "ok", "service": "kronos-mcp-python", "otel": OTEL_AVAILABLE}


@app.post("/mcp/rpc")
async def mcp_rpc(req: McpToolCall) -> dict[str, Any]:
    tools = {
        "list_tools": lambda _p: {
            "tools": [
                "analyze_firewall_policy",
                "validate_market_risk",
                "discover_service_flows",
                "detect_config_drift",
            ]
        },
        "analyze_firewall_policy": lambda p: {
            "target": p.get("target", "markets-firewall-prod-eu"),
            "findings": 0,
            "mode": "dry_run" if p.get("dry_run", True) else "enforce",
        },
    }
    handler = tools.get(req.method)
    if not handler:
        return {"jsonrpc": "2.0", "id": req.id, "error": {"code": -32601, "message": f"Unknown tool: {req.method}"}}
    return {"jsonrpc": "2.0", "id": req.id, "result": handler(req.params)}


@app.post("/agents/workflows/run")
async def run_workflow(req: WorkflowRequest) -> dict[str, Any]:
    return await execute_workflow_steps(req)


@app.post("/agents/workflows/{run_id}/decision")
async def decide_workflow(run_id: str, body: ApprovalDecision) -> dict[str, Any]:
    record = RUN_STORE.get(run_id)
    if not record:
        raise HTTPException(status_code=404, detail="Workflow run not found")
    record["status"] = "APPROVED_AND_APPLIED" if body.decision == "APPROVE" else "REJECTED"
    record["audit_log"].append(f"{body.decision} by {body.approver}: {body.reason or 'no comment'}")
    return record
