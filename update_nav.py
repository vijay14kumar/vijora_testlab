import urllib.request
import urllib.parse
import json
import ssl
import os

OUTPUT_FILE = "nav_data.json"

# SSL certificate verification bypass (AMFI ke purane SSL ke liye)
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

AMFI_DIRECT = "https://" + "www." + "amfiindia.com" + "/spages/NAVAll.txt"
AMFI_PORTAL = "https://" + "portal." + "amfiindia.com" + "/spages/NAVAll.txt"
PROXY_URL = "https://" + "api.allorigins.win" + "/raw?url=" + urllib.parse.quote(AMFI_DIRECT, safe="")
MFAPI_URL = "https://" + "api.mfapi.in" + "/mf"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Accept": "*/*"
}

def fetch_url(url, timeout=60):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
        return resp.read().decode("utf-8", errors="ignore")

def parse_amfi_text(raw_text):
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
    return nav_list

def build_nav_json():
    nav_list = []

    # Step 1: AMFI Direct & Proxy try karein (isme c, n, v, d chaaron milte hain)
    for url in [AMFI_DIRECT, AMFI_PORTAL, PROXY_URL]:
        try:
            print(f"Trying AMFI source: {url[:45]}...")
            txt = fetch_url(url, timeout=60)
            if len(txt) > 100000 and ";" in txt:
                nav_list = parse_amfi_text(txt)
                if len(nav_list) >= 5000:
                    print(f"Success from AMFI! Schemes: {len(nav_list)}")
                    break
        except Exception as e:
            print(f"Source failed: {e}")

    # Step 2: Agar AMFI IP block ho, to MFAPI se saare scheme codes aur names lein
    if len(nav_list) < 5000:
        print("Falling back to MFAPI scheme list...")
        raw_json = fetch_url(MFAPI_URL, timeout=60)
        items = json.loads(raw_json)
        seen = set()
        for it in items:
            code = str(it.get("schemeCode", "")).strip()
            name = str(it.get("schemeName", "")).strip()
            if code.isdigit() and name and code not in seen:
                seen.add(code)
                nav_list.append({
                    "c": code,
                    "n": name,
                    "v": it.get("nav", ""),
                    "d": it.get("date", "")
                })
        print(f"Success from MFAPI! Schemes: {len(nav_list)}")

    if len(nav_list) < 5000:
        raise RuntimeError(f"Failed to fetch sufficient schemes ({len(nav_list)}).")

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(nav_list, f, separators=(",", ":"), ensure_ascii=False)

    size_kb = os.path.getsize(OUTPUT_FILE) / 1024
    print(f"Saved {OUTPUT_FILE} successfully ({size_kb:.1f} KB)")

if __name__ == "__main__":
    build_nav_json()
