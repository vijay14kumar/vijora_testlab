import urllib.request
import json
import ssl

def fetch_amfi_nav():
    context = ssl._create_unverified_context()
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'text/plain,application/json,*/*'
    }

    amfi_urls = [
        "https://amfiindia.com",
        "https://amfiindia.com"
    ]

    nav_list = []

    for url in amfi_urls:
        try:
            print(f"Fetching direct from: {url}")
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, context=context, timeout=45) as response:
                raw_data = response.read().decode('utf-8', errors='ignore')

            for line in raw_data.splitlines():
                parts = [p.strip() for p in line.split(';')]
                if not parts or not parts[0].isdigit():
                    continue

                # Naya 8-column AMFI format: Code;ISIN1;ISIN2;Name;Plan;Option;NAV;Date
                if len(parts) >= 8:
                    scheme_code = parts[0]
                    base_name = parts[3]
                    plan = parts[4]
                    option = parts[5]
                    nav_value = parts[6]
                    nav_date = parts[7]
                    full_name = f"{base_name} - {plan} - {option}".strip(" -")
                
                # Purana 6-column AMFI format
                elif len(parts) >= 6:
                    scheme_code = parts[0]
                    full_name = parts[3]
                    nav_value = parts[4]
                    nav_date = parts[5]
                else:
                    continue

                if nav_value and nav_value != "N.A.":
                    try:
                        val_float = float(nav_value)
                        if val_float > 0:
                            nav_list.append({
                                "c": scheme_code,
                                "n": full_name,
                                "v": val_float,
                                "d": nav_date
                            })
                    except ValueError:
                        continue

            if len(nav_list) > 500:
                print(f"Success! AMFI se {len(nav_list)} schemes update ho gayi.")
                break
        except Exception as e:
            print(f"URL failed ({url}): {e}")

    # Direct Backup: MFapi.in (Bina kisi proxy ke)
    if len(nav_list) == 0:
        print("AMFI ne GitHub IP block kiya hai. Direct MFapi.in se backup le rahe hain...")
        mfapi_url = "https://mfapi.in"
        req = urllib.request.Request(mfapi_url, headers=headers)
        with urllib.request.urlopen(req, context=context, timeout=60) as response:
            mf_data = json.loads(response.read().decode('utf-8'))

        for item in mf_data:
            if item.get("schemeCode") and item.get("schemeName"):
                nav_list.append({
                    "c": str(item["schemeCode"]),
                    "n": item["schemeName"].strip(),
                    "v": 0,
                    "d": ""
                })
        print(f"Success! MFapi.in se {len(nav_list)} schemes fetch ho gayi.")

    if len(nav_list) > 0:
        with open("nav_data.json", "w", encoding="utf-8") as f:
            json.dump(nav_list, f, ensure_ascii=False, separators=(',', ':'))
        print("nav_data.json safaltapoorvak save ho gayi!")
    else:
        raise ValueError("Error: Dono sources se data nahi mil paya.")

if __name__ == "__main__":
    fetch_amfi_nav()
