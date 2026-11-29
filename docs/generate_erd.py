"""Generate docs/erd.png in Nothing's monochrome dot-matrix style."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

W, H = 1720, 1160
BG = (5, 5, 5)
GRID = (24, 24, 24)
WHITE = (255, 255, 255)
MUTED = (140, 140, 140)
RED = (255, 45, 45)
BOX_BG = (11, 11, 11)

FONT_BOLD = "C:/Windows/Fonts/consolab.ttf"
FONT_REG = "C:/Windows/Fonts/consola.ttf"


def font(size, bold=False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


F_TITLE = font(38, True)
F_SUB = font(17)
F_SMALL = font(14)
F_HEAD = font(19, True)
F_FIELD = font(17)
F_TYPE = font(15)
F_TAG = font(13, True)
F_REL = font(16, True)

img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img)

# dot-matrix background
for x in range(18, W, 26):
    for y in range(18, H, 26):
        d.ellipse((x, y, x + 2, y + 2), fill=GRID)

# header
d.rectangle((70, 56, 94, 80), fill=RED)
d.text((110, 48), "NOTHING", font=F_TITLE, fill=WHITE)
d.text((112, 100), "CATALOG API  /  ENTITY RELATIONSHIP DIAGRAM", font=F_SUB, fill=MUTED)
d.text((W - 300, 62), "DATA MODEL  v1.0", font=F_SUB, fill=MUTED)
d.text((W - 300, 92), "2026.11.29", font=F_SMALL, fill=MUTED)
d.line((70, 138, W - 70, 138), fill=(60, 60, 60), width=2)


def draw_table(x, y, title, rows, note=None):
    row_h = 34
    head_h = 48
    note_h = 30 if note else 0
    width = 386
    height = head_h + row_h * len(rows) + note_h

    d.rectangle((x, y, x + width, y + height), fill=BOX_BG, outline=WHITE, width=2)
    d.rectangle((x, y, x + width, y + head_h), fill=WHITE)
    d.text((x + 16, y + 13), title.upper(), font=F_HEAD, fill=(0, 0, 0))
    d.text((x + width - 60, y + 16), str(len(rows)).zfill(2), font=F_TAG, fill=(90, 90, 90))

    for i, (name, typ, tag) in enumerate(rows):
        ry = y + head_h + i * row_h
        if i % 2 == 1:
            d.rectangle((x + 1, ry, x + width - 1, ry + row_h), fill=(15, 15, 15))
        if i:
            d.line((x + 10, ry, x + width - 10, ry), fill=(38, 38, 38), width=1)
        d.text((x + 16, ry + 9), name, font=F_FIELD, fill=WHITE)
        tw = d.textlength(typ, font=F_TYPE)
        d.text((x + width - 18 - tw, ry + 10), typ, font=F_TYPE, fill=MUTED)
        if tag:
            tag_w = d.textlength(tag, font=F_TAG)
            d.text((x + 168, ry + 11), tag, font=F_TAG, fill=RED)
    if note:
        ny = y + head_h + row_h * len(rows) + 7
        d.text((x + 16, ny), note, font=F_SMALL, fill=RED)
    return (x, y, x + width, y + height)


users = draw_table(
    90, 190, "users",
    [
        ("id", "UUID", "PK"),
        ("name", "VARCHAR(80)", ""),
        ("email", "VARCHAR(160)", "UNIQUE"),
        ("password_hash", "VARCHAR(255)", ""),
        ("role", "USER | ADMIN", ""),
        ("created_at", "TIMESTAMPTZ", ""),
        ("updated_at", "TIMESTAMPTZ", ""),
    ],
)

categories = draw_table(
    90, 560, "categories",
    [
        ("id", "UUID", "PK"),
        ("slug", "VARCHAR(80)", "UNIQUE"),
        ("name", "VARCHAR(120)", ""),
        ("description", "TEXT NULL", ""),
        ("created_at", "TIMESTAMPTZ", ""),
        ("updated_at", "TIMESTAMPTZ", ""),
    ],
)

products = draw_table(
    620, 330, "products",
    [
        ("id", "UUID", "PK"),
        ("slug", "VARCHAR(80)", "UNIQUE"),
        ("name", "VARCHAR(160)", ""),
        ("description", "TEXT NULL", ""),
        ("price", "DECIMAL(12,2)", ""),
        ("category_id", "UUID", "FK"),
        ("created_at", "TIMESTAMPTZ", ""),
        ("updated_at", "TIMESTAMPTZ", ""),
    ],
)

attributes = draw_table(
    1210, 180, "attributes",
    [
        ("id", "UUID", "PK"),
        ("product_id", "UUID", "FK"),
        ("key", "VARCHAR(64)", ""),
        ("value", "VARCHAR(255)", ""),
        ("created_at", "TIMESTAMPTZ", ""),
    ],
    note="UNIQUE (product_id, key)",
)

stock = draw_table(
    1210, 650, "stock",
    [
        ("id", "UUID", "PK"),
        ("product_id", "UUID", "FK"),
        ("quantity", "INTEGER", ""),
        ("reserved", "INTEGER", ""),
        ("updated_at", "TIMESTAMPTZ", ""),
    ],
    note="UNIQUE (product_id)",
)


def relation(a, b, label, y_a, y_b, dashed=False):
    x1, y1 = a[2], y_a
    x2, y2 = b[0], y_b
    mid = (x1 + x2) // 2
    color = WHITE
    d.line((x1, y1, mid, y1), fill=color, width=2)
    d.line((mid, y1, mid, y2), fill=color, width=2)
    d.line((mid, y2, x2, y2), fill=color, width=2)
    for px, py in ((x1, y1), (x2, y2)):
        d.ellipse((px - 5, py - 5, px + 5, py + 5), fill=RED)
    tw = d.textlength(label, font=F_REL)
    d.rectangle((mid - tw / 2 - 8, (y1 + y2) // 2 - 13,
                 mid + tw / 2 + 8, (y1 + y2) // 2 + 13), fill=BG)
    d.text((mid - tw / 2, (y1 + y2) // 2 - 9), label, font=F_REL, fill=WHITE)


relation(categories, products, "1 : N  HAS", 700, 520)
relation(products, attributes, "1 : N  SPECS", 440, 320)
relation(products, stock, "1 : 1  BALANCE", 560, 780)

# legend
ly = 1070
d.text((70, ly - 34), "LEGEND", font=F_HEAD, fill=WHITE)
d.rectangle((70, ly, 86, ly + 16), fill=RED)
d.text((98, ly - 1), "PRIMARY / FOREIGN KEY", font=F_SMALL, fill=MUTED)
d.line((390, ly + 8, 450, ly + 8), fill=WHITE, width=2)
d.text((462, ly - 1), "RELATION", font=F_SMALL, fill=MUTED)
d.text((620, ly - 1), "UNIQUE MARKER = RED TAG", font=F_SMALL, fill=MUTED)
d.text((1000, ly - 1), "ALL TIMESTAMPS: UTC", font=F_SMALL, fill=MUTED)

out = Path(__file__).with_name("erd.png")
img.save(out)
print("saved", out, img.size)
