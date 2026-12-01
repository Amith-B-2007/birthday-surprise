"""Builds the link preview that WhatsApp and other apps show when the link is shared.

One link can be personalised for many different people, so the preview does not name
anyone: it says the surprise is "just for you". It reads builtBy and siteUrl from
config.js, then writes preview.jpg and the preview tags in index.html. Run it again
whenever one of those two changes:

    python make_preview.py

Needs Pillow (pip install pillow) and uses fonts that ship with Windows.
"""
import html
import math
import random
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).parent
FONTS = Path("C:/Windows/Fonts")
WIDTH, HEIGHT = 1200, 630  # the size link previews expect
SCALE = 2  # drawn at twice the size and shrunk at the end, for smooth edges

INK = (247, 242, 255)  # light text on the dark Aura background
PARTY = [(244, 63, 110), (236, 72, 153), (249, 115, 22), (253, 224, 71), (34, 211, 238), (168, 85, 247), (74, 222, 128)]


def setting(config, key):
    """Reads a text setting such as  name: "Bestie"  out of config.js."""
    found = re.search(rf'^\s*{key}:\s*"([^"]*)"', config, re.MULTILINE)
    if not found:
        raise SystemExit(f'Could not find  {key}: "..."  in config.js')
    return found.group(1)


def px(value):
    return round(value * SCALE)


def font(file, size):
    return ImageFont.truetype(str(FONTS / file), px(size))


def horizontal_gradient(size, colours):
    """An image fading left to right through the given colours."""
    strip = Image.new("RGB", (len(colours), 1))
    strip.putdata(colours)
    return strip.resize(size, Image.BILINEAR)


def backdrop():
    """A dark night with glowing clouds of colour in the corners, like the site itself."""
    small = Image.new("RGB", (WIDTH // 8, HEIGHT // 8), (11, 7, 22))
    draw = ImageDraw.Draw(small)
    for colour, (x, y), radius in [
        ((200, 30, 110), (0, 0), 62),
        ((100, 45, 200), (150, 0), 58),
        ((10, 130, 160), (20, 78), 56),
        ((190, 80, 20), (150, 78), 60),
    ]:
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=colour)
    small = small.filter(ImageFilter.GaussianBlur(16))
    return small.resize((px(WIDTH), px(HEIGHT)), Image.BICUBIC).convert("RGBA")


def confetti(draw, rng):
    """Paper confetti scattered around the edges, leaving the middle clear for the words."""
    placed = 0
    while placed < 80:
        x, y = rng.uniform(0, WIDTH), rng.uniform(0, HEIGHT)
        over_words = 190 < x < 1010 and 110 < y < 540
        over_credit = 400 < x < 800 and y > 520
        if over_words or over_credit:
            continue
        w, h, turn = rng.uniform(10, 18), rng.uniform(14, 26), rng.uniform(0, math.pi)
        cos, sin = math.cos(turn), math.sin(turn)
        corners = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
        draw.polygon([(px(x + cx * cos - cy * sin), px(y + cx * sin + cy * cos)) for cx, cy in corners], fill=rng.choice(PARTY))
        placed += 1


def balloon(draw, x, y, radius, colour):
    """One balloon centred on (x, y) with a highlight, a knot and a string."""
    tall = radius * 1.22
    draw.line([(px(x), px(y + tall)), (px(x + radius * 0.25), px(y + tall + radius * 1.1)), (px(x - radius * 0.1), px(y + tall + radius * 2.2))],
              fill=(255, 255, 255), width=px(2.5), joint="curve")
    draw.ellipse((px(x - radius), px(y - tall), px(x + radius), px(y + tall)), fill=colour)
    draw.polygon([(px(x), px(y + tall - 3)), (px(x - 9), px(y + tall + 12)), (px(x + 9), px(y + tall + 12))], fill=colour)
    draw.ellipse((px(x - radius * 0.55), px(y - tall * 0.62), px(x - radius * 0.18), px(y - tall * 0.2)), fill=(255, 255, 255, 150))


def spaced_text(draw, centre_x, y, text, face, fill, spacing):
    """Capital letters set a little apart, centred on centre_x."""
    widths = [draw.textlength(letter, font=face) for letter in text]
    x = px(centre_x) - (sum(widths) + px(spacing) * (len(text) - 1)) / 2
    for letter, width in zip(text, widths):
        draw.text((x, px(y)), letter, font=face, fill=fill)
        x += width + px(spacing)


def fitted_font(draw, file, text, largest, widest):
    """The biggest size, up to `largest`, at which the text is no wider than `widest`."""
    size = largest
    while size > 40 and draw.textlength(text, font=font(file, size)) > px(widest):
        size -= 4
    return font(file, size)


def gradient_text(image, centre, text, face, colours):
    """Text filled with a left-to-right gradient, over a soft glow of its first colour."""
    mask = Image.new("L", image.size, 0)
    ImageDraw.Draw(mask).text((px(centre[0]), px(centre[1])), text, font=face, fill=255, anchor="mm")
    glow = Image.new("RGBA", image.size, colours[0] + (0,))
    glow.putalpha(mask.filter(ImageFilter.GaussianBlur(px(10))).point(lambda v: v * 0.45))
    image.alpha_composite(glow, (0, px(10)))
    left, _, right, _ = mask.getbbox()
    fill = Image.new("RGB", image.size, colours[0])
    fill.paste(horizontal_gradient((right - left, image.size[1]), colours), (left, 0))
    image.paste(fill, (0, 0), mask)


def draw_preview(built_by):
    rng = random.Random(7)  # fixed seed: the same confetti every run
    image = backdrop()
    draw = ImageDraw.Draw(image, "RGBA")

    confetti(draw, rng)
    balloon(draw, 96, 250, 50, (251, 113, 133))
    balloon(draw, 150, 400, 40, (192, 132, 252))
    balloon(draw, 1106, 230, 52, (96, 165, 250))
    balloon(draw, 1052, 392, 40, (253, 224, 71))

    spaced_text(draw, 600, 128, "A BIRTHDAY SURPRISE", font("segoeuib.ttf", 34), INK, 7)

    headline = "Just for You"
    headline_face = fitted_font(draw, "segoescb.ttf", headline, 170, 800)
    gradient_text(image, (600, 290), headline, headline_face, [(255, 45, 120), (192, 38, 211), (124, 58, 237)])

    # "Tap to open" button
    box = (px(410), px(418), px(790), px(498))
    button = horizontal_gradient((box[2] - box[0], box[3] - box[1]), [(255, 77, 141), (255, 111, 97), (255, 166, 77)])
    rounded = Image.new("L", button.size, 0)
    ImageDraw.Draw(rounded).rounded_rectangle((0, 0, button.size[0] - 1, button.size[1] - 1), radius=button.size[1] // 2, fill=255)
    shadow = Image.new("RGBA", image.size, (255, 77, 141, 0))
    shadow.paste((255, 77, 141, 120), (box[0], box[1] + px(12)), rounded)
    image.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(px(12))))
    image.paste(button, box[:2], rounded)
    draw.text((px(600), px(456)), "Tap to open", font=font("segoeuib.ttf", 38), fill=(255, 255, 255), anchor="mm")

    # "Built by" credit
    label, signature = font("seguisb.ttf", 22), font("segoescb.ttf", 34)
    label_width = sum(draw.textlength(letter, font=label) for letter in "BUILT BY") + px(5) * 7
    total = label_width + px(14) + draw.textlength(built_by, font=signature)
    spaced_text(draw, 600 - (total / 2 - label_width / 2) / SCALE, 562, "BUILT BY", label, (200, 190, 220), 5)
    draw.text((px(600) - total / 2 + label_width + px(14), px(576)), built_by, font=signature, fill=(255, 140, 195), anchor="lm")

    return image.resize((WIDTH, HEIGHT), Image.LANCZOS).convert("RGB")


def preview_tags(site_url):
    title = "A birthday surprise, just for you 🎂"
    description = "Someone made something special just for you. Tap to open ✨"
    base = site_url.rstrip("/")
    tags = [
        ("name", "description", description),
        ("property", "og:type", "website"),
        ("property", "og:title", title),
        ("property", "og:description", description),
        # WhatsApp only shows the picture when this is a full address
        ("property", "og:image", f"{base}/preview.jpg" if base else "preview.jpg"),
        ("property", "og:image:width", str(WIDTH)),
        ("property", "og:image:height", str(HEIGHT)),
        ("name", "twitter:card", "summary_large_image"),
    ]
    if base:
        tags.append(("property", "og:url", f"{base}/"))
    lines = [f'  <meta {kind}="{key}" content="{html.escape(value, quote=True)}">' for kind, key, value in tags]
    return "\n".join(["<!-- preview:start (written by make_preview.py: change config.js and run it again) -->", *lines, "  <!-- preview:end -->"])


def main():
    config = (ROOT / "config.js").read_text(encoding="utf-8")
    built_by, site_url = setting(config, "builtBy"), setting(config, "siteUrl")

    draw_preview(built_by).save(ROOT / "preview.jpg", quality=88, optimize=True)

    page = ROOT / "index.html"
    markup = page.read_text(encoding="utf-8")
    block = re.compile(r"<!-- preview:start.*?<!-- preview:end -->", re.DOTALL)
    if not block.search(markup):
        raise SystemExit("index.html has no <!-- preview:start --> ... <!-- preview:end --> block to fill in")
    page.write_text(block.sub(lambda _: preview_tags(site_url), markup), encoding="utf-8", newline="\n")

    print(f"preview.jpg and the preview tags in index.html are up to date (built by {built_by})")
    if not site_url:
        print('siteUrl in config.js is empty. Once the site is online, put its address there and run this again,')
        print("otherwise WhatsApp will show the title but not the picture.")


if __name__ == "__main__":
    main()
