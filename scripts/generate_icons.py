import math
import os
from PIL import Image, ImageDraw

OUT_DIR = '/home/antigravity/NamazSilent/src/assets/icons'
os.makedirs(OUT_DIR, exist_ok=True)

N = 24.0
SCALE = 32  # 24 * 32 = 768x768 supersampled
OUT_SIZE = 96
WHITE = (255, 255, 255, 255)
CLEAR = (0, 0, 0, 0)
SW = 2.0  # uniform Lucide-style stroke width in 24px space

def p(x, y):
    return (x * SCALE, y * SCALE)

def w(sw=SW):
    return max(1, int(round(sw * SCALE)))

def stroke_polyline(draw, pts, closed=False, sw=SW, color=WHITE):
    if closed:
        pts = list(pts) + [pts[0]]
    r = sw * SCALE / 2.0
    for i in range(len(pts) - 1):
        a = p(*pts[i])
        b = p(*pts[i + 1])
        draw.line([a, b], fill=color, width=w(sw))
    for x, y in pts:
        cx, cy = p(x, y)
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=color)

def stroke_line(draw, x1, y1, x2, y2, sw=SW, color=WHITE):
    stroke_polyline(draw, [(x1, y1), (x2, y2)], closed=False, sw=sw, color=color)

def stroke_circle(draw, cx, cy, r, sw=SW, color=WHITE):
    hw = sw / 2.0
    x0, y0 = p(cx - r - hw, cy - r - hw)
    x1, y1 = p(cx + r + hw, cy + r + hw)
    draw.ellipse((x0, y0, x1, y1), outline=color, width=w(sw))

def fill_circle(draw, cx, cy, r, color=WHITE):
    x0, y0 = p(cx - r, cy - r)
    x1, y1 = p(cx + r, cy + r)
    draw.ellipse((x0, y0, x1, y1), fill=color)

def stroke_arc(draw, cx, cy, r, start_deg, end_deg, sw=SW, color=WHITE, steps=48):
    pts = []
    for i in range(steps + 1):
        t = start_deg + (end_deg - start_deg) * (i / steps)
        rad = math.radians(t)
        pts.append((cx + r * math.cos(rad), cy + r * math.sin(rad)))
    stroke_polyline(draw, pts, closed=False, sw=sw, color=color)

def stroke_rrect(draw, x1, y1, x2, y2, rad=2.5, sw=SW, color=WHITE):
    hw = sw / 2.0
    draw.rounded_rectangle(
        (p(x1 - hw, y1 - hw), p(x2 + hw, y2 + hw)),
        radius=rad * SCALE,
        outline=color,
        width=w(sw),
    )

def fill_rrect(draw, x1, y1, x2, y2, rad=2.5, color=WHITE):
    draw.rounded_rectangle((p(x1, y1), p(x2, y2)), radius=rad * SCALE, fill=color)

def make():
    img = Image.new('RGBA', (int(N * SCALE), int(N * SCALE)), CLEAR)
    return img, ImageDraw.Draw(img)

def save(img, name):
    small = img.resize((OUT_SIZE, OUT_SIZE), Image.Resampling.LANCZOS)
    small.save(os.path.join(OUT_DIR, f'{name}.png'), optimize=True)

# 1. Home
def draw_home(filled=False):
    img, d = make()
    if filled:
        poly = [p(3, 10.5), p(12, 3), p(21, 10.5), p(20, 11.5), p(19, 11.5), p(19, 20), p(18, 21), p(14.5, 21), p(14.5, 14), p(9.5, 14), p(9.5, 21), p(6, 21), p(5, 20), p(5, 11.5), p(4, 11.5)]
        d.polygon(poly, fill=WHITE)
        stroke_line(d, 3, 10.5, 12, 3, sw=1.8)
        stroke_line(d, 12, 3, 21, 10.5, sw=1.8)
    else:
        stroke_polyline(d, [(3, 10.5), (12, 3), (21, 10.5)], sw=2.0)
        stroke_polyline(d, [(5, 9.5), (5, 20), (19, 20), (19, 9.5)], sw=2.0)
        stroke_polyline(d, [(9.5, 20), (9.5, 13.5), (14.5, 13.5), (14.5, 20)], sw=1.9)
    save(img, 'home_filled' if filled else 'home')

# 2. Compass (Qibla)
def draw_compass(filled=False):
    img, d = make()
    if filled:
        fill_circle(d, 12, 12, 9.5)
        d.polygon([p(16.2, 7.8), p(13.8, 13.8), p(7.8, 16.2), p(10.2, 10.2)], fill=CLEAR)
        fill_circle(d, 12, 12, 1.3, color=WHITE)
    else:
        stroke_circle(d, 12, 12, 9.0, sw=2.0)
        stroke_polyline(d, [(16.0, 8.0), (13.6, 13.6), (8.0, 16.0), (10.4, 10.4)], closed=True, sw=1.9)
        fill_circle(d, 12, 12, 1.1)
    save(img, 'compass_filled' if filled else 'compass')

# 3. Calendar (Hijri)
def draw_calendar(filled=False):
    img, d = make()
    if filled:
        fill_rrect(d, 3, 5.5, 21, 20.5, rad=2.6)
        stroke_line(d, 8, 2.8, 8, 6.2, sw=2.0)
        stroke_line(d, 16, 2.8, 16, 6.2, sw=2.0)
        d.rectangle((p(3, 9.5), p(21, 10.8)), fill=CLEAR)
        # small crescent cutout on filled calendar body
        d.ellipse((p(9.2, 12.6), p(14.8, 18.2)), fill=CLEAR)
        d.ellipse((p(11.0, 12.0), p(16.2, 17.2)), fill=WHITE)
    else:
        stroke_rrect(d, 3.5, 6.0, 20.5, 20.0, rad=2.2, sw=2.0)
        stroke_line(d, 8, 3.0, 8, 6.5, sw=2.0)
        stroke_line(d, 16, 3.0, 16, 6.5, sw=2.0)
        stroke_line(d, 3.5, 10.3, 20.5, 10.3, sw=1.9)
        # small day dots
        for cx in (8.2, 12.0, 15.8):
            fill_circle(d, cx, 14.3, 0.95)
        for cx in (8.2, 12.0):
            fill_circle(d, cx, 17.3, 0.95)
    save(img, 'calendar_filled' if filled else 'calendar')

# 4. Book Open (Reflect / Quran & Hadith)
def draw_book(filled=False):
    img, d = make()
    if filled:
        d.polygon([p(2.5, 5.5), p(9.5, 5.5), p(12, 7.8), p(12, 20.2), p(9.2, 18.4), p(2.5, 18.4)], fill=WHITE)
        d.polygon([p(21.5, 5.5), p(14.5, 5.5), p(12, 7.8), p(12, 20.2), p(14.8, 18.4), p(21.5, 18.4)], fill=WHITE)
        stroke_line(d, 12, 7.5, 12, 20.5, sw=1.4, color=CLEAR)
    else:
        stroke_polyline(d, [(2.8, 5.5), (9.2, 5.5), (12, 7.8), (12, 19.6), (9.2, 18.0), (2.8, 18.0)], closed=True, sw=1.95)
        stroke_polyline(d, [(21.2, 5.5), (14.8, 5.5), (12, 7.8), (12, 19.6), (14.8, 18.0), (21.2, 18.0)], closed=True, sw=1.95)
    save(img, 'book_filled' if filled else 'book')

# 5. Settings Gear
def draw_settings(filled=False):
    img, d = make()
    cx, cy = 12, 12
    teeth = 8
    outer_r = 9.8
    inner_r = 7.2
    pts = []
    for i in range(teeth):
        base = i * (360.0 / teeth)
        for off, rr in [(-14, inner_r), (-8, outer_r), (8, outer_r), (14, inner_r)]:
            rad = math.radians(base + off)
            pts.append((cx + rr * math.cos(rad), cy + rr * math.sin(rad)))
    if filled:
        d.polygon([p(x, y) for x, y in pts], fill=WHITE)
        fill_circle(d, cx, cy, 3.3, color=CLEAR)
    else:
        stroke_polyline(d, pts, closed=True, sw=1.7)
        stroke_circle(d, cx, cy, 2.8, sw=1.9)
    save(img, 'settings_filled' if filled else 'settings')

# 6. Bookmark
def draw_bookmark(filled=False):
    img, d = make()
    pts = [(6.5, 4.0), (17.5, 4.0), (17.5, 20.5), (12.0, 16.5), (6.5, 20.5)]
    if filled:
        d.polygon([p(x, y) for x, y in pts], fill=WHITE)
    else:
        stroke_polyline(d, pts, closed=True, sw=2.0)
    save(img, 'bookmark_filled' if filled else 'bookmark')

# 7. Share
def draw_share():
    img, d = make()
    stroke_line(d, 8.6, 10.7, 15.4, 6.8, sw=1.9)
    stroke_line(d, 8.6, 13.3, 15.4, 17.2, sw=1.9)
    stroke_circle(d, 17.5, 5.6, 2.2, sw=1.9)
    stroke_circle(d, 6.5, 12.0, 2.2, sw=1.9)
    stroke_circle(d, 17.5, 18.4, 2.2, sw=1.9)
    save(img, 'share')

# 8. Refresh / Another
def draw_refresh():
    img, d = make()
    stroke_arc(d, 12, 12, 7.6, 40, 320, sw=2.0)
    stroke_polyline(d, [(17.4, 3.6), (17.8, 7.8), (13.6, 8.2)], sw=2.0)
    save(img, 'refresh')

# 9. Chevrons
def draw_chevron(right=True):
    img, d = make()
    if right:
        stroke_polyline(d, [(9.2, 5.8), (15.4, 12.0), (9.2, 18.2)], sw=2.2)
    else:
        stroke_polyline(d, [(14.8, 5.8), (8.6, 12.0), (14.8, 18.2)], sw=2.2)
    save(img, 'chevron_right' if right else 'chevron_left')

# 10. Bell
def draw_bell(off=False):
    img, d = make()
    stroke_arc(d, 12, 10.0, 5.8, 180, 360, sw=2.0)
    stroke_line(d, 6.2, 10.0, 5.2, 15.6, sw=2.0)
    stroke_line(d, 17.8, 10.0, 18.8, 15.6, sw=2.0)
    stroke_line(d, 3.8, 15.6, 20.2, 15.6, sw=2.0)
    stroke_arc(d, 12, 17.8, 2.2, 10, 170, sw=2.0)
    if off:
        stroke_line(d, 3.5, 3.5, 20.5, 20.5, sw=2.2)
    save(img, 'bell_off' if off else 'bell')

# 11. Vibrate
def draw_vibrate():
    img, d = make()
    stroke_rrect(d, 8.5, 4.5, 15.5, 19.5, rad=1.8, sw=1.9)
    stroke_line(d, 5.2, 8.5, 4.2, 10.5, sw=1.9)
    stroke_line(d, 4.2, 10.5, 5.2, 13.5, sw=1.9)
    stroke_line(d, 5.2, 13.5, 4.2, 15.5, sw=1.9)
    stroke_line(d, 18.8, 8.5, 19.8, 10.5, sw=1.9)
    stroke_line(d, 19.8, 10.5, 18.8, 13.5, sw=1.9)
    stroke_line(d, 18.8, 13.5, 19.8, 15.5, sw=1.9)
    save(img, 'vibrate')

# 12. Moon (DND / Ramadan)
def draw_moon():
    img, d = make()
    fill_circle(d, 11.6, 12.4, 8.2, color=WHITE)
    fill_circle(d, 15.6, 8.6, 7.2, color=CLEAR)
    save(img, 'moon')

# 13. Volume
def draw_volume():
    img, d = make()
    stroke_polyline(d, [(4, 9.5), (7.8, 9.5), (12.2, 5.5), (12.2, 18.5), (7.8, 14.5), (4, 14.5)], closed=True, sw=1.9)
    stroke_arc(d, 13.0, 12.0, 3.6, -45, 45, sw=1.9)
    stroke_arc(d, 13.0, 12.0, 6.8, -45, 45, sw=1.9)
    save(img, 'volume')

# 14. Map Pin
def draw_map_pin():
    img, d = make()
    stroke_arc(d, 12, 9.6, 6.0, 155, 385, sw=2.0)
    stroke_line(d, 6.5, 12.0, 12.0, 20.5, sw=2.0)
    stroke_line(d, 17.5, 12.0, 12.0, 20.5, sw=2.0)
    stroke_circle(d, 12, 9.6, 2.2, sw=1.9)
    save(img, 'map_pin')

# 15. Shield
def draw_shield():
    img, d = make()
    stroke_polyline(d, [(12, 3.2), (19.2, 6.2), (18.6, 13.2), (15.8, 17.6), (12, 20.6), (8.2, 17.6), (5.4, 13.2), (4.8, 6.2)], closed=True, sw=1.95)
    stroke_polyline(d, [(8.8, 12.0), (11.1, 14.3), (15.4, 9.7)], sw=1.95)
    save(img, 'shield')

# 16. Clock
def draw_clock():
    img, d = make()
    stroke_circle(d, 12, 12, 8.8, sw=2.0)
    stroke_polyline(d, [(12, 7.2), (12, 12.2), (15.4, 14.2)], sw=2.0)
    save(img, 'clock')

# 17. Check
def draw_check():
    img, d = make()
    stroke_polyline(d, [(5.0, 12.6), (9.8, 17.4), (19.2, 7.2)], sw=2.4)
    save(img, 'check')

# 18. Alert Circle
def draw_alert():
    img, d = make()
    stroke_circle(d, 12, 12, 8.8, sw=2.0)
    stroke_line(d, 12, 7.6, 12, 12.8, sw=2.1)
    fill_circle(d, 12, 16.2, 1.1)
    save(img, 'alert')

# 19. Info Circle
def draw_info():
    img, d = make()
    stroke_circle(d, 12, 12, 8.8, sw=2.0)
    fill_circle(d, 12, 8.0, 1.1)
    stroke_line(d, 12, 11.4, 12, 16.4, sw=2.1)
    save(img, 'info')

# 20. Rotate CCW (Reset / Undo)
def draw_undo():
    img, d = make()
    stroke_arc(d, 12, 12, 7.4, -140, 140, sw=2.0)
    stroke_polyline(d, [(5.0, 4.6), (5.0, 9.0), (9.4, 9.0)], sw=2.0)
    save(img, 'undo')

draw_home(False)
draw_home(True)
draw_compass(False)
draw_compass(True)
draw_calendar(False)
draw_calendar(True)
draw_book(False)
draw_book(True)
draw_settings(False)
draw_settings(True)
draw_bookmark(False)
draw_bookmark(True)
draw_share()
draw_refresh()
draw_chevron(True)
draw_chevron(False)
draw_bell(False)
draw_bell(True)
draw_vibrate()
draw_moon()
draw_volume()
draw_map_pin()
draw_shield()
draw_clock()
draw_check()
draw_alert()
draw_info()
draw_undo()

# Build contact sheet for visual verification
names = sorted(f[:-4] for f in os.listdir(OUT_DIR) if f.endswith('.png'))
cols = 7
rows = math.ceil(len(names) / cols)
sheet = Image.new('RGBA', (cols * 110, rows * 110), (13, 46, 37, 255))
for idx, name in enumerate(names):
    ic = Image.open(os.path.join(OUT_DIR, f'{name}.png'))
    r, c = divmod(idx, cols)
    sheet.alpha_composite(ic, (c * 110 + 7, r * 110 + 7))
sheet.save('/home/antigravity/NamazSilent/scripts/icons_preview.png')
print(f'Generated {len(names)} icons in {OUT_DIR}')
