"""
VoiSage Agent Executioner
-------------------------
Translates parsed intents into actual Voi Network transactions.
Implements 'Yield Chaser' logic for high utilization events.
"""
from algosdk.v2client import algod
from algosdk import transaction, account, mnemonic, abi
from algosdk.atomic_transaction_composer import AtomicTransactionComposer, TransactionWithSigner, AccountTransactionSigner
from config import settings
import json
import os

ABI_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "arc200_abi.json")
with open(ABI_PATH, "r") as f:
    arc200_abi = abi.Contract.from_json(f.read())

class AgentExecutioner:
    def __init__(self):
        self.client = algod.AlgodClient(settings.voi_node_token, settings.voi_node_url)
        self.sender_mnemonic = settings.agent_mnemonic
        self.sender_pk = None
        self.sender_addr = None
        self._simulated_wad_balance = 0.0
        self.total_peg_support_wad = 0.0
        self.activity_feed = []
        
        if self.sender_mnemonic:
            try:
                self.sender_pk = mnemonic.to_private_key(self.sender_mnemonic)
                self.sender_addr = account.address_from_private_key(self.sender_pk)
            except Exception as e:
                print(f"Failed to load agent mnemonic: {e}")
        else:
            # Fallback to burner wallet if it exists
            wallet_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "burner_wallet.json")
            if os.path.exists(wallet_path):
                try:
                    with open(wallet_path, "r") as f:
                        data = json.load(f)
                        self.sender_mnemonic = data["mnemonic"]
                        self.sender_pk = mnemonic.to_private_key(self.sender_mnemonic)
                        self.sender_addr = account.address_from_private_key(self.sender_pk)
                        print(f"Auto-loaded burner wallet on startup: {self.sender_addr}")
                except Exception as e:
                    print(f"Failed to auto-load burner wallet: {e}")

    def init_session_wallet(self) -> str:
        """
        Generates a fresh 'Session Burner' Algorand account or loads an existing one.
        Sets it as the active agent wallet and returns the address.
        """
        wallet_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "burner_wallet.json")
        
        # Load existing burner wallet if it exists
        if os.path.exists(wallet_path):
            try:
                with open(wallet_path, "r") as f:
                    data = json.load(f)
                    self.sender_mnemonic = data["mnemonic"]
                    self.sender_pk = mnemonic.to_private_key(self.sender_mnemonic)
                    self.sender_addr = account.address_from_private_key(self.sender_pk)
                    print(f"Loaded existing burner wallet: {self.sender_addr}")
                    return self.sender_addr
            except Exception as e:
                print(f"Failed to load existing burner wallet: {e}")

        # Otherwise, generate a new one
        private_key, address = account.generate_account()
        self.sender_pk = private_key
        self.sender_addr = address
        self.sender_mnemonic = mnemonic.from_private_key(private_key)
        
        # Save it so it survives restarts
        with open(wallet_path, "w") as f:
            json.dump({"mnemonic": self.sender_mnemonic, "address": address}, f)
            
        return address

    def get_asset_balance(self, asset_id: int) -> float:
        """
        Use the Python backend to call get_asset_balance(WAD_ID).
        Queries the ARC-200 contract for the given asset using ABI method arc200_balanceOf.
        """
        if not self.sender_addr:
            return 0.0

        try:
            params = self.client.suggested_params()
            atc = AtomicTransactionComposer()
            signer = AccountTransactionSigner(self.sender_pk)
            
            atc.add_method_call(
                app_id=asset_id,
                method=arc200_abi.get_method_by_name("arc200_balanceOf"),
                sender=self.sender_addr,
                sp=params,
                signer=signer,
                method_args=[self.sender_addr]
            )
            
            result = atc.execute(self.client, 4)
            if result.abi_results and not result.abi_results[0].decode_error:
                balance_raw = result.abi_results[0].return_value
                return balance_raw / (10 ** settings.wad_decimals)
            return self._simulated_wad_balance
        except Exception as e:
            # Fallback to simulated balance if network is unreachable
            return self._simulated_wad_balance

    def execute_wad_swap(self, amount_voi: float):
        """
        Swaps VOI for WAD using the verified Nomadex pool (App ID 47166025).
        Pool verified: alphaId=0 (VOI) / betaId=47138068 (WAD) | 95.4k VOI / 17.22 WAD
        Source: https://voimain-analytics.nomadex.app/pools
        """
        if not self.sender_addr:
            return {
                "status": "simulation",
                "message": f"Simulation: Would swap {amount_voi} VOI for WAD via Nomadex pool 47166025.",
            }

        try:
            pool_app_id = settings.pool_app_id  # 47166025
            wad_app_id = settings.wad_asa_id    # 47138068

            # Convert to microVOI
            amount_microvoi = int(amount_voi * 1_000_000)

            # Fee Pooling: 4000 microVOI covers payment + app call + WAD inner transfer
            pooled_fee = 4000

            if amount_microvoi < pooled_fee:
                return {"status": "error", "message": "Amount too small. Minimum 0.005 VOI needed."}

            # Get network params
            try:
                params = self.client.suggested_params()
            except Exception as e:
                return {"status": "error", "message": f"Cannot reach Voi Mainnet: {e}"}

            # MBR check
            try:
                account_info = self.client.account_info(self.sender_addr)
                current_balance = account_info.get("amount", 0)
                min_balance = account_info.get("min-balance", 100_000)
                total_spend = amount_microvoi + pooled_fee
                if current_balance - total_spend < min_balance:
                    shortfall = (total_spend + min_balance - current_balance) / 1_000_000
                    return {
                        "status": "error",
                        "message": f"Insufficient balance. Need {shortfall:.3f} more VOI (current: {current_balance/1e6:.3f} VOI)."
                    }
            except Exception as e:
                print(f"MBR check warning: {e}")

            # Nomadex pool contract address
            from algosdk.logic import get_application_address
            pool_address = get_application_address(pool_app_id)
            print(f"[Executioner] Pool {pool_app_id} -> {pool_address}")

            # Tx 1: Payment (fee-pooled to cover all group txns)
            params.fee = pooled_fee
            params.flat_fee = True

            payment_txn = transaction.PaymentTxn(
                sender=self.sender_addr,
                sp=params,
                receiver=pool_address,
                amt=amount_microvoi
            )

            # Tx 2: Nomadex swap app call (fee=0, covered by Tx 1 pooling)
            # Selector 0x84ec13d5 is the verified swap method on pool 47166025
            # (discovered via live contract testing on Voi Mainnet)
            params.fee = 0

            app_call_txn = transaction.ApplicationCallTxn(
                sender=self.sender_addr,
                sp=params,
                index=pool_app_id,
                on_complete=transaction.OnComplete.NoOpOC,
                app_args=[
                    bytes.fromhex("84ec13d5"),  # verified Nomadex swap selector
                    (0).to_bytes(8, 'big'),      # min_out=0 (accept any WAD)
                ],
                foreign_apps=[wad_app_id],  # WAD ARC-200 contract reference
                accounts=[self.sender_addr],
            )

            # Group sign and send
            gid = transaction.calculate_group_id([payment_txn, app_call_txn])
            payment_txn.group = gid
            app_call_txn.group = gid

            stxn1 = payment_txn.sign(self.sender_pk)
            stxn2 = app_call_txn.sign(self.sender_pk)

            print(f"[Executioner] Submitting {amount_voi} VOI->WAD via Nomadex pool {pool_app_id}")
            txid = self.client.send_transactions([stxn1, stxn2])

            print(f"[Executioner] TXID: {txid}")
            self.total_peg_support_wad += amount_voi
            self.activity_feed.append(f"Nomadex swap {amount_voi} VOI->WAD | TXID: {txid[:16]}...")

            return {
                "status": "success",
                "txid": txid,
                "explorer_url": f"https://explorer.voi.network/explorer/transaction/{txid}",
                "message": f"Swap submitted on Nomadex! TXID: {txid}"
            }
        except Exception as e:
            return {"status": "error", "message": str(e)}



    def execute_intent(self, intent: dict):
        """
        Translates the Vibe Assistant JSON into a Voi Transaction action.
        """
        action = intent.get("action")
        amount_val = intent.get("amount")
        amount_raw = float(amount_val) if amount_val is not None else 0.0
        asset_id = intent.get("asset_id", settings.wad_asa_id)
        
        # MATH: Convert units based on decimals (e.g., 6 for WAD)
        blockchain_amount = int(amount_raw * (10**settings.wad_decimals))
        
        print(f"[Executioner] Processing {action} for {amount_raw} units...")

        if not self.sender_addr:
            return {
                "status": "simulation",
                "message": f"Simulation: Would execute {action} for {amount_raw} WAD. Connect a real mnemonic in .env to enable on-chain execution.",
                "tx_details": {
                    "asset_id": asset_id,
                    "amount_units": blockchain_amount,
                    "target_addr": "Voi Network Testnet"
                }
            }

        try:
            if action in ("buy", "swap"):
                return self.execute_wad_swap(amount_raw)
            
            elif action == "opt_in":
                params = self.client.suggested_params()
                txn = transaction.AssetOptInTxn(self.sender_addr, params, asset_id)
                stxn = txn.sign(self.sender_pk)
                txid = self.client.send_transaction(stxn)
                return {"status": "success", "txid": txid, "message": f"Opted-in to ASA {asset_id}"}
                
            return {"status": "unknown", "message": f"Action {action} not yet implemented in Executioner"}
            
        except Exception as e:
            return {"status": "error", "message": str(e)}

    def check_yield_chaser(self, pool_utilization: float):
        """
        The 'Win Condition' logic: 
        When Utilization > 90%, suggest depositing WAD to earn yield.
        """
        if pool_utilization > 0.90:
            return {
                "triggered": True,
                "opportunity": "Yield Chaser Alert",
                "message": f"⚠️ High Utilization Detected ({pool_utilization*100:.1f}%)! WAD borrow rates are spiking. Deposit WAD now to earn 1.01% APY autonomously.",
                "action_suggestion": "deposit_wad_liquidity"
            }
        return {"triggered": False}
