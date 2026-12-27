import urllib.request
import urllib.parse
import subprocess
import json
import ssl
import os

OUTPUT_FILE = "nav_data.json"

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

AMFI_URL = "https:" + "//www." + "amfiindia.com" + "/spages/NAVAll.txt"
AMFI_PORTAL = "https:" + "//portal." + "amfiindia.com" + "/spages/NAVAll.txt"

PROXY_1 = "https:" + "codetabs.com" + "/v1/proxy?quest=" + AMFI_URL
PROXY_2 = "https:" + "//corsproxy.io" + "/?" + urllib.parse.quote(AMFI_URL, safe="")
PROXY_3 = "https:" + "allorigins.win" + "/raw?url=" + urllib.parse.quote(AMFI_URL, safe="")
PROXY_4 = "https:" + "codetabs.com" + "/v1/proxy?quest=" + AMFI_PORTAL

SOURCES = [AMFI_URL, AMFI_PORTAL, PROXY_1, PROXY_2, PROXY_3, PROXY_4]

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    "Accept": "text/plain,text/html,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
    "Connection": "keep-alive"
}

def fetch_via_python(url, timeout=60):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
        return resp.read().decode("utf-8", errors="ignore")

def fetch_via_curl(url, timeout=60):
    cmd = [
        "curl", "-s", "-L", "-k", "--max-time", str(timeout),
        "-H", "User-Agent: " + HEADERS["User-Agent"],
        "-H", "Accept: text/plain,*/*",
        url
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, errors="ignore")
    return res.stdout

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
        code = parts[0]
        name = parts[3]
        nav_str = parts[4]
        date_str = parts[5]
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

    for url in SOURCES:
        for method_name, fetcher in [("Python", fetch_via_python), ("Curl", fetch_via_curl)]:
            try:
                print("Trying [" + method_name + "] " + url[:55] + "...")
                txt = fetcher(url, timeout=60)
                if txt and len(txt) > 100000 and ";" in txt:
                    parsed = parse_amfi_text(txt)
                    if len(parsed) >= 5000:
                        nav_list = parsed
                        print("SUCCESS! Extracted " + str(len(nav_list)) + " schemes with live NAV & Date.")
                        break
            except Exception as e:
                print("Failed [" + method_name + "]: " + str(e))
        if len(nav_list) >= 5000:
            break

    if len(nav_list) < 5000:
        raise RuntimeError("All AMFI sources blocked/failed. Keeping existing data safe.")

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(nav_list, f, separators=(",", ":"), ensure_ascii=False)

    size_kb = os.path.getsize(OUTPUT_FILE) / 1024
    print("Saved " + OUTPUT_FILE + " successfully (" + f"{size_kb:.1f}" + " KB) with full NAV & Date!")

if __name__ == "__main__":
    build_nav_json()
