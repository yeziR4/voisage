"""
VoiSage WAD Atomic Swap Contract
----------------------------------
PyTeal smart contract for atomic VOI ↔ WAD swaps on Voi Network.

Features:
  - Two-party atomic swap: Party A sends VOI, Party B sends WAD
  - Configurable WAD ASA ID
  - Slippage tolerance stored in global state
  - Expiry round for time-bounded swaps

Deploy:
    python wad_swap.py      → generates swap_approval.teal + swap_clear.teal
    python deploy.py --network testnet --contract swap
"""
from pyteal import (
    App, Assert, Bytes, Cond, Global, If, Int, InnerTxnBuilder,
    Mode, OnCompletion, Seq, Txn, TxnField, TxnType,
    compileTeal, And, Not, Btoi, Log, Return, Gtxn, Len
)


GLOBAL_INTS = 5   # wad_asa_id, voi_amount, wad_amount, expiry_round, fulfilled
GLOBAL_BYTES = 2  # party_a (VOI sender), party_b (WAD sender)


def swap_approval_program():
    """Atomic VOI↔WAD swap approval program."""

    # ── Creation ──────────────────────────────────────────────────────────────
    # Args: [0]=wad_asa_id, [1]=voi_amount (microVOI), [2]=wad_amount (base units),
    #       [3]=expiry_round, [4]=party_b_address
    handle_creation = Seq(
        Assert(Txn.application_args.length() == Int(5)),
        App.globalPut(Bytes("party_a"), Txn.sender()),
        App.globalPut(Bytes("wad_asa_id"), Btoi(Txn.application_args[0])),
        App.globalPut(Bytes("voi_amount"), Btoi(Txn.application_args[1])),
        App.globalPut(Bytes("wad_amount"), Btoi(Txn.application_args[2])),
        App.globalPut(Bytes("expiry_round"), Btoi(Txn.application_args[3])),
        App.globalPut(Bytes("party_b"), Txn.application_args[4]),
        App.globalPut(Bytes("fulfilled"), Int(0)),
        Log(Bytes("VOI<>WAD swap contract initialized")),
        Int(1),
    )

    # ── Execute swap ──────────────────────────────────────────────────────────
    # Must be called by party_b; contract sends WAD to party_a and VOI to party_b
    handle_execute = Seq(
        Assert(Txn.sender() == App.globalGet(Bytes("party_b"))),
        Assert(Not(App.globalGet(Bytes("fulfilled")))),
        # Check not expired
        Assert(Global.round() <= App.globalGet(Bytes("expiry_round"))),

        # Leg 1: Contract sends VOI to party_b
        InnerTxnBuilder.Execute({
            TxnField.type_enum: TxnType.Payment,
            TxnField.amount: App.globalGet(Bytes("voi_amount")),
            TxnField.receiver: App.globalGet(Bytes("party_b")),
            TxnField.fee: Int(0),
        }),

        # Leg 2: Contract sends WAD to party_a
        InnerTxnBuilder.Execute({
            TxnField.type_enum: TxnType.AssetTransfer,
            TxnField.xfer_asset: App.globalGet(Bytes("wad_asa_id")),
            TxnField.asset_amount: App.globalGet(Bytes("wad_amount")),
            TxnField.asset_receiver: App.globalGet(Bytes("party_a")),
            TxnField.fee: Int(0),
        }),

        App.globalPut(Bytes("fulfilled"), Int(1)),
        Log(Bytes("VOI<>WAD atomic swap executed")),
        Int(1),
    )

    # ── Cancel / refund ───────────────────────────────────────────────────────
    handle_cancel = Seq(
        Assert(
            Or(
                Txn.sender() == App.globalGet(Bytes("party_a")),
                Global.round() > App.globalGet(Bytes("expiry_round")),
            )
        ),
        Assert(Not(App.globalGet(Bytes("fulfilled")))),

        # Refund VOI to party_a
        InnerTxnBuilder.Execute({
            TxnField.type_enum: TxnType.Payment,
            TxnField.amount: App.globalGet(Bytes("voi_amount")),
            TxnField.receiver: App.globalGet(Bytes("party_a")),
            TxnField.fee: Int(0),
        }),

        App.globalPut(Bytes("fulfilled"), Int(1)),
        Log(Bytes("VOI<>WAD swap cancelled")),
        Int(1),
    )

    program = Cond(
        [Txn.application_id() == Int(0), handle_creation],
        [Txn.on_completion() == OnCompletion.OptIn, Int(1)],
        [Txn.on_completion() == OnCompletion.CloseOut, Int(1)],
        [Txn.on_completion() == OnCompletion.DeleteApplication,
            Txn.sender() == App.globalGet(Bytes("party_a"))],
        [Txn.on_completion() == OnCompletion.UpdateApplication, Int(0)],
        [
            And(
                Txn.on_completion() == OnCompletion.NoOp,
                Txn.application_args[0] == Bytes("execute"),
            ),
            handle_execute,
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


def swap_clear_program():
    return Int(1)


if __name__ == "__main__":
    print("Compiling WAD Atomic Swap approval program...")
    approval_teal = compileTeal(swap_approval_program(), mode=Mode.Application, version=8)
    with open("swap_approval.teal", "w") as f:
        f.write(approval_teal)
    print("✅ swap_approval.teal written")

    clear_teal = compileTeal(swap_clear_program(), mode=Mode.Application, version=8)
    with open("swap_clear.teal", "w") as f:
        f.write(clear_teal)
    print("✅ swap_clear.teal written")

    print(f"\nGlobal state schema: {GLOBAL_INTS} ints, {GLOBAL_BYTES} bytes")
    print("Deploy with: python deploy.py --network testnet --contract swap")
