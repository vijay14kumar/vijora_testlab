import urllib.request
import json
import os

AMFI_URL = "https://amfiindia.com"
OUTPUT_FILE = "nav_data.json"

def fetch_and_build_nav():
    print("Downloading AMFI NAVAll.txt...")
    req = urllib.request.Request(
        AMFI_URL,
        headers={"User-Agent": "Mozilla/5.0"}
    )
    with urllib.request.urlopen(req, timeout=45) as response:
        raw_text = response.read().decode("utf-8", errors="ignore")

    nav_list = []
    seen_codes = set()

    for line in raw_text.splitlines():
        line = line.strip()
        if not line or ";" not in line:
            continue

        parts = [p.strip() for p in line.split(";")]
        # AMFI format:
        # parts[0] = Scheme Code
        # parts[1] = ISIN Div Payout / Growth
        # parts[2] = ISIN Div Reinvestment
        # parts[3] = Scheme Name
        # parts[4] = Net Asset Value (NAV)
        # parts[5] = Date
        if len(parts) < 6:
            continue

        code = parts[0]
        name = parts[3]
        nav_str = parts[4]
        date_str = parts[5]

        # Scheme code strictly digits hona chahiye
        if not code.isdigit() or code in seen_codes:
            continue

        # NAV valid float hona chahiye ("N.A." ya blank ko skip karein)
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

    # Safety check: agar kisi wajah se data kam aaye to purani file overwrite na karein
    if len(nav_list) < 5000:
        raise RuntimeError(f"Too few schemes ({len(nav_list)}). Aborting to protect existing file.")

    # Compact JSON (bina extra space ke) taaki file size chhota rahe aur super fast load ho
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(nav_list, f, separators=(",", ":"), ensure_ascii=False)

    size_kb = os.path.getsize(OUTPUT_FILE) / 1024
    print(f"Saved {OUTPUT_FILE} successfully ({size_kb:.1f} KB)")

if __name__ == "__main__":
    fetch_and_build_nav()
