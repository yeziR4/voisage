"""
VoiSage Transaction Builder
----------------------------
Builds Algorand transaction skeletons using algosdk.
Returns unsigned transaction dicts for client-side wallet signing.
"""
from typing import Optional, Dict, Any
from algosdk import transaction, constants
from algosdk.transaction import AssetTransferTxn, PaymentTxn
from config import settings
from models import ParsedIntent


# Placeholder suggested params (in production: fetch from algod client)
def _suggested_params_dict() -> Dict[str, Any]:
    return {
        "flat_fee": True,
        "fee": 1000,          # 0.001 VOI (microVOI)
        "first": 1,           # placeholder round
        "last": 1001,
        "gh": "SGO1GKSzyE7IEPItTxCByw9x8FmnrCDexi9/cOUJOiI=",  # Voi testnet genesis hash placeholder
        "gen": "voi-testnet-v1.0",
    }


class TransactionBuilder:
    """Builds unsigned Algorand/Voi transactions for WAD operations."""

    def build_transaction_skeleton(
        self, intent: ParsedIntent, current_price: float
    ) -> Optional[Dict[str, Any]]:
        """
        Given a parsed intent, return a transaction skeleton dict.
        The dict contains all fields needed to construct and sign the transaction
        in the frontend with Defly Wallet or WalletConnect.
        """
        action = intent.action

        if action == "opt_in":
            return self._opt_in_skeleton(intent)
        elif action in ("buy", "sell"):
            return self._conditional_swap_skeleton(intent, current_price)
        elif action == "swap":
            return self._direct_swap_skeleton(intent, current_price)
        elif action == "check_balance":
            return {"type": "query", "asa_id": settings.wad_asa_id, "note": "Balance query — no transaction needed"}
        elif action == "monitor":
            return {"type": "alert_setup", "threshold_pct": settings.alert_threshold * 100}
        return None

    def _opt_in_skeleton(self, intent: ParsedIntent) -> Dict[str, Any]:
        """ASA opt-in: zero-amount self-transfer of WAD ASA."""
        return {
            "type": "axfer",
            "description": f"Opt-in to WAD ASA (ID: {settings.wad_asa_id})",
            "fields": {
                "xfer_asset": settings.wad_asa_id,
                "asset_amount": 0,
                "asset_receiver": "<YOUR_ADDRESS>",  # replaced by wallet
                "sender": "<YOUR_ADDRESS>",
                "fee": 1000,
                "note": b"VoiSage opt-in".hex(),
            },
            "signing_note": "Sign this transaction in your Defly/WalletConnect wallet to opt-in to WAD.",
        }

    def _conditional_swap_skeleton(
        self, intent: ParsedIntent, current_price: float
    ) -> Dict[str, Any]:
        """Buy or Sell WAD with optional price condition."""
        action = intent.action
        amount_wad = intent.amount or 0.0
        # WAD has 6 decimals on Voi (ASA standard)
        amount_base_units = int(amount_wad * 1_000_000)

        condition_met = False
        if intent.condition_type == "price_below" and intent.condition_value:
            condition_met = current_price < intent.condition_value
        elif intent.condition_type == "price_above" and intent.condition_value:
            condition_met = current_price > intent.condition_value
        elif intent.condition_type == "always":
            condition_met = True

        voi_equivalent = amount_wad / current_price if current_price > 0 else 0
        voi_microunits = int(voi_equivalent * 1_000_000)

        return {
            "type": "atomic_swap",
            "description": (
                f"{'Buy' if action == 'buy' else 'Sell'} {amount_wad:,.0f} WAD "
                f"({'condition MET ✅' if condition_met else 'condition NOT met ⚠️'})"
            ),
            "condition": {
                "type": intent.condition_type,
                "threshold": intent.condition_value,
                "current_price": current_price,
                "condition_met": condition_met,
            },
            "fields": {
                "leg_1": {
                    "type": "pay" if action == "buy" else "axfer",
                    "description": f"{'Send VOI' if action == 'buy' else 'Send WAD'}",
                    "amount": voi_microunits if action == "buy" else amount_base_units,
                    "asset_id": None if action == "buy" else settings.wad_asa_id,
                    "sender": "<YOUR_ADDRESS>",
                    "receiver": "<DEX_POOL_ADDRESS>",
                },
                "leg_2": {
                    "type": "axfer" if action == "buy" else "pay",
                    "description": f"{'Receive WAD' if action == 'buy' else 'Receive VOI'}",
                    "amount": amount_base_units if action == "buy" else voi_microunits,
                    "asset_id": settings.wad_asa_id if action == "buy" else None,
                    "sender": "<DEX_POOL_ADDRESS>",
                    "receiver": "<YOUR_ADDRESS>",
                },
            },
            "fee": 2000,
            "slippage_pct": 0.5,
            "signing_note": (
                "This is an atomic group transaction. "
                "Submit through Humble DEX or TinyMan Voi for execution."
                + (f" ⚠️ Condition not yet met (WAD=${current_price:.4f})." if not condition_met else "")
            ),
        }

    def _direct_swap_skeleton(
        self, intent: ParsedIntent, current_price: float
    ) -> Dict[str, Any]:
        """Immediate VOI↔WAD swap."""
        from_asset = intent.asset
        to_asset = intent.target_asset or ("WAD" if from_asset == "VOI" else "VOI")
        amount = intent.amount or 0.0

        if from_asset == "VOI":
            from_units = int(amount * 1_000_000)
            to_units = int(amount / current_price * 1_000_000)
        else:
            from_units = int(amount * 1_000_000)
            to_units = int(amount * current_price * 1_000_000)

        return {
            "type": "atomic_swap",
            "description": f"Swap {amount:,.0f} {from_asset} → {to_asset}",
            "fields": {
                "from_asset": from_asset,
                "from_asset_id": None if from_asset == "VOI" else settings.wad_asa_id,
                "from_amount": from_units,
                "to_asset": to_asset,
                "to_asset_id": None if to_asset == "VOI" else settings.wad_asa_id,
                "to_amount_estimate": to_units,
                "sender": "<YOUR_ADDRESS>",
                "pool": "<HUMBLE_DEX_POOL>",
            },
            "fee": 2000,
            "slippage_pct": 0.5,
            "current_rate": f"1 {from_asset} = {1/current_price if from_asset=='VOI' else current_price:.4f} {to_asset}",
            "signing_note": "Submit this swap through Humble DEX or TinyMan Voi.",
        }
