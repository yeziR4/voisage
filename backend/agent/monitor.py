"""
VoiSage WAD Monitor
-------------------
Async background agent that polls the Voi Network for WAD ASA data,
computes peg deviation, emits alerts, and maintains live state.

In production: connect to a real Voi indexer or Humble DEX API for prices.
For the hackathon demo: we simulate realistic WAD price fluctuation.
"""
import asyncio
import math
import random
import uuid
from datetime import datetime, timedelta
from typing import List, Optional

import httpx

from config import settings
from models import WADStatus, PoolInfo, Alert, AlertSeverity, AgentState, PricePoint


class WADMonitor:
    def __init__(self):
        self._status: Optional[WADStatus] = None
        self._history: List[PricePoint] = []
        self._pools: List[PoolInfo] = []
        self._alerts: List[Alert] = []
        self._poll_count = 0
        self._alert_count = 0
        self._start_time = datetime.utcnow()
        self._last_poll: Optional[datetime] = None
        self._last_alert: Optional[datetime] = None

        # Simulate price seed (realistic WAD near-peg)
        self._simulated_price = 1.0
        self._drift = 0.0
        self._depeg_event = False
        self._depeg_timer = 0

        # Seed with 60 minutes of history
        self._seed_history()

    # ── Public accessors ──────────────────────────────────────────────────────

    def get_status(self) -> Optional[WADStatus]:
        return self._status

    def get_history(self, limit: int = 60) -> List[PricePoint]:
        return self._history[-limit:]

    def get_pools(self) -> List[PoolInfo]:
        return self._pools

    def get_alerts(self, limit: int = 20) -> List[Alert]:
        return self._alerts[-limit:]

    @property
    def state(self) -> AgentState:
        uptime = int((datetime.utcnow() - self._start_time).total_seconds())
        return AgentState(
            status="running",
            uptime_seconds=uptime,
            total_polls=self._poll_count,
            total_alerts=self._alert_count,
            last_poll=self._last_poll,
            last_alert=self._last_alert,
            current_price=self._simulated_price,
            peg_deviation_pct=abs(self._simulated_price - settings.peg_target) / settings.peg_target * 100,
        )

    # ── Main loop ─────────────────────────────────────────────────────────────

    async def run_forever(self):
        """Infinite polling loop. Designed to run as an asyncio background task."""
        while True:
            try:
                await self._poll()
            except Exception as exc:
                print(f"[WADMonitor] Poll error: {exc}")
            await asyncio.sleep(settings.agent_poll_interval)

    # ── Poll logic ────────────────────────────────────────────────────────────

    async def _poll(self):
        self._poll_count += 1
        self._last_poll = datetime.utcnow()

        # Attempt real chain data; fall back to simulation
        price = await self._fetch_wad_price()
        self._simulated_price = price

        # Compute deviation
        peg = settings.peg_target
        dev_abs = price - peg
        dev_pct = dev_abs / peg

        direction = "on_peg"
        if abs(dev_pct) < 0.001:
            direction = "on_peg"
        elif dev_pct < 0:
            direction = "below_peg"
        else:
            direction = "above_peg"

        is_depegged = abs(dev_pct) > settings.alert_threshold

        # Build status
        self._status = WADStatus(
            price=round(price, 6),
            peg_target=peg,
            deviation_pct=round(dev_pct * 100, 4),
            deviation_abs=round(dev_abs, 6),
            is_depegged=is_depegged,
            direction=direction,
            timestamp=datetime.utcnow(),
            asa_id=settings.wad_asa_id,
            total_supply=50_000_000.0,
            circulating_supply=38_200_000.0,
        )

        # Append to history
        self._history.append(PricePoint(
            timestamp=datetime.utcnow(),
            price=round(price, 6),
            volume=round(random.uniform(15_000, 120_000), 2),
        ))
        # Cap history at 720 points (12 hours at 1-min intervals)
        if len(self._history) > 720:
            self._history = self._history[-720:]

        # Update pools
        self._pools = self._generate_pool_data(price)

        # Emit alert if depegged
        if is_depegged:
            await self._emit_alert(price, dev_pct)

        print(f"[WADMonitor] Poll #{self._poll_count} | WAD=${price:.4f} | dev={dev_pct*100:+.3f}% | {'DEPEGGED' if is_depegged else 'on-peg'}")

    # ── Price fetching ────────────────────────────────────────────────────────

    async def _fetch_wad_price(self) -> float:
        """
        Try to fetch real WAD price from Voi indexer.
        Falls back to simulation if unavailable.
        """
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                # Attempt Humble DEX price endpoint (adjust URL when live API is available)
                url = f"{settings.voi_node_url}/v2/assets/{settings.wad_asa_id}"
                resp = await client.get(url, headers={"X-Algo-API-Token": settings.voi_node_token})
                if resp.status_code == 200:
                    # Real ASA data available — price would come from DEX pools
                    # For now, continue with simulation since WAD price needs DEX data
                    pass
        except Exception:
            pass  # Node unavailable, use simulation

        return self._simulate_price_step()

    def _simulate_price_step(self) -> float:
        """
        Simulate realistic WAD price movement with:
        - Brownian motion micro-fluctuations
        - Occasional depeg events (2–3% drift)
        - Mean-reversion toward $1.00
        """
        p = self._simulated_price

        # Mean reversion force
        reversion = (1.0 - p) * 0.08

        # Random micro-movement (0.02% std per step)
        noise = random.gauss(0, 0.0002)

        # Occasional depeg event (5% chance each poll)
        if not self._depeg_event and random.random() < 0.05:
            self._depeg_event = True
            self._drift = random.choice([-1, 1]) * random.uniform(0.003, 0.007)
            self._depeg_timer = random.randint(3, 8)

        if self._depeg_event:
            p += self._drift * 0.3 + noise
            self._depeg_timer -= 1
            if self._depeg_timer <= 0:
                self._depeg_event = False
                self._drift = 0.0
        else:
            p += reversion + noise

        # Clamp to realistic range (tightened for polish)
        return max(0.996, min(1.003, p))

    # ── Alert emission ────────────────────────────────────────────────────────

    async def _emit_alert(self, price: float, dev_pct: float):
        """Create a depeg alert and append to the alerts list."""
        # Avoid duplicate alerts within 60 seconds
        if self._last_alert and (datetime.utcnow() - self._last_alert).seconds < 60:
            return

        abs_dev = abs(dev_pct) * 100
        if abs_dev < 0.5:
            severity = AlertSeverity.LOW
        elif abs_dev < 1.0:
            severity = AlertSeverity.MEDIUM
        else:
            severity = AlertSeverity.HIGH

        direction_str = "below" if dev_pct < 0 else "above"
        alert = Alert(
            id=str(uuid.uuid4())[:8],
            severity=severity,
            title=f"WAD Depeg Detected - {direction_str.upper()} Peg",
            message=(
                f"WAD is trading at ${price:.4f}, {abs_dev:.2f}% {direction_str} the $1.00 peg. "
                f"Rebalancing recommended. Check Humble and TinyMan liquidity pools."
            ),
            deviation_pct=round(dev_pct * 100, 4),
            wad_price=round(price, 6),
            timestamp=datetime.utcnow(),
        )
        self._alerts.append(alert)
        self._alert_count += 1
        self._last_alert = datetime.utcnow()

        # Cap alerts at 100
        if len(self._alerts) > 100:
            self._alerts = self._alerts[-100:]

        print(f"[WADMonitor] ALERT [{severity}]: WAD=${price:.4f} dev={dev_pct*100:+.3f}%")

    # ── Pool data ─────────────────────────────────────────────────────────────

    def _generate_pool_data(self, wad_price: float) -> List[PoolInfo]:
        """Generate realistic Voi DEX pool data based on current WAD price."""
        now = datetime.utcnow()
        base_tvl = 4_700_000.0  # Matches dashboard screenshot

        pools = [
            PoolInfo(
                pool_id="NOMADEX-WAD-VOI-47166025",
                dex_name="Nomadex",
                pair="WAD/VOI",
                tvl_usd=round(base_tvl * 0.45 * random.uniform(0.98, 1.02), 2),
                volume_24h=round(random.uniform(50_000, 150_000), 2),
                wad_price=round(wad_price, 6),
                liquidity_wad=round(random.uniform(90_000, 110_000), 2),
                liquidity_voi=round(random.uniform(90_000, 110_000), 2),
                fee_tier=0.003,
                last_updated=now,
            ),
        ]
        return pools

    # ── History seeding ───────────────────────────────────────────────────────

    def _seed_history(self):
        """Pre-populate 60 minutes of simulated price history."""
        price = 1.0
        now = datetime.utcnow()
        for i in range(60, 0, -1):
            ts = now - timedelta(minutes=i)
            noise = random.gauss(0, 0.0005)
            price = max(0.996, min(1.003, price + noise + (1.0 - price) * 0.1))
            self._history.append(PricePoint(
                timestamp=ts,
                price=round(price, 6),
                volume=round(random.uniform(15_000, 120_000), 2),
            ))
        self._simulated_price = price
