import urllib.request
import json

def check_app(app_id):
    url = f"https://mainnet-api.voi.nodely.dev/v2/applications/{app_id}"
    print(f"Checking App ID {app_id}...")
    try:
        response = urllib.request.urlopen(url)
        data = json.loads(response.read())
        creator = data.get('params', {}).get('creator', 'unknown')
        print(f"  EXISTS! Creator: {creator}")
        return True
    except urllib.error.HTTPError as e:
        print(f"  NOT FOUND ({e.code})")
        return False

if __name__ == "__main__":
    check_app(47138068)  # WAD ARC-200 token
    check_app(47138001)  # Old broken pool
    check_app(47137950)  # Proposed new router
