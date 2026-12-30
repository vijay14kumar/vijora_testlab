import os
import json
import requests
from concurrent.futures import ThreadPoolExecutor, as_completed

AMFI_URLS = [
    "https://" + "amfi-proxy.epubds." + "workers.dev",
    "https://www." + "amfiindia.com" + "/spages/NAVAll.txt",
    "https://portal." + "amfiindia.com" + "/spages/NAVAll.txt"
]

MFAPI_BASE = "https://api." + "mfapi.in" + "/mf/"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    "Accept": "text/plain,*/*;q=0.9"
}
HISTORY_DIR = "history"

def fetch_master_nav():
    for url in AMFI_URLS:
        try:
            print(f"Fetching AMFI master from: {url}")
            res = requests.get(url, headers=HEADERS, timeout=30)
            if res.status_code == 200 and "Scheme Code;" in res.text and len(res.text) > 50000:
                print(f"Success from: {url}")
                return res.text
        except Exception as e:
            print(f"Failed {url}: {e}")
    raise RuntimeError("AMFI/Proxy se master NAV data nahi mil paya.")

def download_30y_history(item):
    code, date_str, nav_val = item
    hist_path = os.path.join(HISTORY_DIR, f"{code}.json")

    for _ in range(3):
        try:
            res = requests.get(f"{MFAPI_BASE}{code}", headers=HEADERS, timeout=15)
            if res.status_code == 200:
                raw = res.json().get("data", [])
                series = []
                # Oldest se Newest tak poora 30-saal ka history compact format me
                for row in reversed(raw):
                    try:
                        series.append([row["date"], round(float(row["nav"]), 4)])
                    except Exception:
                        continue
                if series:
                    if series[-1][0] == date_str:
                        series[-1][1] = nav_val
                    else:
                        series.append([date_str, nav_val])
                    with open(hist_path, "w", encoding="utf-8") as f:
                        json.dump(series, f, separators=(",", ":"))
                    return True
        except Exception:
            pass

    # Fallback: Agar kisi brand-new fund ki history abhi API par nahi hai toh aaj se shuru karein
    with open(hist_path, "w", encoding="utf-8") as f:
        json.dump([[date_str, nav_val]], f, separators=(",", ":"))
    return True

def main():
    raw_text = fetch_master_nav()
    os.makedirs(HISTORY_DIR, exist_ok=True)

    schemes = []
    missing_history_tasks = []
    appended_count = 0

    for line in raw_text.splitlines():
        parts = [p.strip() for p in line.split(";")]
        if len(parts) >= 6 and parts[0].isdigit():
            code = parts[0]
            name = parts[3]
            date_str = parts[5]

            # STRICT REGULAR-ONLY FILTER (Direct plan ka ek bhi data nahi aayega)
            if "direct" in name.lower():
                continue

            try:
                nav_val = round(float(parts[4]), 4)
            except ValueError:
                continue

            schemes.append({"c": code, "n": name, "v": nav_val, "d": date_str})
            hist_path = os.path.join(HISTORY_DIR, f"{code}.json")

            if os.path.exists(hist_path):
                # Kal se rozana sirf 1 din ka naya NAV append/update hoga
                try:
                    with open(hist_path, "r", encoding="utf-8") as hf:
                        hist_list = json.load(hf)
                except Exception:
                    hist_list = []

                if not hist_list:
                    hist_list.append([date_str, nav_val])
                elif hist_list[-1][0] == date_str:
                    hist_list[-1][1] = nav_val  # Same date par duplicate nahi banega
                else:
                    hist_list.append([date_str, nav_val])  # Naya din append hoga

                with open(hist_path, "w", encoding="utf-8") as hf:
                    json.dump(hist_list, hf, separators=(",", ":"))
                appended_count += 1
            else:
                # Pehli baar (ya kisi naye launch hue fund ke liye) poora 30-saal data download karega
                missing_history_tasks.append((code, date_str, nav_val))

    if len(schemes) < 1000:
        raise RuntimeError(f"Sirf {len(schemes)} Regular schemes mili, file save nahi ki gayi.")

    seeded_count = 0
    if missing_history_tasks:
        print(f"Downloading 30-year history for {len(missing_history_tasks)} Regular schemes...")
        with ThreadPoolExecutor(max_workers=20) as pool:
            futures = [pool.submit(download_30y_history, t) for t in missing_history_tasks]
            for fut in as_completed(futures):
                if fut.result():
                    seeded_count += 1
                    if seeded_count % 500 == 0:
                        print(f"Seeded {seeded_count}/{len(missing_history_tasks)} Regular schemes...")

    with open("nav_data.json", "w", encoding="utf-8") as f:
        json.dump(schemes, f, separators=(",", ":"), ensure_ascii=False)

    print(f"Complete! Total Regular Schemes: {len(schemes)} | Daily Appended: {appended_count} | 30Y Seeded: {seeded_count}")

if __name__ == "__main__":
    main()
