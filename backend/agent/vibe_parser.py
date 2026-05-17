"""
VoiSage Vibe Parser
-------------------
Natural language → structured ParsedIntent converter.
"""
import re
from typing import Optional
from models import ParsedIntent


class VibeParser:
    _AMT = r"(\d[\d,]*(?:\.\d+)?(?:[kKmM])?)"
    _PRICE = r"\$?(\d+(?:\.\d+)?)"
    _ASSET = r"(WAD|VOI|USDC|ALGO)"

    PATTERNS = [
        {
            "regex": re.compile(
                rf"(?:buy|purchase|acquire)\s+{_ASSET}\s+with\s+{_AMT}\s+{_ASSET}",
                re.IGNORECASE,
            ),
            "action": "buy",
            "groups": ("target_asset", "amount", "asset"),
            "cond_type": "always",
        },
        {
            "regex": re.compile(
                rf"(?:buy|purchase|acquire|execute\s+a\s+buy).*?{_AMT}\s+{_ASSET}"
                rf"(?:\s+(?:if|when)\s+(?:price|wad)\s+(?:is\s+)?(?:below|under|<)\s+{_PRICE})?",
                re.IGNORECASE,
            ),
            "action": "buy",
            "groups": ("amount", "asset", "cond_price"),
            "cond_type": "price_below",
        },
        {
            "regex": re.compile(
                rf"(?:sell|dump|exit|execute\s+a\s+sell).*?{_AMT}\s+{_ASSET}"
                rf"(?:\s+(?:if|when)\s+(?:price|wad)\s+(?:is\s+)?(?:above|over|>)\s+{_PRICE})?",
                re.IGNORECASE,
            ),
            "action": "sell",
            "groups": ("amount", "asset", "cond_price"),
            "cond_type": "price_above",
        },
        {
            "regex": re.compile(
                rf"(?:swap|exchange|convert|trade|execute\s+a\s+trade).*?{_AMT}\s+{_ASSET}\s+(?:for|to|into)\s+{_ASSET}",
                re.IGNORECASE,
            ),
            "action": "swap",
            "groups": ("amount", "asset", "target_asset"),
        },
        {
            "regex": re.compile(
                rf"(?:opt[- ]?in|enable|add)\s+(?:to\s+)?{_ASSET}",
                re.IGNORECASE,
            ),
            "action": "opt_in",
            "groups": ("asset",),
        },
        {
            "regex": re.compile(r"(?:check|show|get)\s+(?:my\s+)?(?:wad\s+)?balance", re.IGNORECASE),
            "action": "check_balance",
            "groups": (),
        },
        {
            "regex": re.compile(r"(?:monitor|watch|track|alert)\s+(?:wad\s+)?(?:price)?", re.IGNORECASE),
            "action": "monitor",
            "groups": (),
        },
        {
            "regex": re.compile(r"(?:status|info|stats|what\s+is\s+wad)", re.IGNORECASE),
            "action": "status",
            "groups": (),
        },
    ]

    def parse(self, raw: str) -> ParsedIntent:
        for pattern in self.PATTERNS:
            m = pattern["regex"].search(raw)
            if m:
                groups = m.groups()
                action = pattern["action"]
                names = pattern["groups"]
                amount = None
                asset = "WAD"
                target_asset = None
                condition_type = None
                condition_value = None

                for i, name in enumerate(names):
                    val = groups[i] if i < len(groups) else None
                    if val is None:
                        continue
                    if name == "amount":
                        amount = self._parse_amount(val)
                    elif name == "asset":
                        asset = val.upper()
                    elif name == "target_asset":
                        target_asset = val.upper()
                    elif name == "cond_price":
                        condition_value = float(val)
                        condition_type = pattern.get("cond_type")

                if action in ("buy", "sell") and condition_value is None:
                    condition_type = "always"

                confidence = 0.5
                if amount is not None:
                    confidence += 0.2
                if condition_value is not None:
                    confidence += 0.15
                if action in ("buy", "sell", "swap"):
                    confidence += 0.1

                note = f"{action.upper()} {amount or '?'} {asset}"
                if target_asset:
                    note += f" → {target_asset}"
                if condition_value:
                    note += f" @ ${condition_value:.3f} trigger"

                return ParsedIntent(
                    raw_input=raw,
                    action=action,
                    asset=asset,
                    amount=amount,
                    condition_type=condition_type,
                    condition_value=condition_value,
                    target_asset=target_asset,
                    confidence=min(round(confidence, 2), 0.99),
                    notes=note,
                )

        return ParsedIntent(
            raw_input=raw,
            action="unknown",
            asset="WAD",
            confidence=0.10,
            notes="Command not recognized. Try: 'Buy 100 WAD if price is below $0.99'",
        )

    def _parse_amount(self, s: str) -> Optional[float]:
        s = s.replace(",", "").replace('o', '0').replace('O', '0')
        if s.lower().endswith("k"):
            return float(s[:-1]) * 1_000
        if s.lower().endswith("m"):
            return float(s[:-1]) * 1_000_000
        try:
            return float(s)
        except ValueError:
            return None
