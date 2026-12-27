import urllib.request
import json
import os

MY_WORKER_URL = "/".join(["https:", "", "amfi-proxy.epubds.workers.dev"])
OUTPUT_FILE = "nav_data.json"

def build_nav_json():
    print("Fetching AMFI data via Cloudflare Worker: " + MY_WORKER_URL)
    req = urllib.request.Request(
        MY_WORKER_URL,
        headers={"User-Agent": "Mozilla/5.0"}
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        raw_text = resp.read().decode("utf-8", errors="ignore")

    nav_list = []
    seen_codes = set()

    for line in raw_text.splitlines():
        line = line.strip()
        if not line or ";" not in line:
            continue
        parts = [p.strip() for p in line.split(";")]
        if len(parts) < 6:
            continue

        code, name, nav_str, date_str = parts[0], parts[3], parts[4], parts[5]
        if not code.isdigit() or code in seen_codes:
            continue

        try:
            nav_val = float(nav_str)
            if nav_val <= 0:
                continue
        except ValueError:
            continue

        if not name or not date_str:
            continue

        seen_codes.add(code)
        nav_list.append({
            "c": code,
            "n": name,
            "v": round(nav_val, 4),
            "d": date_str
        })

    print("Total valid schemes extracted: " + str(len(nav_list)))
    if len(nav_list) < 5000:
        raise RuntimeError("Too few schemes (" + str(len(nav_list)) + "). Worker returned: " + raw_text[:120])

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(nav_list, f, separators=(",", ":"), ensure_ascii=False)

    size_kb = os.path.getsize(OUTPUT_FILE) / 1024
    print("Saved " + OUTPUT_FILE + " successfully (" + f"{size_kb:.1f}" + " KB) with full NAV & Date!")

if __name__ == "__main__":
    build_nav_json()
