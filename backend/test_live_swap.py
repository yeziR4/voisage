import httpx
import json

url = "http://127.0.0.1:8000/agent/execute"
payload = {
    "action": "swap",
    "asset": "VOI",
    "amount": 0.1,
    "target_asset": "WAD",
    "confidence": 0.9
}

print("Firing live swap: 0.1 VOI -> WAD via Nomadex pool 47166025")
print(f"POST {url}")
print(f"Payload: {json.dumps(payload, indent=2)}\n")

try:
    r = httpx.post(url, json=payload, timeout=30.0)
    print(f"Status: {r.status_code}")
    data = r.json()
    print(json.dumps(data, indent=2))
    
    if data.get("status") == "success":
        txid = data.get("txid", "")
        print(f"\nSUCCESS! TXID: {txid}")
        print(f"Explorer: https://explorer.voi.network/explorer/transaction/{txid}")
    else:
        print(f"\nFailed: {data.get('message', 'unknown error')}")
except Exception as e:
    print(f"Error: {e}")
