"""CLI entrypoint used exclusively by the authenticated Express API."""
import json
import math
import sys
from functools import lru_cache
from services.analyzer import StartupAnalyzer

@lru_cache(maxsize=1)
def analyzer():
    return StartupAnalyzer()

def sanitize(value):
    if isinstance(value, dict):
        return {str(key): sanitize(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [sanitize(item) for item in value]
    if isinstance(value, float) and not math.isfinite(value):
        return None
    return value

def run_analysis(startup):
    if not isinstance(startup, dict) or not isinstance(startup.get("idea"), str) or len(startup["idea"].strip()) < 20:
        raise ValueError("Provide a startup idea of at least 20 characters.")
    if not isinstance(startup.get("industry"), str) or not startup["industry"].strip():
        raise ValueError("Provide an industry.")
    return sanitize(analyzer().analyze(startup))

def main():
    try:
        if "--health" in sys.argv:
            analyzer()
            result = {"success": True, "ready": True}
        else:
            raw = sys.stdin.read(65537)
            if len(raw.encode("utf-8")) > 65536:
                raise ValueError("Startup input exceeds the limit.")
            result = run_analysis(json.loads(raw))
        print(json.dumps(result, allow_nan=False, default=str))
    except Exception as error:
        print(type(error).__name__ + ": analysis engine failed", file=sys.stderr)
        print(json.dumps({"success": False, "error": "The analysis engine could not complete this request."}))
        sys.exit(1)

if __name__ == "__main__":
    main()
