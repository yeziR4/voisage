import urllib.request
import json

url = "https://voimain-analytics.nomadex.app/pools"
req = urllib.request.Request(url, headers={
    "User-Agent": "Mozilla/5.0",
    "Origin": "https://voi.nomadex.app",
    "Accept": "*/*"
})
response = urllib.request.urlopen(req, timeout=15)
data = json.loads(response.read())
print(json.dumps(data, indent=2))
