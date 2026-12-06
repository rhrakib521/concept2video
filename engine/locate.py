"""Measure where UI elements sit in a screenshot, as fractions for k.screen / k.zoom / k.spot.

  python3 engine/locate.py <page.html | url> "<css selector>" [more selectors…] [--size 1440x900] [--shot out.png]

Prints  selector  x=…  y=…  w=…  h=…  (centre and size, 0–1 of the viewport) and optionally saves the screenshot
it measured, so the numbers match the image exactly. For a screenshot Rakib supplied (no HTML), measure on a still instead:
fraction = (pixel − screen left/top) / screen width/height.
"""
import sys, os
from playwright.sync_api import sync_playwright

def main(a):
    size, shot = "1440x900", None
    if "--size" in a: i = a.index("--size"); size = a[i + 1]; del a[i:i + 2]
    if "--shot" in a: i = a.index("--shot"); shot = a[i + 1]; del a[i:i + 2]
    page, sels = a[0], a[1:]; w, h = map(int, size.split("x"))
    url = page if "://" in page else "file://" + os.path.abspath(page)
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get("CHROME_PATH", "/opt/pw-browsers/chromium"))
        pg = b.new_page(viewport={"width": w, "height": h}); pg.goto(url); pg.wait_for_timeout(400)
        if shot: pg.screenshot(path=shot)
        for s in sels:
            bb = pg.locator(s).first.bounding_box()
            if not bb: print(f"{s}: not found"); continue
            print(f"{s}  x={(bb['x'] + bb['width'] / 2) / w:.3f}  y={(bb['y'] + bb['height'] / 2) / h:.3f}  w={bb['width'] / w:.3f}  h={bb['height'] / h:.3f}")
        b.close()

if __name__ == "__main__": main(sys.argv[1:])
