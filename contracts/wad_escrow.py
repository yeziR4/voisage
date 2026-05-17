"""
VoiSage WAD Escrow Contract
-----------------------------
PyTeal smart contract for conditional WAD ASA escrow on Voi Network.

Features:
  - Accepts WAD deposits from a buyer
  - Stores release condition (price_below / price_above target)
  - Releases WAD to beneficiary when oracle confirms condition is met
  - Clawback/cancel by creator for emergency governance

Deploy:
    python wad_escrow.py   → generates approval.teal + clear.teal
    python deploy.py --network testnet --contract escrow
"""
from pyteal import (
    App, Assert, Bytes, Cond, Err, Global, If, Int, InnerTxnBuilder,
    Mode, OnCompletion, Seq, Subroutine, TealType, Txn, TxnField,
    TxnType, compileTeal, And, Not, Or, Btoi, Ed25519Verify,
    Concat, Len, Log, Return, ScratchVar, Suffix, abi
)


# ── Global state schema ───────────────────────────────────────────────────────
GLOBAL_INTS = 4    # wad_asa_id, target_price_microusd, escrow_amount, condition_code
GLOBAL_BYTES = 3   # creator, beneficiary, oracle_pubkey

# condition_code: 1 = price_below, 2 = price_above


def approval_program():
    """Main approval program for the WAD escrow application."""

    # ── Handlers ──────────────────────────────────────────────────────────────

    handle_creation = Seq(
        # Args: [0]=wad_asa_id, [1]=target_price_microusd, [2]=condition_code(1/2),
        #       [3]=beneficiary_address, [4]=oracle_pubkey
        Assert(Txn.application_args.length() == Int(5)),
        App.globalPut(Bytes("creator"), Txn.sender()),
        App.globalPut(Bytes("wad_asa_id"), Btoi(Txn.application_args[0])),
        App.globalPut(Bytes("target_price"), Btoi(Txn.application_args[1])),
        App.globalPut(Bytes("condition_code"), Btoi(Txn.application_args[2])),
        App.globalPut(Bytes("beneficiary"), Txn.application_args[3]),
        App.globalPut(Bytes("oracle_pubkey"), Txn.application_args[4]),
        App.globalPut(Bytes("escrow_amount"), Int(0)),
        App.globalPut(Bytes("fulfilled"), Int(0)),
        Int(1),
    )

    handle_deposit = Seq(
        # Paired with an inner asset transfer: the WAD deposit
        Assert(Not(App.globalGet(Bytes("fulfilled")))),
        App.globalPut(Bytes("escrow_amount"), App.globalGet(Bytes("escrow_amount")) + Txn.assets[0].asset_balance(Global.current_application_address())),
        Int(1),
    )

    handle_release = Seq(
        # Args: [1]=price_data_bytes (uint64 microusd as 8 bytes), [2]=oracle_sig (64 bytes)
        Assert(Not(App.globalGet(Bytes("fulfilled")))),
        Assert(Txn.application_args.length() >= Int(3)),

        # Verify oracle signature: Ed25519Verify(price_data, sig, oracle_pubkey)
        Assert(
            Ed25519Verify(
                Txn.application_args[1],
                Txn.application_args[2],
                App.globalGet(Bytes("oracle_pubkey")),
            )
        ),

        # Check condition
        If(App.globalGet(Bytes("condition_code")) == Int(1))
        .Then(
            # price_below: current_price <= target_price
            Assert(Btoi(Txn.application_args[1]) <= App.globalGet(Bytes("target_price")))
        )
        .Else(
            # price_above: current_price >= target_price
            Assert(Btoi(Txn.application_args[1]) >= App.globalGet(Bytes("target_price")))
        ),

        # Transfer WAD to beneficiary
        InnerTxnBuilder.Execute({
            TxnField.type_enum: TxnType.AssetTransfer,
            TxnField.xfer_asset: App.globalGet(Bytes("wad_asa_id")),
            TxnField.asset_amount: App.globalGet(Bytes("escrow_amount")),
            TxnField.asset_receiver: App.globalGet(Bytes("beneficiary")),
            TxnField.fee: Int(0),
        }),

        App.globalPut(Bytes("fulfilled"), Int(1)),
        Log(Bytes("WAD escrow released")),
        Int(1),
    )

    handle_cancel = Seq(
        # Only creator can cancel; refunds WAD back to creator
        Assert(Txn.sender() == App.globalGet(Bytes("creator"))),
        Assert(Not(App.globalGet(Bytes("fulfilled")))),

        InnerTxnBuilder.Execute({
            TxnField.type_enum: TxnType.AssetTransfer,
            TxnField.xfer_asset: App.globalGet(Bytes("wad_asa_id")),
            TxnField.asset_amount: App.globalGet(Bytes("escrow_amount")),
            TxnField.asset_receiver: App.globalGet(Bytes("creator")),
            TxnField.fee: Int(0),
        }),

        App.globalPut(Bytes("fulfilled"), Int(1)),
        Log(Bytes("WAD escrow cancelled")),
        Int(1),
    )

    # ── Router ────────────────────────────────────────────────────────────────
    program = Cond(
        [Txn.application_id() == Int(0), handle_creation],
        [Txn.on_completion() == OnCompletion.OptIn, Int(1)],
        [Txn.on_completion() == OnCompletion.CloseOut, Int(1)],
        [Txn.on_completion() == OnCompletion.UpdateApplication, Int(0)],
        [Txn.on_completion() == OnCompletion.DeleteApplication,
            Txn.sender() == App.globalGet(Bytes("creator"))],
        [
            And(
                Txn.on_completion() == OnCompletion.NoOp,
                Txn.application_args[0] == Bytes("deposit"),
            ),
            handle_deposit,
        ],
        [
            And(
                Txn.on_completion() == OnCompletion.NoOp,
                Txn.application_args[0] == Bytes("release"),
            ),
            handle_release,
        ],
        [
            And(
                Txn.on_completion() == OnCompletion.NoOp,
                Txn.application_args[0] == Bytes("cancel"),
            ),
            handle_cancel,
        ],
    )
    return program


def clear_program():
    return Int(1)


if __name__ == "__main__":
    print("Compiling WAD Escrow approval program...")
    approval_teal = compileTeal(approval_program(), mode=Mode.Application, version=8)
    with open("approval.teal", "w") as f:
        f.write(approval_teal)
    print("✅ approval.teal written")

    print("Compiling clear program...")
    clear_teal = compileTeal(clear_program(), mode=Mode.Application, version=8)
    with open("clear.teal", "w") as f:
        f.write(clear_teal)
    print("✅ clear.teal written")

    print(f"\nGlobal state schema: {GLOBAL_INTS} ints, {GLOBAL_BYTES} bytes")
    print("Deploy with: python deploy.py --network testnet --contract escrow")
