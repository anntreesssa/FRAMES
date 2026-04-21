import requests
import json

try:
    r = requests.get('http://localhost:5000/api/faculty/1')
    print("Anna Joseph Profile:")
    print(json.dumps(r.json(), indent=2))
    
    r2 = requests.get('http://localhost:5000/api/public/faculty/timeline/1')
    print("\nTimeline for Anna Joseph:")
    print(json.dumps(r2.json(), indent=2))
except Exception as e:
    print(f"Error: {e}")
