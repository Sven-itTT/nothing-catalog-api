#!/usr/bin/env python3
"""Generate a step-by-step submission guide video for NOTHING / CATALOG API.

Silent MP4 with large on-screen text, typewriter command animation and fades.
Style: Nothing brand monochrome (near-black, white, dot matrix).

Requires: Pillow, imageio-ffmpeg (pip install pillow imageio-ffmpeg)
Run: python docs/generate_video.py [output.mp4]
"""

import math
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg

W, H = 1280, 720
FPS = 20
BG = (10, 10, 11)
FG = (245, 245, 245)
MUTED = (150, 150, 155)
DIM = (85, 85, 90)
GRID = (28, 28, 30)
LINE = (55, 55, 58)
OK = (120, 220, 170)
ERR = (235, 110, 110)
PANEL = (18, 18, 20)

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / 'nothing-catalog-api-submission-guide.mp4'

FONT_DIR = Path('C:/Windows/Fonts')
F_REG = FONT_DIR / 'segoeui.ttf'
F_BOLD = FONT_DIR / 'segoeuib.ttf'
F_MONO = FONT_DIR / 'consola.ttf'


def font(path, size):
    return ImageFont.truetype(str(path), size)


F_H1 = font(F_BOLD, 58)
F_H2 = font(F_BOLD, 34)
F_BODY = font(F_REG, 27)
F_SMALL = font(F_REG, 20)
F_CODE = font(F_MONO, 24)
F_TAG = font(F_BOLD, 18)
F_NUM = font(F_BOLD, 96)


# (title, eyebrow, kind, payload, duration_seconds)
# kind: 'check' bullets with status chips | 'code' terminal block | 'bullets' plain | 'end' final card
SLIDES = [
    ('КАК СДАТЬ КУРСОВУЮ', 'NOTHING / CATALOG API', 'title',
     ['REST API на Node.js, Express, Prisma и PostgreSQL', 'Пошаговая инструкция: от репозитория до защиты'], 4.5),

    ('ЧТО СДАЁМ', '01 / КОМПЛЕКТ МАТЕРИАЛОВ', 'check',
     [
         ('Ссылка на GitHub', 'github.com/Sven-itTT/nothing-catalog-api', 'ok'),
         ('Работающий REST API', 'src/, prisma/, package.json', 'ok'),
         ('README.md и .env.example', 'без реальных секретов', 'ok'),
         ('ER-диаграмма', 'docs/erd.png — в README и в записке', 'ok'),
         ('Пояснительная записка', 'docs/report.md', 'ok'),
     ], 6.5),

    ('ШАГ 1 · GITHUB', '02 / ПУБЛИКАЦИЯ', 'code',
     [
         ('$ cd nothing-catalog-api', 'dim'),
         ('$ git push', 'cmd'),
         ('e308222..b60246f  main -> main', 'ok'),
         ('Проверь: docs/demo.md, postman_collection.json, report.md', 'plain'),
         ('Проверь: .env на GitHub отсутствует (404)', 'ok'),
     ], 7.0),

    ('ШАГ 2 · БАЗА ДАННЫХ', '03 / POSTGRESQL', 'code',
     [
         ('$ # PostgreSQL локально или облако (Neon / Supabase)', 'dim'),
         ('$ # В .env задай реальные значения:', 'dim'),
         ('DATABASE_URL="postgresql://..."', 'cmd'),
         ('JWT_SECRET="длинная случайная строка"', 'cmd'),
         ('.env НЕ коммитить — только .env.example', 'err'),
     ], 7.0),

    ('ШАГ 3 · СХЕМА И ДАННЫЕ', '04 / PRISMA', 'code',
     [
         ('$ npx prisma migrate deploy', 'cmd'),
         ('$ npm run db:seed', 'cmd'),
         ('$ npm start', 'cmd'),
         ('Результат: admin@nothing.local / user@nothing.local', 'ok'),
         ('3 категории, 4 товара, характеристики и остатки', 'plain'),
     ], 7.0),

    ('ШАГ 4 · ПРОВЕРКА СЕРВЕРА', '05 / HEALTH', 'code',
     [
         ('$ curl http://localhost:3000/api/health', 'cmd'),
         ('200 OK  {"status":"ok"}', 'ok'),
         ('Если 500 — проверь DATABASE_URL и миграции', 'err'),
     ], 5.0),

    ('ШАГ 5 · РЕГИСТРАЦИЯ', '06 / AUTH', 'code',
     [
         ('$ curl -X POST /api/auth/register \\', 'cmd'),
         ('  -H "Content-Type: application/json" \\', 'cmd'),
         ('  -d \'{"name":"User","email":"u@t.local",', 'cmd'),
         ('      "password":"User12345"}\'', 'cmd'),
         ('201  →  роль USER, без passwordHash в ответе', 'ok'),
         ('409  →  email уже занят', 'err'),
     ], 7.5),

    ('ШАГ 6 · ВХОД И JWT', '07 / LOGIN', 'code',
     [
         ('$ curl -X POST /api/auth/login \\', 'cmd'),
         ('  -d \'{"email":"admin@nothing.local",', 'cmd'),
         ('      "password":"Admin12345"}\'', 'cmd'),
         ('200  →  {"accessToken":"eyJhbGciOi...",', 'ok'),
         ('        "user":{"role":"ADMIN"}}', 'ok'),
         ('401  →  неверный email ИЛИ пароль (одно сообщение)', 'err'),
     ], 7.5),

    ('ШАГ 7 · ПРАВА РОЛЕЙ', '08 / 401 · 403 · 201', 'code',
     [
         ('Без заголовка Authorization      → 401', 'err'),
         ('Authorization: Bearer <userJWT>  → 403', 'err'),
         ('Authorization: Bearer <adminJWT> → 201', 'ok'),
         ('GET /api/auth/me с любым JWT     → 200', 'ok'),
         ('Роль USER нельзя назначить себе при регистрации', 'plain'),
     ], 7.0),

    ('ШАГ 8 · CRUD', '09 / PRODUCTS', 'code',
     [
         ('GET    /api/products        200  список', 'ok'),
         ('GET    /api/products/:id    200  + category/attributes/stock', 'ok'),
         ('POST   /api/products        201  (admin)', 'ok'),
         ('PATCH  /api/products/:id    200  (admin)', 'ok'),
         ('DELETE /api/products/:id    200  → повторный GET = 404', 'ok'),
     ], 7.0),

    ('ШАГ 9 · СВЯЗАННЫЕ ДАННЫЕ', '10 / PRISMA INCLUDE', 'bullets',
     [
         'GET /api/products/:id возвращает вложенные category, attributes, stock',
         'GET /api/products использует select со счётчиком _count.attributes',
         'GET /api/categories/:id — категория и её товары через include',
         'Валидация: 400 · авторизация: 401/403 · отсутствие: 404 · конфликт: 409',
     ], 6.0),

    ('ШАГ 10 · ДОКУМЕНТАЦИЯ', '11 / README', 'bullets',
     [
         'ER-диаграмма встроена и в README.md, и в docs/report.md',
         'Каждый endpoint: доступ, заголовки, Request/Response JSON, ошибки',
         'curl-сценарий в разделе 5.6 README',
         'docs/demo.md — сценарий защиты; postman_collection.json — 19 запросов',
     ], 6.0),

    ('ШАГ 11 · ЗАЩИТА', '12 / ДОКЛАД 5–7 МИНУТ', 'bullets',
     [
         '1. Титул и цель → 2. ER-диаграмма и 5 сущностей',
         '3. Архитектура Route → Controller → Service → Prisma',
         '4. CRUD → 5. Связанная выборка → 6. Register / Login / JWT',
         '7. Сравни: без токена 401 · user 403 · admin 201',
         '8. Ошибки 400/404/409 → ссылка на GitHub → вопросы',
     ], 7.0),

    ('ГОТОВО К СДАЧЕ', '13 / ФИНАЛЬНЫЙ ЧЕК-ЛИСТ', 'end',
     [
         'Репозиторий опубликован и обновлён',
         'PostgreSQL запущен, миграции и seed применены',
         'Регистрация, JWT и роли user/admin проверены',
         'CRUD и связанные запросы работают',
         'README, .env.example, ER-диаграмма и записка на месте',
     ], 6.0),
]


def wrap(text, draw, fnt, max_width):
    words = text.split()
    lines, cur = [], ''
    for w in words:
        trial = (cur + ' ' + w).strip()
        if draw.textlength(trial, font=fnt) <= max_width or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def dot_matrix(d, alpha=255):
    for y in range(18, H - 18, 26):
        for x in range(18, W - 18, 26):
            d.ellipse((x, y, x + 2, y + 2), fill=(*GRID, alpha))


def base_frame():
    img = Image.new('RGBA', (W, H), (*BG, 255))
    d = ImageDraw.Draw(img)
    dot_matrix(d)
    d.line((0, 0, W, 0), fill=(*LINE, 255), width=2)
    return img, d


def header(d, eyebrow, index, total):
    d.text((70, 46), 'NOTHING / CATALOG API', font=F_TAG, fill=(*MUTED, 255))
    d.text((70, 72), eyebrow, font=F_TAG, fill=(*FG, 255))
    txt = f'{index:02d} / {total:02d}'
    tw = d.textlength(txt, font=F_TAG)
    d.text((W - 70 - tw, 72), txt, font=F_TAG, fill=(*MUTED, 255))


def progress(d, frac):
    d.rectangle((70, H - 46, W - 70, H - 44), fill=(*LINE, 255))
    d.rectangle((70, H - 46, 70 + int((W - 140) * frac), H - 44), fill=(*FG, 255))


def render_title(d, payload):
    d.text((70, 210), payload[0], font=F_BODY, fill=(*MUTED, 255))
    d.text((70, 260), payload[1], font=F_BODY, fill=(*FG, 255))
    d.line((70, 340, W - 70, 340), fill=(*LINE, 255), width=2)


def render_check(d, items):
    y = 205
    for label, detail, status in items:
        col = OK if status == 'ok' else ERR
        d.ellipse((72, y + 12, 88, y + 28), fill=(*col, 255))
        d.text((106, y), label, font=F_H2, fill=(*FG, 255))
        d.text((108, y + 44), detail, font=F_SMALL, fill=(*MUTED, 255))
        y += 92


def render_code(d, lines, reveal):
    x0, y0 = 70, 205
    d.rounded_rectangle((58, 178, W - 58, 600), radius=8, fill=(*PANEL, 255), outline=(*LINE, 255), width=2)
    for i, (text, kind) in enumerate(lines):
        y = y0 + i * 66
        if y > 570:
            break
        col = {'ok': OK, 'err': ERR, 'dim': DIM, 'plain': MUTED}.get(kind, FG)
        shown = text
        if kind == 'cmd' and reveal < i:
            shown = ''
        elif kind == 'cmd' and reveal == i:
            # typewriter reveal within current line
            frac = (reveal - int(reveal))
            shown = text[: max(1, int(len(text) * frac))]
        d.text((x0, y), shown, font=F_CODE, fill=(*col, 255))


def render_bullets(d, items):
    y = 215
    for i, text in enumerate(items):
        for j, ln in enumerate(wrap(text, d, F_BODY, W - 180)):
            if j == 0:
                d.text((72, y), str(i + 1), font=F_TAG, fill=(*MUTED, 255))
            d.text((110, y), ln, font=F_BODY, fill=(*FG, 255))
            y += 42
        y += 20


def render_end(d, items):
    y = 215
    for text in items:
        d.text((74, y), '—  ' + text, font=F_BODY, fill=(*FG, 255))
        y += 58
    d.line((70, y + 10, W - 70, y + 10), fill=(*LINE, 255), width=2)
    d.text((70, y + 34), 'REPOSITORY  github.com/Sven-itTT/nothing-catalog-api', font=F_TAG, fill=(*MUTED, 255))


def build():
    durations = [s[4] for s in SLIDES]
    total = sum(durations)
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [
        ffmpeg, '-y', '-loglevel', 'error',
        '-f', 'rawvideo', '-vcodec', 'rawvideo', '-s', f'{W}x{H}',
        '-pix_fmt', 'rgb24', '-r', str(FPS), '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
        '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(OUT),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    start_cum = 0.0
    frames_written = 0
    try:
        for idx, (title, eyebrow, kind, payload, dur) in enumerate(SLIDES):
            n = int(dur * FPS)
            for k in range(n):
                t = k / FPS
                img, d = base_frame()
                header(d, eyebrow, idx + 1, len(SLIDES))
                if kind == 'title':
                    d.text((70, 170), title, font=F_H1, fill=(*FG, 255))
                    render_title(d, payload)
                elif kind == 'check':
                    d.text((70, 130), title, font=F_H2, fill=(*FG, 255))
                    render_check(d, payload)
                elif kind == 'code':
                    d.text((70, 130), title, font=F_H2, fill=(*FG, 255))
                    reveal = min(t * 2.4, len(payload) + 0.6)
                    render_code(d, payload, reveal)
                elif kind == 'bullets':
                    d.text((70, 130), title, font=F_H2, fill=(*FG, 255))
                    render_bullets(d, payload)
                elif kind == 'end':
                    d.text((70, 130), title, font=F_H1, fill=(*FG, 255))
                    render_end(d, payload)
                progress(d, (start_cum + t) / total)
                # fade in first 0.35s, fade out last 0.35s
                fade = min(1.0, t / 0.35, (dur - t) / 0.35)
                if fade < 1.0:
                    overlay = Image.new('RGBA', (W, H), (*BG, int(255 * (1 - fade))))
                    img = Image.alpha_composite(img, overlay)
                proc.stdin.write(img.convert('RGB').tobytes())
                frames_written += 1
            start_cum += dur
            print(f'slide {idx + 1:02d}/{len(SLIDES)} — {title}', flush=True)
    finally:
        proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise SystemExit(f'ffmpeg failed: {rc}')
    print(f'Wrote {OUT} ({frames_written} frames, {total:.1f}s)')


if __name__ == '__main__':
    build()
