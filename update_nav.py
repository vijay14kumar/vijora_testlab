import urllib.request
import json
import ssl

def fetch_amfi_nav():
    # Direct AMFI official NAV file URL (Bina kisi proxy ya Cloudflare ke)
    url = "https://amfiindia.com"
    
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }

    context = ssl._create_unverified_context()
    req = urllib.request.Request(url, headers=headers)
    
    print("Seedha AMFI server se fresh NAV data download ho raha hai...")
    with urllib.request.urlopen(req, context=context, timeout=60) as response:
        raw_data = response.read().decode('utf-8', errors='ignore')

    nav_list = []
    for line in raw_data.splitlines():
        parts = line.split(';')
        if len(parts) >= 6 and parts[0].strip().isdigit():
            scheme_code = parts[0].strip()
            isin_growth = parts[1].strip()
            isin_reinv = parts[2].strip()
            scheme_name = parts[3].strip()
            nav_value = parts[4].strip()
            nav_date = parts[5].strip()

            if nav_value and nav_value != "N.A.":
                nav_list.append({
                    "code": scheme_code,
                    "isin": isin_growth if isin_growth != "-" else isin_reinv,
                    "name": scheme_name,
                    "nav": nav_value,
                    "date": nav_date
                })

    if len(nav_list) > 0:
        with open("nav_data.json", "w", encoding="utf-8") as f:
            json.dump(nav_list, f, ensure_ascii=False, separators=(',', ':'))
        print(f"Success! {len(nav_list)} schemes ka fresh data nav_data.json mein update ho gaya.")
    else:
        raise ValueError("Error: AMFI se data nahi mila. Purani file surakshit rakhi gayi hai.")

if __name__ == "__main__":
    fetch_amfi_nav()
