#!/usr/bin/env python3
"""Generate the font waterfall share PNGs from the finished booklet PDFs.

Run with python3 gen-waterfal-og.py. Requires Pillow and Poppler's pdfinfo,
pdftotext, and pdftoppm. The HTML already points to the generated filenames.
"""

from io import BytesIO
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image, ImageChops


WEB = Path(__file__).resolve().parent
PDFS = WEB / "downloads" / "PDFs"
FAMILIES = {
    "HoboATR": "hobo",
    "NewsprintGothicATR": "newsprint-gothic",
    "TiffanyGothicATR": "tiffany-gothic",
}
CARD_WIDTH, CARD_HEIGHT = 1200, 630
PIXELS_PER_POINT = 4
# Vertical bounds in PDF points for the font name and the four sample rows.
# The point-size labels occupy the gaps between these bands.
STRIPS = ((40, 65), (369, 402), (415, 442), (456, 482), (495, 516))


def render_card(pdf):
    info = subprocess.check_output(["pdfinfo", str(pdf)], text=True)
    page_count = re.search(r"^Pages:\s+(\d+)", info, re.M)
    if not page_count:
        raise ValueError(f"{pdf.name}: could not read the PDF page count")
    # A single-style booklet ends with the waterfall, characters, and foundry.
    page = str(int(page_count[1]) - 2)
    page_range = ["-f", page, "-l", page]
    text = subprocess.check_output(["pdftotext", *page_range, str(pdf), "-"], text=True)
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    if lines[1:2] != ["72 pt"] or not {"30 pt", "24 pt", "18 pt", "12 pt"} <= set(lines):
        raise ValueError(f"{pdf.name}: page {page} does not have the expected waterfall")

    data = subprocess.check_output([
        "pdftoppm", "-r", str(72 * PIXELS_PER_POINT), *page_range,
        "-png", "-singlefile", str(pdf),
    ])
    with Image.open(BytesIO(data)) as rendered:
        page_image = rendered.convert("RGB")
    strips = []
    for top, bottom in STRIPS:
        box = tuple(point * PIXELS_PER_POINT for point in (54, top, 366, bottom))
        row = page_image.crop(box)
        blank = Image.new("RGB", row.size, "white")
        bounds = ImageChops.difference(row, blank).getbbox()
        if not bounds or not (0 < bounds[0] < bounds[2] < row.width
                              and 0 < bounds[1] < bounds[3] < row.height):
            raise ValueError(f"{pdf.name}: unexpected waterfall bounds at {top} pt")
        strips.append(row.crop(bounds))

    scale = 1040 / max(strip.width for strip in strips)
    strips = [
        strip.resize((round(strip.width * scale), round(strip.height * scale)), Image.Resampling.LANCZOS)
        for strip in strips
    ]
    card = Image.new("RGB", (CARD_WIDTH, CARD_HEIGHT), "white")
    margin = 55
    gap = (CARD_HEIGHT - 2 * margin - sum(strip.height for strip in strips)) / (len(strips) - 1)
    if gap <= 0:
        raise ValueError(f"{pdf.name}: waterfall strips do not fit the preview")
    y = margin
    for strip in strips:
        card.paste(strip, ((CARD_WIDTH - strip.width) // 2, round(y)))
        y += strip.height + gap
    return card


def main():
    with TemporaryDirectory(prefix=".waterfall-og-", dir=WEB) as work:
        outputs = []
        for stem, family in FAMILIES.items():
            pdfs = sorted(PDFS.glob(f"{stem}-*.pdf"))
            destination = WEB / "family" / family
            if not pdfs:
                raise SystemExit(f"No single-style PDFs found for {family} in {PDFS}")
            for pdf in pdfs:
                name = f"{pdf.stem}-waterfall.png"
                draft = Path(work) / name
                render_card(pdf).save(draft, optimize=True)
                outputs.append((draft, destination / name))
        for draft, output in outputs:
            draft.replace(output)
            print(output.relative_to(WEB))


if __name__ == "__main__":
    main()
