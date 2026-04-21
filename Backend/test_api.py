import requests
try:
    r = requests.get("http://localhost:5000/api/contribution-types")
    print("Status:", r.status_code)
    print("Content:", r.json())
except Exception as e:
    print("Error:", e)
