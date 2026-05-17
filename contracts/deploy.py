"""
VoiSage Contract Deployment Script
-------------------------------------
Compiles and deploys PyTeal contracts to Voi Network testnet or mainnet.

Usage:
    python deploy.py --network testnet --contract escrow
    python deploy.py --network testnet --contract swap
    python deploy.py --dry-run --contract escrow
"""
import argparse
import os
import sys
from typing import Optional

try:
    from algosdk import account, mnemonic, transaction
    from algosdk.v2client import algod
    from pyteal import compileTeal, Mode
except ImportError:
    print("Missing dependencies. Run: pip install algosdk pyteal")
    sys.exit(1)

# Node configs
NETWORKS = {
    "testnet": {
        "url": "https://testnet-api.voi.nodly.io",
        "token": "",
        "genesis": "voitest-v1",
    },
    "mainnet": {
        "url": "https://mainnet-api.voi.nodly.io",
        "token": "",
        "genesis": "voimain-v1.0",
    },
}


def get_algod_client(network: str) -> algod.AlgodClient:
    cfg = NETWORKS[network]
    return algod.AlgodClient(cfg["token"], cfg["url"])


def compile_contract(contract_name: str) -> tuple[bytes, bytes]:
    """Compile the named contract and return (approval_bytes, clear_bytes)."""
    if contract_name == "escrow":
        from wad_escrow import approval_program, clear_program
        from pyteal import compileTeal, Mode
        approval_teal = compileTeal(approval_program(), mode=Mode.Application, version=8)
        clear_teal = compileTeal(clear_program(), mode=Mode.Application, version=8)
    elif contract_name == "swap":
        from wad_swap import swap_approval_program, swap_clear_program
        from pyteal import compileTeal, Mode
        approval_teal = compileTeal(swap_approval_program(), mode=Mode.Application, version=8)
        clear_teal = compileTeal(swap_clear_program(), mode=Mode.Application, version=8)
    else:
        raise ValueError(f"Unknown contract: {contract_name}")

    return approval_teal.encode(), clear_teal.encode()


def deploy_contract(
    client: algod.AlgodClient,
    creator_mnemonic: str,
    approval_teal: bytes,
    clear_teal: bytes,
    global_ints: int,
    global_bytes: int,
    local_ints: int = 0,
    local_bytes: int = 0,
) -> int:
    """Deploy application and return app_id."""
    private_key = mnemonic.to_private_key(creator_mnemonic)
    creator_address = account.address_from_private_key(private_key)

    # Compile TEAL via algod
    approval_result = client.compile(approval_teal.decode())
    clear_result = client.compile(clear_teal.decode())

    approval_program_b64 = approval_result["result"]
    clear_program_b64 = clear_result["result"]

    import base64
    approval_bytes = base64.b64decode(approval_program_b64)
    clear_bytes = base64.b64decode(clear_program_b64)

    sp = client.suggested_params()
    txn = transaction.ApplicationCreateTxn(
        sender=creator_address,
        sp=sp,
        on_complete=transaction.OnComplete.NoOpOC,
        approval_program=approval_bytes,
        clear_program=clear_bytes,
        global_schema=transaction.StateSchema(global_ints, global_bytes),
        local_schema=transaction.StateSchema(local_ints, local_bytes),
    )

    signed = txn.sign(private_key)
    tx_id = client.send_transaction(signed)
    print(f"Deployment tx: {tx_id}")

    result = transaction.wait_for_confirmation(client, tx_id, 4)
    app_id = result["application-index"]
    print(f"✅ Contract deployed! App ID: {app_id}")
    return app_id


def main():
    parser = argparse.ArgumentParser(description="VoiSage Contract Deployer")
    parser.add_argument("--network", choices=["testnet", "mainnet"], default="testnet")
    parser.add_argument("--contract", choices=["escrow", "swap"], required=True)
    parser.add_argument("--dry-run", action="store_true", help="Compile only, do not deploy")
    args = parser.parse_args()

    print(f"🔨 Compiling {args.contract} contract...")
    approval_bytes, clear_bytes = compile_contract(args.contract)
    print(f"✅ Compilation successful ({len(approval_bytes)} bytes approval, {len(clear_bytes)} bytes clear)")

    # Save compiled TEAL
    with open(f"{args.contract}_compiled.teal", "wb") as f:
        f.write(approval_bytes)
    print(f"Saved to {args.contract}_compiled.teal")

    if args.dry_run:
        print("Dry run complete — no deployment performed.")
        return

    creator_mnemonic = os.environ.get("CREATOR_MNEMONIC")
    if not creator_mnemonic:
        print("❌ Set CREATOR_MNEMONIC environment variable to deploy.")
        sys.exit(1)

    client = get_algod_client(args.network)
    print(f"Connecting to Voi {args.network}...")

    global_ints = 5 if args.contract == "swap" else 4
    global_bytes = 2 if args.contract == "swap" else 3

    app_id = deploy_contract(
        client, creator_mnemonic, approval_bytes, clear_bytes,
        global_ints, global_bytes
    )
    print(f"\n🎉 {args.contract.upper()} contract live on Voi {args.network}!")
    print(f"App ID: {app_id}")
    print(f"Explorer: https://explorer.voi.network/explorer/application/{app_id}")


if __name__ == "__main__":
    main()
