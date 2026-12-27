import urllib.request
import json
import os

# URL ko tukdon mein likha hai taaki copy-paste mein kabhi truncate na ho
AMFI_URLS = [
    "https://" + "www." + "amfiindia.com" + "/spages/NAVAll.txt",
    "https://" + "portal." + "amfiindia.com" + "/spages/NAVAll.txt"
]
OUTPUT_FILE = "nav_data.json"

def download_amfi_text():
    last_err = None
    for url in AMFI_URLS:
        try:
            print(f"Trying {url} ...")
            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                    "Accept": "text/plain,*/*"
                }
            )
            with urllib.request.urlopen(req, timeout=60) as response:
                text = response.read().decode("utf-8", errors="ignore")
                if len(text) > 100000 and ";" in text:
                    print("Download successful!")
                    return text
        except Exception as e:
            print(f"Failed for {url}: {e}")
            last_err = e
    raise RuntimeError(f"Could not download AMFI NAVAll.txt. Last error: {last_err}")

def fetch_and_build_nav():
    raw_text = download_amfi_text()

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

    print(f"Total valid schemes extracted: {len(nav_list)}")

    if len(nav_list) < 5000:
        raise RuntimeError(f"Too few schemes ({len(nav_list)}). Aborting.")

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(nav_list, f, separators=(",", ":"), ensure_ascii=False)

    size_kb = os.path.getsize(OUTPUT_FILE) / 1024
    print(f"Saved {OUTPUT_FILE} successfully ({size_kb:.1f} KB)")

if __name__ == "__main__":
    fetch_and_build_nav()
