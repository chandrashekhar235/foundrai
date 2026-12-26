import json
import sys
import time
if "--health" in sys.argv:
    print('{"ready":true}')
else:
    request = json.load(sys.stdin)
    if request.get("mode") == "timeout":
        time.sleep(5)
    if request.get("mode") == "invalid":
        print("not JSON")
    else:
        print('{"success":true}')
