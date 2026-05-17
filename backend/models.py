from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


class AlertSeverity(str, Enum):
    INFO = "info"
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class WADStatus(BaseModel):
    price: float
    peg_target: float
    deviation_pct: float
    deviation_abs: float
    is_depegged: bool
    direction: str  # "above_peg", "below_peg", "on_peg"
    timestamp: datetime
    asa_id: int
    total_supply: Optional[float] = None
    circulating_supply: Optional[float] = None


class PoolInfo(BaseModel):
    pool_id: str
    dex_name: str
    pair: str
    tvl_usd: float
    volume_24h: float
    wad_price: float
    liquidity_wad: float
    liquidity_voi: float
    fee_tier: float = 0.003
    last_updated: datetime


class PricePoint(BaseModel):
    timestamp: datetime
    price: float
    volume: float


class Alert(BaseModel):
    id: str
    severity: AlertSeverity
    title: str
    message: str
    deviation_pct: float
    wad_price: float
    timestamp: datetime
    resolved: bool = False
    resolved_at: Optional[datetime] = None


class AgentState(BaseModel):
    status: str  # "running", "paused", "error"
    uptime_seconds: int
    total_polls: int
    total_alerts: int
    last_poll: Optional[datetime]
    last_alert: Optional[datetime]
    current_price: float
    peg_deviation_pct: float


class ParsedIntent(BaseModel):
    raw_input: str
    action: str          # buy, sell, swap, monitor, opt_in, check_balance
    asset: str           # WAD, VOI, etc.
    amount: Optional[float] = None
    condition_type: Optional[str] = None   # price_below, price_above, always, none
    condition_value: Optional[float] = None
    target_asset: Optional[str] = None    # for swap: destination asset
    confidence: float
    tx_skeleton: Optional[Dict[str, Any]] = None
    notes: Optional[str] = None


class CommandRequest(BaseModel):
    command: str


class CommandResponse(BaseModel):
    success: bool
    intent: ParsedIntent
    message: str
    unsigned_tx: Optional[Dict[str, Any]] = None
    error: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    version: str
    agent_status: str
    uptime_seconds: int
    timestamp: datetime
