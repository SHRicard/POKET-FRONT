#!/usr/bin/env python3
"""Genera el PDF del manual de usuario a partir de manual-de-usuario.md.

Cada captura citada en el manual (FOTO CAPTURA/claro/<archivo>) se muestra junto a su versión del
tema oscuro (FOTO CAPTURA/oscuro/<archivo>), una al lado de la otra. Las del celular van en un marco
de teléfono; las de una computadora (más anchas que altas, como la página web), en una ventana de
navegador y solas en su fila.

Uso (desde la carpeta MANUAL):
    pip install markdown pillow     # una sola vez (mejor dentro de un venv)
    python3 generar-pdf.py          # -> manual-de-usuario.pdf

Necesita Google Chrome / Chromium instalado (imprime el HTML a PDF).
"""
import html
import re
import shutil
import subprocess
import tempfile
from datetime import date
from pathlib import Path

import markdown
from markdown.extensions.toc import slugify_unicode
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
SOURCE = HERE / 'manual-de-usuario.md'
SHOTS = HERE / 'FOTO CAPTURA'
THEMES = (('claro', 'Claro'), ('oscuro', 'Oscuro'))
LOGO = HERE.parent / 'assets' / 'images' / 'launch-logo.png'
OUTPUT = HERE / 'manual-de-usuario.pdf'
COVER_SHOT = '01-grabaciones-inicio.png'
COVER_LIGHT = '#eef3ff'
COVER_DARK = '#0b1220'

IMAGE_WIDTH_PX = 720  # screenshots are 1080 px wide; 720 is plenty for print
JPEG_QUALITY = 85
FRAME_PX = 18
FRAME_RADIUS_PX = 56
MAX_PAIRS_PER_ROW = 3
# Computer screenshots (the web page) are not phone-shaped: from this width / height ratio a
# screenshot gets a browser window frame and is sized by width, alone in its row.
WIDE_MIN_ASPECT = 0.8
WIDE_IMAGE_WIDTH_PX = 1080
WINDOW_BAR_PX = 44
WINDOW_BORDER_PX = 9
WINDOW_RADIUS_PX = 18
WINDOW_DOTS = ('#f87171', '#fbbf24', '#34d399')
WIDE_SHOTS: set[str] = set()  # stems of the computer screenshots, filled by export_shot
MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
          'septiembre', 'octubre', 'noviembre', 'diciembre']

CSS = """
@page { size: A4; margin: 18mm 18mm 20mm 18mm;
  @bottom-center { content: counter(page); font: 9pt 'Inter', sans-serif; color: #6b7280; }
  @top-right { content: 'useTeam Pocket · Manual de usuario'; font: 8pt 'Inter', sans-serif; color: #9ca3af; }
}
@page cover { margin: 0; @bottom-center { content: none; } @top-right { content: none; } }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: 'Inter', 'Helvetica Neue', 'Liberation Sans', Arial, sans-serif; font-size: 10.5pt;
  line-height: 1.55; color: #1f2937; margin: 0; }

/* Cover: left half light, right half dark, one phone in each theme. */
.cover { page: cover; height: 297mm; width: 210mm; position: relative; overflow: hidden;
  background: linear-gradient(90deg, #eef3ff 0 50%, #0b1220 50% 100%); break-after: page; }
.cover .head { position: absolute; top: 16mm; left: 0; right: 0; text-align: center; }
.cover .head .logo { display: inline-block; background: #0b1220; padding: 4mm 7mm; border-radius: 5mm;
  box-shadow: 0 1.5mm 5mm rgba(0,0,0,.25); }
.cover .head .logo img { width: 40mm; display: block; }
.cover .title { display: inline-block; margin-top: 6mm; padding: 6mm 12mm; border-radius: 5mm;
  background: #2563eb; color: #fff; box-shadow: 0 2mm 6mm rgba(37,99,235,.35); }
.cover .title b { display: block; font-size: 30pt; letter-spacing: -0.5px; }
.cover .title span { display: block; font-size: 11pt; color: #dbeafe; margin-top: 1mm; }
.cover .phones { position: absolute; top: 104mm; left: 0; right: 0; display: flex; justify-content: center; gap: 28mm; }
.cover .phones div { text-align: center; font-size: 10pt; font-weight: 700; letter-spacing: 2px;
  text-transform: uppercase; }
.cover .phones div:first-child { color: #1e3a8a; }
.cover .phones div:last-child { color: #bfdbfe; }
.cover .phones img { height: 148mm; display: block; margin-top: 3mm; }
.cover .meta { position: absolute; bottom: 12mm; left: 0; right: 0; text-align: center; font-size: 9pt; }
.cover .meta span { padding: 0 6mm; }
.cover .meta span:first-child { color: #475569; }
.cover .meta span:last-child { color: #94a3b8; }

h1 { display: none; }
h2 { break-before: page; font-size: 20pt; color: #111827; margin: 0 0 5mm; padding-bottom: 3mm;
  border-bottom: 3px solid #2563eb; }
h2[id$="ndice"] { break-before: avoid; margin-top: 8mm; }
h2[id$="ndice"] + ol { columns: 2; column-gap: 10mm; }
h3 { font-size: 13pt; color: #1d4ed8; margin: 7mm 0 2mm; break-after: avoid; }
p, li { orphans: 3; widows: 3; }
ul, ol { padding-left: 6mm; }
li { margin: 1mm 0; }
strong { color: #111827; }
code { font-family: 'DejaVu Sans Mono', monospace; font-size: 8.5pt; background: #f3f4f6;
  padding: 0.3mm 1.2mm; border-radius: 1mm; }
a { color: #2563eb; text-decoration: none; }
blockquote { margin: 4mm 0; padding: 3mm 5mm; background: #eff6ff; border-left: 4px solid #2563eb;
  border-radius: 0 2mm 2mm 0; color: #1e3a8a; font-size: 9.5pt; }
blockquote p { margin: 0; }
hr { display: none; }

/* A screenshot in both themes. */
.row { display: flex; justify-content: center; gap: 8mm; margin: 5mm 0; break-inside: avoid; }
figure.pair { margin: 0; text-align: center; break-inside: avoid; }
.pair .shots { display: flex; gap: 3mm; justify-content: center; }
.pair .shot { display: flex; flex-direction: column; align-items: center; }
.pair .shot img { display: block; height: 100mm; }
.row.n2 .shot img { height: 70mm; }
.row.n3 .shot img { height: 52mm; }
.tag { font-size: 6.5pt; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;
  padding: 0.4mm 2.2mm; border-radius: 3mm; margin-bottom: 1.2mm; }
.tag.claro { background: #eef2ff; color: #1e3a8a; border: 0.3mm solid #c7d2fe; }
.tag.oscuro { background: #111827; color: #e5e7eb; }
figcaption { font-size: 8.5pt; color: #6b7280; margin-top: 1.5mm; }
.row.n3 figcaption { font-size: 7.5pt; }
.row.wide .shot img { height: auto; width: 83mm; }

table { border-collapse: collapse; width: 100%; margin: 4mm 0; font-size: 9pt; }
th, td { border: 1px solid #e5e7eb; padding: 1.5mm 2.5mm; text-align: left; vertical-align: top; }
th { background: #f3f4f6; }
tr { break-inside: avoid; }
"""


def long_date() -> str:
    today = date.today()
    return f'{today.day} de {MONTHS[today.month - 1]} de {today.year}'


def framed(screen: Image.Image, background: str = 'white') -> Image.Image:
    """Draws a dark rounded phone frame around a screenshot (`background` outside the corners).

    The frame is part of the image so Chrome never splits it across pages, as it does with a CSS
    border."""
    width, height = screen.size
    out = Image.new('RGB', (width + 2 * FRAME_PX, height + 2 * FRAME_PX), background)
    draw = ImageDraw.Draw(out)
    draw.rounded_rectangle((0, 0, out.width - 1, out.height - 1), radius=FRAME_RADIUS_PX, fill='#111827')
    mask = Image.new('L', screen.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, width - 1, height - 1), radius=FRAME_RADIUS_PX - FRAME_PX, fill=255)
    out.paste(screen, (FRAME_PX, FRAME_PX), mask)
    return out


def window_framed(screen: Image.Image) -> Image.Image:
    """Draws a browser window around a computer screenshot: a dark title bar with three dots."""
    width, height = screen.size
    out = Image.new('RGB', (width + 2 * WINDOW_BORDER_PX, height + WINDOW_BAR_PX + WINDOW_BORDER_PX), 'white')
    draw = ImageDraw.Draw(out)
    draw.rounded_rectangle((0, 0, out.width - 1, out.height - 1), radius=WINDOW_RADIUS_PX, fill='#111827')
    dot = WINDOW_BAR_PX // 3
    for index, color in enumerate(WINDOW_DOTS):
        left = WINDOW_BAR_PX // 2 + index * dot * 2
        top = (WINDOW_BAR_PX - dot) // 2
        draw.ellipse((left, top, left + dot, top + dot), fill=color)
    out.paste(screen, (WINDOW_BORDER_PX, WINDOW_BAR_PX))
    return out


def export_shot(name: str, build_dir: Path, prefix: str = '', backgrounds: dict[str, str] | None = None) -> None:
    """Writes the light and dark versions of a screenshot as framed, smaller JPEGs."""
    for folder, _ in THEMES:
        target = build_dir / f'{prefix}{folder}__{Path(name).stem}.jpg'
        if target.exists():
            continue
        source = SHOTS / folder / name
        if not source.exists():
            raise SystemExit(f'Falta la captura {source}')
        image = Image.open(source).convert('RGB')
        if image.width / image.height >= WIDE_MIN_ASPECT:
            WIDE_SHOTS.add(Path(name).stem)
            height = round(image.height * WIDE_IMAGE_WIDTH_PX / image.width)
            window_framed(image.resize((WIDE_IMAGE_WIDTH_PX, height), Image.LANCZOS)).save(
                target, 'JPEG', quality=JPEG_QUALITY, optimize=True)
            continue
        height = round(image.height * IMAGE_WIDTH_PX / image.width)
        background = (backgrounds or {}).get(folder, 'white')
        framed(image.resize((IMAGE_WIDTH_PX, height), Image.LANCZOS), background).save(
            target, 'JPEG', quality=JPEG_QUALITY, optimize=True)


def pair_html(alt: str, name: str) -> str:
    stem = Path(name).stem
    shots = ''.join(
        f'<div class="shot"><span class="tag {folder}">{label}</span>'
        f'<img src="{folder}__{stem}.jpg" alt="{alt} — tema {label.lower()}"></div>'
        for folder, label in THEMES
    )
    if stem in WIDE_SHOTS:
        # Alone in its row: the row grouping below only matches `class="pair"`.
        return (f'<div class="row wide"><figure class="pair wide"><div class="shots">{shots}</div>'
                f'<figcaption>{alt}</figcaption></figure></div>')
    return f'<figure class="pair"><div class="shots">{shots}</div><figcaption>{alt}</figcaption></figure>'


def build_body(md_text: str, build_dir: Path) -> str:
    md_text = re.sub(r'^---\n.*?\n---\n', '', md_text, flags=re.S)  # front matter

    # Each screenshot reference becomes a placeholder the HTML step turns into a light / dark pair.
    def reference(match: re.Match) -> str:
        alt, path = match.group(1), match.group(2)
        name = Path(path).name
        export_shot(name, build_dir)
        return f'![{alt}]({name})'

    md_text = re.sub(r'!\[([^\]]*)\]\(<FOTO CAPTURA/(?:claro|oscuro)/([^>]+)>\)', reference, md_text)
    body = markdown.markdown(
        md_text,
        extensions=['tables', 'toc', 'sane_lists'],
        extension_configs={'toc': {'slugify': slugify_unicode}},
    )
    body = re.sub(
        r'<p><img alt="([^"]*)" src="([^"]+)" ?/?></p>',
        lambda m: pair_html(m.group(1), m.group(2)),
        body,
    )

    # Consecutive screenshots share a row (up to three pairs per row).
    one_pair = r'<figure class="pair">(?:(?!</figure>).)*</figure>'

    def row(match: re.Match) -> str:
        pairs = re.findall(one_pair, match.group(0), flags=re.S)
        rows = [pairs[i:i + MAX_PAIRS_PER_ROW] for i in range(0, len(pairs), MAX_PAIRS_PER_ROW)]
        return ''.join(f'<div class="row n{len(r)}">{"".join(r)}</div>' for r in rows)

    return re.sub(rf'(?:{one_pair}\s*)+', row, body, flags=re.S)


def cover_html(build_dir: Path) -> str:
    shutil.copy(LOGO, build_dir / 'logo.png')
    export_shot(COVER_SHOT, build_dir, 'cover_', {'claro': COVER_LIGHT, 'oscuro': COVER_DARK})
    stem = Path(COVER_SHOT).stem
    phones = ''.join(
        f'<div>Tema {label.lower()}<img src="cover_{folder}__{stem}.jpg" alt=""></div>' for folder, label in THEMES
    )
    return f"""<section class="cover">
<div class="head"><span class="logo"><img src="logo.png" alt="useTeam Pocket"></span><br>
<div class="title"><b>Manual de usuario</b><span>Graba, transcribe, resume y pregúntale a tus reuniones</span></div></div>
<div class="phones">{phones}</div>
<div class="meta"><span>useTeam Pocket · versión 1.0.0</span><span>{html.escape(long_date())}</span></div>
</section>"""


def find_chrome() -> str:
    for name in ('google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'):
        path = shutil.which(name)
        if path:
            return path
    raise SystemExit('No se encontró Google Chrome / Chromium.')


def main() -> None:
    with tempfile.TemporaryDirectory(prefix='manual-pdf-') as tmp:
        build_dir = Path(tmp)
        page = f"""<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>useTeam Pocket — Manual de usuario</title><style>{CSS}</style></head><body>
{cover_html(build_dir)}
{build_body(SOURCE.read_text(encoding='utf-8'), build_dir)}</body></html>"""
        (build_dir / 'manual.html').write_text(page, encoding='utf-8')
        subprocess.run(
            [find_chrome(), '--headless=new', '--disable-gpu', '--no-sandbox',
             '--no-pdf-header-footer', '--allow-file-access-from-files',
             f'--print-to-pdf={OUTPUT}', (build_dir / 'manual.html').as_uri()],
            check=True, capture_output=True,
        )
    print(f'PDF generado: {OUTPUT} ({OUTPUT.stat().st_size / 1_048_576:.1f} MB)')


if __name__ == '__main__':
    main()
