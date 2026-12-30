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
                for row in reversed(raw):
                    try:
                        v = round(float(row["nav"]), 4)
                        if v > 0:
                            series.append([row["date"], v])
                    except Exception:
                        continue
                if series:
                    if series[-1][0] == date_str:
                        series[-1][1] = nav_val
                    elif not any(r[0] == date_str for r in series):
                        series.append([date_str, nav_val])
                    with open(hist_path, "w", encoding="utf-8") as f:
                        json.dump(series, f, separators=(",", ":"))
                    return True
        except Exception:
            pass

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
        if not parts or not parts[0].isdigit():
            continue

        code = parts[0]

        # 8-Column AMFI Format: Code;ISIN1;ISIN2;Scheme Name;Plan;Option;NAV;Date
        if len(parts) >= 8:
            base_name = parts[3]
            plan = parts[4]
            option = parts[5]
            nav_str = parts[6]
            date_str = parts[7]

            # STRICT REGULAR-ONLY FILTER (Direct Plan 100% bahar)
            if plan.lower() != "regular plan":
                continue
            if "direct plan" in base_name.lower():
                continue

            full_name = f"{base_name} - {plan}" + (f" - {option}" if option else "")

        # 6-Column Fallback Format: Code;ISIN1;ISIN2;Scheme Name;NAV;Date
        elif len(parts) >= 6:
            full_name = parts[3]
            nav_str = parts[4]
            date_str = parts[5]
            if "direct plan" in full_name.lower() or "regular" not in full_name.lower():
                continue
        else:
            continue

        # Purani band (defunct 2015-2024) schemes ko skip karein
        if not any(yr in date_str for yr in ("2025", "2026", "2027")):
            continue

        # Zero NAV (segregated/wound-up) schemes ko skip karein
        try:
            nav_val = round(float(nav_str), 4)
            if nav_val <= 0:
                continue
        except ValueError:
            continue

        schemes.append({"c": code, "n": full_name, "v": nav_val, "d": date_str})
        hist_path = os.path.join(HISTORY_DIR, f"{code}.json")

        if os.path.exists(hist_path):
            try:
                with open(hist_path, "r", encoding="utf-8") as hf:
                    hist_list = json.load(hf)
            except Exception:
                hist_list = []

            if not hist_list:
                hist_list.append([date_str, nav_val])
            elif hist_list[-1][0] == date_str:
                hist_list[-1][1] = nav_val  # Same date revised NAV update
            elif not any(r[0] == date_str for r in hist_list):
                hist_list.append([date_str, nav_val])  # Naya din append

            with open(hist_path, "w", encoding="utf-8") as hf:
                json.dump(hist_list, hf, separators=(",", ":"))
            appended_count += 1
        else:
            missing_history_tasks.append((code, date_str, nav_val))

    if len(schemes) < 1000:
        raise RuntimeError(f"Sirf {len(schemes)} Active Regular schemes mili, file save nahi ki gayi.")

    seeded_count = 0
    if missing_history_tasks:
        print(f"Downloading 30-year history for {len(missing_history_tasks)} Active Regular schemes...")
        with ThreadPoolExecutor(max_workers=20) as pool:
            futures = [pool.submit(download_30y_history, t) for t in missing_history_tasks]
            for fut in as_completed(futures):
                if fut.result():
                    seeded_count += 1
                    if seeded_count % 500 == 0:
                        print(f"Seeded {seeded_count}/{len(missing_history_tasks)} Regular schemes...")

    with open("nav_data.json", "w", encoding="utf-8") as f:
        json.dump(schemes, f, separators=(",", ":"), ensure_ascii=False)

    print(f"FINAL SUCCESS! Active Regular Schemes: {len(schemes)} | Daily Appended: {appended_count} | 30Y Seeded: {seeded_count}")

if __name__ == "__main__":
    main()
