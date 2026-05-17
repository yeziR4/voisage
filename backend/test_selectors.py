"""
Try each discovered selector against the real Nomadex pool (47166025).
The one that gets past the 'match' dispatch (even if it fails later for other reasons)
is the swap selector.

Current error with wrong selector: "match ... err" (rejected at routing level)
With correct selector: error will be different (wrong args, insufficient funds, etc.)
"""
import json
import urllib.request
import base64
from algosdk import account, mnemonic, transaction
from algosdk.v2client import algod
from algosdk.logic import get_application_address

# Load wallet
with open("burner_wallet.json") as f:
    wallet_data = json.load(f)

pk = mnemonic.to_private_key(wallet_data["mnemonic"])
sender = account.address_from_private_key(pk)

client = algod.AlgodClient("", "https://mainnet-api.voi.nodely.dev")
pool_id = 47166025
wad_id = 47138068
pool_addr = get_application_address(pool_id)

print(f"Sender: {sender}")
print(f"Pool: {pool_addr}")
print()

# The selectors to test
selectors = [
    ("151f7c75", "unknown_1"),
    ("82e573c4", "unknown_2"),
    ("da7025b9", "unknown_3"),
    ("7983c35c", "unknown_4"),
    ("84ec13d5", "unknown_5"),
    ("1b8ca919", "noop-like"),
    ("7048d0ea", "unknown_7"),
    ("1969f865", "unknown_8"),
]

params = client.suggested_params()
params.fee = 4000
params.flat_fee = True

amount_microvoi = 100_000  # 0.1 VOI

for sel_hex, name in selectors:
    selector = bytes.fromhex(sel_hex)
    print(f"Testing selector 0x{sel_hex} ({name})...")
    
    try:
        # Payment txn
        params.fee = 4000
        params.flat_fee = True
        pay_txn = transaction.PaymentTxn(
            sender=sender,
            sp=params,
            receiver=pool_addr,
            amt=amount_microvoi
        )
        
        # App call with this selector
        params.fee = 0
        app_txn = transaction.ApplicationCallTxn(
            sender=sender,
            sp=params,
            index=pool_id,
            on_complete=transaction.OnComplete.NoOpOC,
            app_args=[selector, (0).to_bytes(8, 'big')],  # selector + min_out
            foreign_apps=[wad_id],
            accounts=[sender],
        )
        
        gid = transaction.calculate_group_id([pay_txn, app_txn])
        pay_txn.group = gid
        app_txn.group = gid
        
        stxn1 = pay_txn.sign(pk)
        stxn2 = app_txn.sign(pk)
        
        txid = client.send_transactions([stxn1, stxn2])
        print(f"  SUCCESS! TXID: {txid}")
        break
        
    except Exception as e:
        err = str(e)
        if "err opcode" in err:
            print(f"  Rejected (err opcode) - wrong selector")
        elif "match" in err:
            print(f"  Rejected (match) - wrong selector")
        else:
            # Different error = we passed routing! Just wrong args
            print(f"  PASSED ROUTING! Error: {err[:120]}")
    
    print()
