import urllib.request
import json
import ssl

def fetch_amfi_nav():
    context = ssl._create_unverified_context()
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/plain,application/json,*/*'
    }

    # Source 1: Official AMFI Portal Direct URL (Main AMFI site se zyada reliable)
    amfi_urls = [
        "https://amfiindia.com",
        "https://amfiindia.com"
    ]

    nav_list = []

    for url in amfi_urls:
        try:
            print(f"Try kar rahe hain: {url}")
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, context=context, timeout=45) as response:
                raw_data = response.read().decode('utf-8', errors='ignore')
                
            for line in raw_data.splitlines():
                parts = line.split(';')
                if len(parts) >= 6 and parts[0].strip().isdigit():
                    nav_value = parts[4].strip()
                    if nav_value and nav_value != "N.A.":
                        isin_growth = parts[1].strip()
                        isin_reinv = parts[2].strip()
                        nav_list.append({
                            "code": parts[0].strip(),
                            "isin": isin_growth if isin_growth != "-" else isin_reinv,
                            "name": parts[3].strip(),
                            "nav": nav_value,
                            "date": parts[5].strip()
                        })
            
            if len(nav_list) > 100:
                print(f"Success! AMFI Portal se {len(nav_list)} schemes mil gayi.")
                break
        except Exception as e:
            print(f"AMFI URL fail hua ({url}): {e}")

    # Source 2: Agar AMFI GitHub ke IP ko block kare, toh seedha MFapi.in se full list uthayein
    if len(nav_list) == 0:
        print("AMFI ne GitHub IP block kiya hai. Direct MFapi.in se backup data fetch kar rahe hain...")
        mfapi_url = "https://mfapi.in"
        req = urllib.request.Request(mfapi_url, headers=headers)
        with urllib.request.urlopen(req, context=context, timeout=60) as response:
            mf_data = json.loads(response.read().decode('utf-8'))
            
        for item in mf_data:
            if item.get("schemeCode") and item.get("schemeName"):
                nav_list.append({
                    "code": str(item["schemeCode"]),
                    "isin": item.get("isinGrowth") or item.get("isinDivReinvestment") or "",
                    "name": item["schemeName"].strip(),
                    "nav": "Live", # Latest NAV click par fetch hoga
                    "date": ""
                })
        print(f"Success! MFapi.in se {len(nav_list)} schemes fetch ho gayi.")

    if len(nav_list) > 0:
        with open("nav_data.json", "w", encoding="utf-8") as f:
            json.dump(nav_list, f, ensure_ascii=False, separators=(',', ':'))
        print("nav_data.json safaltapoorvak update ho gayi hai!")
    else:
        raise ValueError("Error: Dono sources se data nahi mil paya.")

if __name__ == "__main__":
    fetch_amfi_nav()
