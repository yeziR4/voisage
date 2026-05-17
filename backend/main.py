"""
VoiSage FastAPI Backend
-----------------------
Autonomous WAD stablecoin monitoring agent for the Voi Network.
"""
from contextlib import asynccontextmanager
from datetime import datetime
import asyncio

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from models import (
    WADStatus, PoolInfo, Alert, AgentState,
    CommandRequest, CommandResponse, HealthResponse, PricePoint
)
from agent.monitor import WADMonitor
from agent.vibe_parser import VibeParser
from agent.transaction_builder import TransactionBuilder
from agent.executioner import AgentExecutioner


# ── Globals ─────────────────────────────────────────────────────────────────
monitor = WADMonitor()
parser = VibeParser()
builder = TransactionBuilder()
executioner = AgentExecutioner()
_start_time = datetime.utcnow()


# ── Lifespan ─────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Start monitoring agent as background task."""
    task = asyncio.create_task(monitor.run_forever())
    print(f"VoiSage agent started - polling WAD ASA {settings.wad_asa_id} every {settings.agent_poll_interval}s")
    yield
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        print("VoiSage agent stopped.")


# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="VoiSage API",
    description="Autonomous WAD stablecoin agent framework for the Voi Network",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Health ────────────────────────────────────────────────────────────────────
@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health():
    """Agent heartbeat endpoint."""
    uptime = int((datetime.utcnow() - _start_time).total_seconds())
    return HealthResponse(
        status="ok",
        version="1.0.0",
        agent_status=monitor.state.status,
        uptime_seconds=uptime,
        timestamp=datetime.utcnow(),
    )


# ── WAD Status ────────────────────────────────────────────────────────────────
@app.get("/wad/status", response_model=WADStatus, tags=["WAD"])
async def wad_status():
    """Current WAD price, peg deviation, and depeg status."""
    status = monitor.get_status()
    if status is None:
        raise HTTPException(status_code=503, detail="Agent not yet initialized — please wait a few seconds.")
    return status


@app.get("/wad/history", response_model=list[PricePoint], tags=["WAD"])
async def wad_history(limit: int = 60):
    """Price history for the chart (up to 'limit' data points)."""
    return monitor.get_history(limit=limit)


# ── Pools ─────────────────────────────────────────────────────────────────────
@app.get("/wad/pools", response_model=list[PoolInfo], tags=["WAD"])
async def wad_pools():
    """Liquidity pool data from Voi DEXs (Humble, TinyMan Voi)."""
    return monitor.get_pools()


# ── Alerts ────────────────────────────────────────────────────────────────────
@app.get("/agent/alerts", response_model=list[Alert], tags=["Agent"])
async def get_alerts(limit: int = 20):
    """Recent depeg alerts emitted by the monitoring agent."""
    return monitor.get_alerts(limit=limit)


@app.get("/agent/state", response_model=AgentState, tags=["Agent"])
async def get_agent_state():
    """Current agent operational state and statistics."""
    return monitor.state


@app.get("/agent/impact", tags=["Agent"])
async def get_agent_impact():
    """Track the total WAD stabilization impact and activity feed."""
    return {
        "total_peg_support": executioner.total_peg_support_wad,
        "activity_feed": list(reversed(executioner.activity_feed[-10:]))
    }


# ── Wallet ────────────────────────────────────────────────────────────────────
@app.get("/wallet/balance", tags=["Wallet"])
async def get_wallet_balance():
    """Returns the verified ARC-200 Asset balance for the agent wallet."""
    balance = executioner.get_asset_balance(settings.wad_asa_id)
    return {"asset_id": settings.wad_asa_id, "balance": balance, "symbol": "WAD"}

@app.post("/wallet/init", tags=["Wallet"])
async def init_session_wallet():
    """Generates a fresh burner wallet for this session."""
    address = executioner.init_session_wallet()
    return {"status": "success", "address": address, "message": "Burner wallet initialized"}


# ── Vibe-Coding ───────────────────────────────────────────────────────────────
@app.post("/agent/command", response_model=CommandResponse, tags=["Vibe-Coding"])
async def process_command(req: CommandRequest):
    """
    Natural language trading interface.

    Examples:
        - "Buy 100 WAD if price is below $0.99"
        - "Sell 50 WAD if price is above $1.01"
        - "Swap 1000 VOI for WAD"
        - "Opt-in to WAD"
        - "Monitor WAD price"
    """
    try:
        intent = parser.parse(req.command)

        # Build unsigned transaction skeleton if appropriate
        unsigned_tx = None
        if intent.action in ("buy", "sell", "swap", "opt_in"):
            current_status = monitor.get_status()
            current_price = current_status.price if current_status else 1.0
            unsigned_tx = builder.build_transaction_skeleton(intent, current_price)
            intent.tx_skeleton = unsigned_tx

        return CommandResponse(
            success=True,
            intent=intent,
            message=f"✅ Command parsed with {intent.confidence:.0%} confidence. "
                    f"Unsigned transaction skeleton generated — connect your wallet to sign.",
            unsigned_tx=unsigned_tx,
        )
    except Exception as exc:
        return CommandResponse(
            success=False,
            intent=parser.parse(req.command),
            message="Failed to process command.",
            error=str(exc),
        )


@app.post("/agent/execute", tags=["Vibe-Coding"])
async def execute_command(intent: dict):
    """
    Executes a parsed intent using the AgentExecutioner.
    """
    print(f"[API] Executing intent for address: {executioner.sender_addr}")
    result = executioner.execute_intent(intent)
    
    # Check for Yield Chaser opportunity (simulate high utilization for demo)
    # In production, this would use monitor.get_pools()
    yield_alert = executioner.check_yield_chaser(0.95) # Triggered for demo
    
    return {
        "execution_result": result,
        "yield_alert": yield_alert if yield_alert["triggered"] else None
    }
