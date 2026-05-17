import sys
import os
from algosdk.v2client import algod

def check_balance(address):
    client = algod.AlgodClient("", "https://mainnet-api.voi.nodely.dev")
    print(f"Checking balance for: {address}")
    try:
        account_info = client.account_info(address)
        amount = account_info.get('amount', 0)
        min_balance = account_info.get('min-balance', 100_000)
        print(f"  Current Balance: {amount / 1_000_000} VOI ({amount} microVOI)")
        print(f"  Min Balance: {min_balance / 1_000_000} VOI ({min_balance} microVOI)")
        print(f"  Available for spending: {(amount - min_balance) / 1_000_000} VOI")
        
        # Check assets (WAD)
        assets = account_info.get('assets', [])
        for asset in assets:
            if asset['asset-id'] == 47138068:
                print(f"  WAD Balance: {asset['amount'] / 1_000_000} WAD")
    except Exception as e:
        print(f"  Error: {e}")

if __name__ == "__main__":
    check_balance("GTORSZH4OULNKPNOCUC5EN37DMUOU3MFL6SXYZAPXEFAF2OSX5JPVY3EEQ")
    print("-" * 30)
    check_balance("Y5YBBGDQSFEGSFIEZFUCMY4HZGSS6NUDSBQQT7DXASIZYO42IM7B4MS2UE")
