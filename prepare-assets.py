from io import BytesIO
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib
import urllib.request
import urllib.parse
import json
import re
from PIL import Image, ImageDraw

DEST = Path("dist/assets")
REF = Path.home() / "OneDrive/Изображения/Screenshots"

def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "PskovStaysSite/1.0 (local website asset research)"})
    with urllib.request.urlopen(request, timeout=25) as response:
        return response.read()

def save_asset(img, name, max_size):
    img = img.convert("RGB")
    img.thumbnail(max_size)
    img.save(DEST / (name + ".webp"), quality=91, method=6)

def crop(slug, time, size):
    if (DEST / (slug + "-1.webp")).exists():
        return
    path = REF / f"Снимок экрана 2026-11-26 {time}.png"
    with Image.open(path) as screenshot:
        photo = screenshot.crop(size)
        save_asset(photo, slug + "-1", photo.size)

def commons(slug, filename):
    target = filename.replace(" ", "_")
    md5 = hashlib.md5(target.encode()).hexdigest()
    url = f"https://upload.wikimedia.org/wikipedia/commons/{md5[0]}/{md5[:2]}/{urllib.parse.quote(target)}"
    img = Image.open(BytesIO(fetch(url)))
    save_asset(img, slug, (1600, 1200))
    print(slug, img.size, flush=True)

if __name__ == "__main__":
    crop("zapadnaya", "190747", (432,347,780,811))
    crop("kommunalnaya", "190810", (432,347,780,811))
    crop("sovetskaya", "190828", (432,347,780,811))
    crop("truda", "190851", (476,344,732,808))
    jobs = {
        "kremlin":"467. Pskov. Kremlin.jpg",
        "embankments":"Pskov - Velikoy embankment - 2023-05-13.jpg",
        "mirozh":"2439. Псков. Мирожский монастырь.jpg",
        "chambers":"Поганкины полаты 02.jpg",
    }
    with ThreadPoolExecutor() as pool:
        for slug, result in [(slug, pool.submit(commons, slug, filename)) for slug,filename in jobs.items()]:
            try: result.result()
            except Exception as ex: print(slug, str(ex), flush=True)
