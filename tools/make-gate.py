#!/usr/bin/env python3
"""იშთარის კარიბჭე (ბაბილონი) - თავის შემაჯამებელი გამოცდის ნიშანი ბილიკზე.
ცნობა: პერგამონის მუზეუმის რეკონსტრუქცია (წინა, პატარა კარიბჭე): ორი კოშკი, შუაში
ჩაღრმავებული ნაწილი თაღით, საფეხურებიანი ქონგურები, ლაჟვარდისფერი მოჭიქული აგური,
ოქროსფერი ზოლები თეთრი ვარდულებით, რიგებად - ხარები (აუროქსები) და მუშხუშუ (დრაკონი).
ჩვენი სქემატური ნახატია (ფოტო არ კოპირდება). ფერები ფიქსირებულია - ფიზიკური ნივთია,
ორივე რეჟიმში ერთი (როგორც ურის დაფა).
გაშვება: python3 tools/make-gate.py → assets/images/gate-{locked,ready,passed}.svg
"""
import os
import math

W, H = 320, 250
CX = 160
GOLD, GOLD_D, WHITE = "#e8b04a", "#a86f22", "#f4efe2"

# --- ცხოველები (64×42, მარჯვნივ იყურება) - ფოტოს მიხედვით ---
# აუროქსი: მძლავრი მკერდი, წინ და ზემოთ მოხრილი რქა, ჩამოკიდებული კუდი ფუნჩით, წინა ფეხი წინ წადგმული
BULL = ("M10 12.5 C16 10 30 9.6 40 9 C43 8 46 8.4 50 10 C53 11.5 56 14 58.4 17.6 L57.6 20.6 L52.6 20.2 "
        "C50.6 20.4 49 20.6 48 20.6 C47.4 23 46.2 25.4 44.6 27 L47 33 L48.6 38 L45.8 38 L44.2 33.4 L41.6 29.6 "
        "L40.6 38 L37.8 38 L37.8 28.6 C32 29 26 29 22.2 28.4 L21.4 38 L18.6 38 L18.4 30 L17 29.6 L14.2 32.4 "
        "L13.4 38 L10.6 38 L11.4 31.2 C10 28 9.2 24 9.2 18 C9.2 15.6 9.4 14 10 12.5 Z")
BULL_EXTRA = ('<path d="M50 10.4 C49.4 5.4 53 3 58 4.8" fill="none" stroke="url(#ani)" stroke-width="2.4" stroke-linecap="round"/>'
              '<path d="M50 10.4 C49.4 5.4 53 3 58 4.8" fill="none" stroke="#5e3d14" stroke-width=".7" stroke-linecap="round" opacity=".6"/>'
              '<path d="M49 11.6 L44.6 9.2 L47.6 13.4 Z" fill="#c08637" stroke="#5e3d14" stroke-width=".6"/>'
              '<path d="M9.8 13.6 C6.6 16 6 24 6.8 31" fill="none" stroke="#5e3d14" stroke-width="2.2" stroke-linecap="round"/>'
              '<path d="M9.8 13.6 C6.6 16 6 24 6.8 31" fill="none" stroke="url(#ani)" stroke-width="1.2" stroke-linecap="round"/>'
              '<ellipse cx="6.9" cy="32.8" rx="1.7" ry="2.6" fill="url(#ani)" stroke="#5e3d14" stroke-width=".6"/>'
              '<circle cx="54" cy="13.6" r=".9" fill="#3a240c"/>'
              '<path d="M24 15 C30 17 36 16 41 13" fill="none" stroke="#5e3d14" stroke-width=".6" opacity=".5"/>')
# მუშხუშუ: გველის თავი რქით და ორად გაყოფილი ენით, გრძელი კისერი, წინ - ლომის თათები,
# უკან - ფრინველის კლანჭები, ზემოთ აწეული მორიელის კუდი
DRAGON = ("M17 20 L43 19.5 C44.5 14 46 9 48.5 5 C49.5 3 52 2.5 55 3.5 L61 6.5 L60 8.5 L54 9.5 "
          "C51.5 12 50 17 48 22.5 L47.5 28 L47 37.5 L50 39.5 L50 40.5 L44.6 40.5 L44.2 30 L42.6 30 L42 37.5 "
          "L44.8 39.5 L44.8 40.5 L39.4 40.5 L39.6 28.5 L26 28.5 L25.5 33 L23 37.5 L25.6 40.5 L24 40.5 L21.6 38.6 "
          "L20.4 40.5 L18.8 40.5 L20.6 37 L21.8 30 L19.6 29.5 L18.6 34 L16.4 37.6 L18.6 40.5 L17 40.5 L14.8 38.4 "
          "L13.6 40.5 L12 40.5 L14 36.6 L15.6 27 C13.8 25 12 21 11.6 15 C11.4 9 12.5 4.5 15.5 3.2 "
          "C17.5 2.6 19.4 4 18.2 6.2 L16.6 5.4 C15 6 14.6 9.5 14.8 14 C15 18 16 20 17 20 Z")
DRAGON_EXTRA = ('<path d="M50.6 3.6 L49.6 -1.6" stroke="#5e3d14" stroke-width="2.4" stroke-linecap="round"/>'
                '<path d="M50.6 3.6 L49.6 -1.6" stroke="url(#ani)" stroke-width="1.3" stroke-linecap="round"/>'
                '<path d="M60.6 7.6 L63.8 6.4 M60.6 7.6 L63.8 9" stroke="#5e3d14" stroke-width=".8" stroke-linecap="round"/>'
                '<circle cx="54.6" cy="5.6" r=".85" fill="#3a240c"/>'
                '<path d="M28 21.5 h3 M33 21.5 h3 M38 21.5 h3" stroke="#5e3d14" stroke-width=".6" opacity=".55"/>')


def animal(kind, x, y, s, flip):
    d, extra = (BULL, BULL_EXTRA) if kind == "bull" else (DRAGON, DRAGON_EXTRA)
    tr = f"translate({x + (64 * s if flip else 0):.1f} {y:.1f}) scale({-s if flip else s} {s})"
    return (f'<g transform="{tr}"><path d="{d}" fill="url(#ani)" stroke="#5e3d14" stroke-width="1" '
            f'stroke-linejoin="round"/>{extra}</g>')


def rosette_band(x, y, w, h=12):
    """ოქრო – ლაჟვარდი თეთრი ვარდულებით – ოქრო"""
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{GOLD}"/>',
           f'<rect x="{x}" y="{y + 2.5}" width="{w}" height="{h - 5}" fill="#1f3f95"/>']
    n = max(1, int(w // 9))
    step = w / n
    for i in range(n):
        cx = x + step * (i + .5)
        out.append(f'<circle cx="{cx:.1f}" cy="{y + h / 2}" r="2.6" fill="{WHITE}"/>'
                   f'<circle cx="{cx:.1f}" cy="{y + h / 2}" r="1" fill="{GOLD}"/>')
    return "".join(out)


def vband(x, y, h):
    return (f'<rect x="{x}" y="{y}" width="7" height="{h}" fill="{GOLD}"/>'
            f'<rect x="{x + 2}" y="{y}" width="3" height="{h}" fill="{WHITE}"/>')


def merlons(x, y, w, color="#8fb0f0", shade="#4f72c8"):
    """საფეხურებიანი (მესოპოტამიური) ქონგურები"""
    out = []
    n = int(w // 16)
    step = w / n
    for i in range(n):
        mx = x + step * i + (step - 12) / 2
        p = (f"M{mx} {y + 12} v-4 h2 v-4 h2 v-4 h4 v4 h2 v4 h2 v4 z")
        out.append(f'<path d="{p}" fill="{shade}" transform="translate(0 1.5)"/><path d="{p}" fill="{color}"/>')
    return "".join(out)


def arch_path(cx, half, spring, bottom):
    return (f"M{cx - half} {bottom} V{spring} A{half} {half} 0 0 1 {cx + half} {spring} V{bottom} Z")


def gate(state, uid):
    """state: locked | ready | passed"""
    spring, bottom = 150, 236
    defs = f'''
    <defs>
      <pattern id="br{uid}" width="48" height="12" patternUnits="userSpaceOnUse">
        <rect width="48" height="12" fill="#13245a"/>
        <rect x="0.6" y="0.6" width="15" height="4.8" fill="#26449a"/><rect x="16.6" y="0.6" width="15" height="4.8" fill="#2f50a8"/>
        <rect x="32.6" y="0.6" width="14.8" height="4.8" fill="#22408f"/>
        <rect x="-7.4" y="6.6" width="15" height="4.8" fill="#2b4ba2"/><rect x="8.6" y="6.6" width="15" height="4.8" fill="#213d8a"/>
        <rect x="24.6" y="6.6" width="15" height="4.8" fill="#3457b2"/><rect x="40.6" y="6.6" width="15" height="4.8" fill="#27479c"/>
      </pattern>
      <linearGradient id="ani" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3cf7e"/><stop offset="1" stop-color="#c08637"/></linearGradient>
      <radialGradient id="glow{uid}" cx=".5" cy=".75" r=".8"><stop offset="0" stop-color="#fff4c9"/><stop offset=".55" stop-color="#f2c45a"/><stop offset="1" stop-color="#b8741e"/></radialGradient>
      <linearGradient id="dark{uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0a08"/><stop offset="1" stop-color="#3a2a1a"/></linearGradient>
      <linearGradient id="door{uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3519"/><stop offset=".5" stop-color="#7b4a24"/><stop offset="1" stop-color="#5a3519"/></linearGradient>
    </defs>'''
    g = [defs]
    # ჩრდილი მიწაზე
    g.append(f'<ellipse cx="{CX}" cy="{H - 4}" rx="150" ry="6" fill="#000" opacity=".35"/>')
    # შუა (ჩაღრმავებული) ნაწილი
    g.append(merlons(96, 38, 128))
    g.append(f'<rect x="96" y="50" width="128" height="{bottom - 50}" fill="url(#br{uid})"/>')
    g.append(f'<rect x="96" y="50" width="128" height="{bottom - 50}" fill="#000" opacity=".2"/>')
    g.append(rosette_band(96, 56, 128, 10))
    g.append(rosette_band(96, spring - 6, 128, 10))
    # შუა ნაწილის ვიწრო პანელები თაღის გვერდით - პატარა ცხოველები
    for r, (kind, y) in enumerate([("bull", 72), ("dragon", 104), ("bull", 166), ("dragon", 198)]):
        g.append(animal(kind, 98, y, .3, True))
        g.append(animal(kind, 203, y, .3, False))
    # კოშკები
    for x0 in (0, 224):
        g.append(merlons(x0, 16, 96))
        g.append(f'<rect x="{x0}" y="28" width="96" height="{bottom - 28}" fill="url(#br{uid})"/>')
        g.append(rosette_band(x0, 34, 96))
        g.append(vband(x0, 46, bottom - 46))
        g.append(vband(x0 + 89, 46, bottom - 46))
    # ცხოველები: ზემოდან - ხარი, დრაკონი, ხარი, დრაკონი; კოშკიდან გარეთ იყურებიან
    rows = ["bull", "dragon", "bull", "dragon"]
    for r, kind in enumerate(rows):
        y = 54 + r * 45 + (3 if kind == "bull" else 0)
        for col in range(2):
            g.append(animal(kind, 9 + col * 40, y, .6, True))
            g.append(animal(kind, 233 + col * 40, y, .6, False))
    # თაღი: ოქრო → ვარდულები → ოქრო → გასასვლელი
    g.append(f'<path d="{arch_path(CX, 42, spring, bottom)}" fill="{GOLD}"/>')
    g.append(f'<path d="{arch_path(CX, 38.5, spring, bottom)}" fill="#1f3f95"/>')
    for a in range(0, 181, 15):
        t = math.radians(180 - a)
        px, py = CX + 36 * math.cos(t), spring - 36 * math.sin(t)
        g.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="2.5" fill="{WHITE}"/><circle cx="{px:.1f}" cy="{py:.1f}" r=".9" fill="{GOLD}"/>')
    for yy in range(spring + 10, bottom - 2, 11):
        for xx in (CX - 36, CX + 36):
            g.append(f'<circle cx="{xx}" cy="{yy}" r="2.5" fill="{WHITE}"/><circle cx="{xx}" cy="{yy}" r=".9" fill="{GOLD}"/>')
    g.append(f'<path d="{arch_path(CX, 34, spring, bottom)}" fill="{GOLD}"/>')
    opening = arch_path(CX, 30, spring, bottom)
    if state == "locked":
        g.append(f'<path d="{opening}" fill="url(#door{uid})"/>')
        g.append(f'<line x1="{CX}" y1="{spring - 30}" x2="{CX}" y2="{bottom}" stroke="#3a210e" stroke-width="2"/>')
        for yy in (spring - 8, spring + 22, spring + 52, bottom - 10):
            g.append(f'<rect x="{CX - 30}" y="{yy}" width="60" height="4" fill="#c58b3e"/>')
            for xx in range(CX - 26, CX + 30, 8):
                g.append(f'<circle cx="{xx}" cy="{yy + 2}" r="1.2" fill="#f0c777"/>')
        g.append(f'<circle cx="{CX - 5}" cy="{spring + 38}" r="3" fill="none" stroke="#f0c777" stroke-width="1.5"/>'
                 f'<circle cx="{CX + 5}" cy="{spring + 38}" r="3" fill="none" stroke="#f0c777" stroke-width="1.5"/>')
    elif state == "ready":
        g.append(f'<path d="{opening}" fill="url(#dark{uid})"/>')
        # შიდა, შორეული კარიბჭე
        g.append(f'<path d="{arch_path(CX, 14, spring + 40, bottom)}" fill="#2b4fae" opacity=".6"/>')
        g.append(f'<path d="{arch_path(CX, 10, spring + 42, bottom)}" fill="#f2c45a" opacity=".55"/>')
    else:  # passed
        g.append(f'<path d="{opening}" fill="url(#glow{uid})"/>')
        for i in range(-3, 4):
            g.append(f'<path d="M{CX} {bottom} L{CX + i * 9 - 4} {spring - 20} L{CX + i * 9 + 4} {spring - 20} Z" fill="#fff8dc" opacity=".25"/>')
    # კიდის ჩრდილი შუა ნაწილზე (სიღრმე)
    g.append(f'<rect x="96" y="50" width="5" height="{bottom - 50}" fill="#000" opacity=".3"/>'
             f'<rect x="219" y="50" width="5" height="{bottom - 50}" fill="#000" opacity=".3"/>')
    # ძირი
    g.append(rosette_band(0, bottom, W, 12))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -2 {W} {H + 2}" width="{W}" height="{H + 2}">'
            + "".join(g) + "</svg>\n")


if __name__ == "__main__":
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "images")
    for state in ("locked", "ready", "passed"):
        path = os.path.join(out, "gate-" + state + ".svg")
        with open(path, "w") as f:
            f.write(gate(state, ""))
        print(os.path.relpath(path), os.path.getsize(path) // 1024, "KB")
