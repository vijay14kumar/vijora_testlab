import json
import requests

# 1. Aapka Cloudflare Proxy aur AMFI Direct Backup
URLS = [
    "https://workers.dev",
    "https://amfiindia.com",
    "https://amfiindia.com"
]

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Accept": "text/plain,*/*;q=0.9"
}

def fetch_nav_text():
    for url in URLS:
        try:
            print(f"Fetching from: {url}")
            res = requests.get(url, headers=HEADERS, timeout=30)
            if res.status_code == 200 and ";" in res.text and len(res.text) > 50000:
                print(f"Success from: {url}")
                return res.text
        except Exception as e:
            print(f"Failed {url}: {e}")
    return None

def main():
    raw_text = fetch_nav_text()
    if not raw_text:
        raise RuntimeError("Sabhi AMFI/Proxy URLs se data nahi mil paya.")

    schemes = []
    for line in raw_text.splitlines():
        parts = [p.strip() for p in line.split(";")]
        # AMFI format: Scheme Code;ISIN1;ISIN2;Scheme Name;Net Asset Value;Date
        if len(parts) >= 6 and parts[0].isdigit():
            code = parts[0]
            name = parts[3]
            nav_str = parts[4]
            date_str = parts[5]

            try:
                nav_val = float(nav_str)
            except ValueError:
                continue

            schemes.append({
                "c": code,
                "n": name,
                "v": nav_val,
                "d": date_str
            })

    if len(schemes) < 1000:
        raise RuntimeError(f"Sirf {len(schemes)} schemes mili, file save nahi ki gayi.")

    with open("nav_data.json", "w", encoding="utf-8") as f:
        json.dump(schemes, f, separators=(",", ":"), ensure_ascii=False)

    print(f"Total {len(schemes)} schemes successfully updated in nav_data.json!")

if __name__ == "__main__":
    main()
