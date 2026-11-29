"""Check the generated Pages artifact before publishing."""

from html.parser import HTMLParser
import os
from pathlib import Path
import re
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree


dist = Path("dist")
base_url = os.environ["SITE_ORIGIN"].rstrip("/")
site = urlsplit(base_url)
assets_url = base_url + "/assets/"
errors = set()


def check_url(reference, page_url, *, resource=False):
    if not reference or reference.startswith("#"):
        return
    url = urlsplit(urljoin(page_url, reference))
    if resource and url.scheme == "http":
        errors.add(f"{page_url}: insecure resource {reference}")
    if url.scheme not in {"http", "https"} or url.netloc != site.netloc:
        return
    path = unquote(url.path)
    if not path.startswith(site.path + "/"):
        errors.add(f"{page_url}: {reference} is outside the Pages base path")
        return
    target = dist / path[len(site.path) + 1:]
    if not target.is_file() and not (target / "index.html").is_file():
        errors.add(f"{page_url}: missing {reference}")


class PageLinks(HTMLParser):
    def __init__(self, page_url):
        super().__init__()
        self.page_url = page_url
        self.canonical = None

    def handle_starttag(self, tag, items):
        attrs = dict(items)
        if attrs.get("rel") == "canonical":
            self.canonical = attrs.get("href")
        check_url(attrs.get("href"), self.page_url, resource=tag == "link")
        for key in ("src", "data-src"):
            check_url(attrs.get(key), self.page_url, resource=True)
        for candidate in (attrs.get("srcset") or "").split(","):
            if candidate.strip():
                check_url(candidate.split()[0], self.page_url, resource=True)
        for key in ("data-film", "data-frames", "data-photos"):
            for filename in (attrs.get(key) or "").split(","):
                check_url(filename, assets_url, resource=True)


pages = sorted(dist.rglob("index.html"))
if not (dist / "index.html").is_file():
    errors.add("Missing generated home page")
for page in pages:
    route = page.relative_to(dist).as_posix().removesuffix("index.html")
    page_url = f"{base_url}/{route}"
    links = PageLinks(page_url)
    links.feed(page.read_text(encoding="utf-8"))
    if links.canonical != page_url:
        errors.add(f"{page}: expected canonical URL {page_url}")

for name in ("stays.min.css", "leaflet.css"):
    css = (dist / "assets" / name).read_text(encoding="utf-8")
    for reference in re.findall(r"url\(\s*['\"]?([^\s'\")]+)", css):
        check_url(reference, assets_url + name, resource=True)
for name in ("leaflet.js", "pskov-map.geojson", "film.min.js", "architecture.min.js", "motion-shared.js", "bronze-portal.glb"):
    check_url(name, assets_url, resource=True)

sitemap = ElementTree.parse(dist / "sitemap.xml")
urls = sitemap.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")
for entry in urls:
    if not entry.text or not entry.text.startswith(base_url + "/"):
        errors.add(f"Sitemap URL outside the Pages base: {entry.text}")
    check_url(entry.text, base_url + "/")
robots = (dist / "robots.txt").read_text(encoding="utf-8").splitlines()
if f"Sitemap: {base_url}/sitemap.xml" not in robots:
    errors.add("robots.txt points to the wrong sitemap URL")

if errors:
    raise SystemExit("\n".join(sorted(errors)))
print(f"Checked {len(pages)} generated pages and {len(urls)} sitemap URLs")
