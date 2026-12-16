"""Иконки сайта из фирменного знака (первый контур public/images/logo.svg):
icon.svg (светлая/тёмная тема), favicon.ico 16/32/48, apple-icon.png 180.
Знак состоит только из прямоугольников — растеризуем сами, без библиотек."""
import struct
import sys
import zlib

OUT = sys.argv[1]

# Прямоугольники знака (x0, y0, x1, y1) в единицах logo.svg; знак 58 x 60.33
RECTS = [
    (0, 10.89, 6.62, 54.49),
    (13.18, 10.89, 19.82, 50.32),
    (26.02, 10.89, 32.66, 50.21),
    (38.63, 10.89, 45.2, 50.21),
    (51.48, 5.93, 58, 50.21),
    (0, 54.38, 32.63, 60.33),
    (38.57, 0, 58, 6),
]
MW, MH = 58.0, 60.33
INK = (17, 17, 17)


def svg():
    paths = ''.join(f'M{x0} {y0}H{x1}V{y1}H{x0}Z' for x0, y0, x1, y1 in RECTS)
    # Знак по центру квадрата 72x72 с полями; в тёмной теме браузера — белый
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-7 -5.835 72 72">'
        '<style>path{fill:#111}@media (prefers-color-scheme:dark){path{fill:#fff}}</style>'
        f'<path d="{paths}"/></svg>\n'
    )


def raster(size, pad, bg, radius):
    """RGBA size x size: белая плашка со скруглением (bg) и знак с полями pad."""
    ss = 6  # суперсэмплинг
    inner = size * (1 - 2 * pad)
    scale = inner / max(MW, MH)
    ox = (size - MW * scale) / 2
    oy = (size - MH * scale) / 2
    rows = []
    for py in range(size):
        row = bytearray()
        for px in range(size):
            ink = 0
            plate = 0
            for sy in range(ss):
                for sx in range(ss):
                    x = px + (sx + 0.5) / ss
                    y = py + (sy + 0.5) / ss
                    # скруглённая плашка
                    r = radius * size
                    cx = min(max(x, r), size - r)
                    cy = min(max(y, r), size - r)
                    inside_plate = (x - cx) ** 2 + (y - cy) ** 2 <= r * r
                    if inside_plate:
                        plate += 1
                    mx = (x - ox) / scale
                    my = (y - oy) / scale
                    if any(x0 <= mx <= x1 and y0 <= my <= y1 for x0, y0, x1, y1 in RECTS):
                        ink += 1
            n = ss * ss
            a_ink = ink / n
            a_plate = (plate / n) if bg else 0
            a = max(a_plate, a_ink)
            if a == 0:
                row += bytes((0, 0, 0, 0))
                continue
            # знак поверх белой плашки
            if bg:
                c = [round(255 * (1 - a_ink) + INK[i] * a_ink) for i in range(3)]
            else:
                c = list(INK)
            row += bytes((*c, round(255 * a)))
        rows.append(bytes(row))
    return rows


def png(rows):
    size = len(rows)
    raw = b''.join(b'\x00' + r for r in rows)

    def chunk(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xFFFFFFFF)

    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


def ico(images):
    head = struct.pack('<HHH', 0, 1, len(images))
    offset = 6 + 16 * len(images)
    dirs, data = b'', b''
    for size, blob in images:
        dirs += struct.pack('<BBBBHHII', size % 256, size % 256, 0, 0, 1, 32, len(blob), offset + len(data))
        data += blob
    return head + dirs + data


with open(f'{OUT}/icon.svg', 'w') as f:
    f.write(svg())
# Вкладка браузера: белая скруглённая плашка — знак виден и в тёмной теме
ico_imgs = [(s, png(raster(s, 0.16, True, 0.2))) for s in (16, 32, 48)]
with open(f'{OUT}/favicon.ico', 'wb') as f:
    f.write(ico(ico_imgs))
# Иконка на экран «Домой» iPhone: плашка без скругления (iOS скругляет сам)
with open(f'{OUT}/apple-icon.png', 'wb') as f:
    f.write(png(raster(180, 0.2, True, 0)))
with open(f'{OUT}/preview-64.png', 'wb') as f:
    f.write(png(raster(64, 0.16, True, 0.2)))
print('ok')
