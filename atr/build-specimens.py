"""Build intact specimen shortlists. Requires fontTools and uharfbuzz.

WOFF2 files are read directly through fontTools, and the vetted lines already
in specimen-candidates.json are reused as the sentence bank when the original
ATF text corpus is not present.
"""
import io
import json
import re
from pathlib import Path

import uharfbuzz as hb
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent
FONTS = {
    'HoboATR-Regular': 'family/hobo/HoboATR-450-Regular.woff2',
    'HoboATR-Light': 'family/hobo/HoboATR-350-Light.woff2',
    'NewsprintGothicATR-Lightline': 'family/newsprint-gothic/NewsprintGothicATR-350-Lightline.woff2',
    'NewsprintGothicATR-Article': 'family/newsprint-gothic/NewsprintGothicATR-450-Article.woff2',
    'NewsprintGothicATR-Byline': 'family/newsprint-gothic/NewsprintGothicATR-650-Byline.woff2',
    'NewsprintGothicATR-Headline': 'family/newsprint-gothic/NewsprintGothicATR-750-Headline.woff2',
    'TiffanyGothicATR-Regular': 'family/tiffany-gothic/TiffanyGothicATR-Regular.woff2',
}
SIZES = [96, 72, 60, 48, 36, 30, 24, 18, 14, 12]

words = json.loads((ROOT / 'specimen-words.json').read_text())
previous = json.loads((ROOT / 'specimen-candidates.json').read_text())
bank = list(words)
# The historical sentence corpus is not always available; the lines already
# vetted in the shortlists are a reliable, self-contained sentence source.
for lines in previous.values():
    for group in lines.values():
        bank.extend(group)
for source in sorted(Path('/tmp/atf_books').glob('*.txt')):
    bank.extend(' '.join(line.split()) for line in source.read_text(errors='replace').splitlines()
                if len(' '.join(line.split())) > 45)
# Preserve source entries; never concatenate fragments to fill a line.
bank = [s for s in dict.fromkeys(bank)
        if re.fullmatch(r"[A-Z][A-Za-z ,&'’.-]+", s)
        and not re.search(r'\b(Point|Series|fonts?|Ty|pe|Ap)\b', s, re.I)
        and not re.search(r'\b(and|or|the|of|to|in|by|with|for|a|an)$', s, re.I)]
word_bank = {w.lower() for w in words}
def clean(text):
    if text.rstrip().endswith((',', '-', ';', ':')):
        return False
    if re.search(r'\b(which|that|whose|who|while|as|but|into|from|upon|Ills)$', text, re.I):
        return False
    return all(w.lower() in word_bank for w in re.findall(r'[A-Za-z]+', text))

choices = json.loads((ROOT / 'specimen-selection.json').read_text())
shortlists, selected = {}, {}
for key, path in FONTS.items():
    font = TTFont(ROOT / path)
    font.flavor = None
    data = io.BytesIO()
    font.save(data)
    face = hb.Face(data.getvalue())
    hbfont = hb.Font(face)
    def measure(text):
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(hbfont, buf)
        return sum(p.x_advance for p in buf.glyph_positions) / face.upem
    measured = [(s, measure(s)) for s in bank]
    shortlists[key], selected[key] = {}, {}
    for size in SIZES:
        upper = 295.5
        while True:
            fitting = sorted([(s, w * size) for s, w in measured if 278 <= w * size <= upper],
                             key=lambda item: -item[1])[:40]
            # Lighter faces are slightly wider at the smallest sizes; widen the
            # upper bound until there is a full shortlist of fitting lines.
            if len(fitting) == 40 or upper > 340:
                break
            upper += 2.5
        if len(fitting) < 40:
            # Fall back to vetted clean lines from neighbouring size buckets.
            lower = {12: 150, 14: 190}.get(size, 278)
            source = {s for lines in previous.values() for group in lines.values()
                      for s in group if clean(s)}
            fitting = sorted([(s, measure(s) * size) for s in source
                              if lower <= measure(s) * size <= upper],
                             key=lambda item: -item[1])[:40]
        if len(fitting) < 40:
            raise ValueError(f'{key} {size}: only {len(fitting)} candidates')
        shortlists[key][size] = [s for s, w in fitting]
        indices = choices.get(key, {}).get(str(size), list(range(10)))
        selected[key][size] = [fitting[i][0] for i in indices]
        print(key, size, ' | '.join(selected[key][size]))
(ROOT / 'specimen-candidates.json').write_text(json.dumps(shortlists, indent=1) + '\n')
(ROOT / 'specimen-lines.json').write_text(json.dumps(selected, indent=1) + '\n')
