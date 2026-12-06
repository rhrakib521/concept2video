"""Styled, word-timed captions as ASS subtitles (burned in by ffmpeg's `ass` filter with complex shaping).

Bangla REQUIRES complex shaping: ffmpeg's `subtitles` filter renders কার/যুক্তাক্ষর wrongly (সেই → সইে, ক্ষ → ক্‌ষ).
Always burn with burn_filter(), which uses `ass=…:fontsdir=engine/fonts:shaping=complex`.

words: [{"w": "text", "s": start, "e": end}] on the OUTPUT timeline.
"""
import os, re

FONTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")
LAYOUT = {   # PlayRes, font size, bottom margin, max words per caption, max chars per caption
    "16x9": {"res": (1920, 1080), "size": {"bn": 74, "en": 70}, "margin": 96, "words": {"bn": 3, "en": 4}, "chars": 26},
    "9x16": {"res": (1080, 1920), "size": {"bn": 96, "en": 92}, "margin": 560, "words": {"bn": 2, "en": 3}, "chars": 16},
    "1x1": {"res": (1080, 1080), "size": {"bn": 70, "en": 66}, "margin": 120, "words": {"bn": 3, "en": 3}, "chars": 20},
}
FONT = {"bn": "Hind Siliguri", "en": "Inter"}


def _bgr(hexcol):   # "#RRGGBB" → ASS &H00BBGGRR&
    h = hexcol.lstrip("#"); return f"&H00{h[4:6]}{h[2:4]}{h[0:2]}&".upper()


def _t(s): s = max(0.0, s); h = int(s // 3600); m = int(s % 3600 // 60); return f"{h}:{m:02}:{s % 60:05.2f}"


def _esc(w): return w.replace("\\", "").replace("{", "(").replace("}", ")")


def groups(words, lang="en", aspect="16x9"):
    """Split words into caption groups: ≤ N words / chars, breaking at sentence punctuation and pauses > 0.5 s."""
    L = LAYOUT[aspect]; nmax = L["words"]["bn" if lang == "bn" else "en"]; cmax = L["chars"]
    out, cur = [], []
    for i, w in enumerate(words):
        if cur and (len(cur) >= nmax or sum(len(x["w"]) + 1 for x in cur) + len(w["w"]) > cmax or w["s"] - cur[-1]["e"] > 0.5):
            out.append(cur); cur = []
        cur.append(w)
        if re.search(r"[.!?।,;:]$", w["w"]): out.append(cur); cur = []
    if cur: out.append(cur)
    return out


def make_ass(words, path, lang="en", aspect="16x9", accent="#FFD23F", keywords=(), keyword_color="#4ADE80", lower_third=None, uppercase=False):
    """Karaoke-style captions: the spoken word lights up in `accent` and pops slightly; `keywords` stay in keyword_color."""
    L = LAYOUT[aspect]; W, H = L["res"]; size = L["size"]["bn" if lang == "bn" else "en"]; font = FONT["bn" if lang == "bn" else "en"]
    kw = {re.sub(r"[^\wঀ-৿]", "", k).lower() for k in keywords}
    # lower third: bottom-left on landscape; top-left on vertical (the bottom of Reels/TikTok is covered by their UI and the captions)
    if aspect == "9x16": lt_al, lt_m1, lt_m2 = 7, int(H * 0.10), int(H * 0.10) + int(size * 0.62) + 40
    else: lt_al, lt_m1, lt_m2 = 1, int(H * 0.16), int(H * 0.16) - int(size * 0.62) - 26
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: cap,{font},{size},&H00FFFFFF,&H00FFFFFF,&H00141414,&H64000000,1,0,0,0,100,100,0,0,1,{max(4, size // 14)},2,2,60,60,{L['margin']},1
Style: lt1,{FONT['en'] if lang != 'bn' else font},{int(size * 0.62)},&H00FFFFFF,&H00FFFFFF,&H00141414,&H00000000,1,0,0,0,100,100,0,0,3,14,0,{lt_al},{int(W * 0.05)},0,{lt_m1},1
Style: lt2,{FONT['en'] if lang != 'bn' else font},{int(size * 0.44)},&H00141414,&H00141414,&H00FFFFFF,&H00000000,0,0,0,0,100,100,0,0,3,10,0,{lt_al},{int(W * 0.05)},0,{lt_m2},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    G = groups(words, lang, aspect)
    for gi, g in enumerate(G):
        g_end = g[-1]["e"] + 0.15
        if gi + 1 < len(G): g_end = min(g_end, G[gi + 1][0]["s"])   # never two captions on screen at once
        for k, w in enumerate(g):
            t0 = w["s"] if k else g[0]["s"]; t1 = g[k + 1]["s"] if k + 1 < len(g) else g_end
            parts = []
            for j, x in enumerate(g):
                txt = _esc(x["w"].upper() if uppercase and lang != "bn" else x["w"])
                is_kw = re.sub(r"[^\wঀ-৿]", "", x["w"]).lower() in kw
                if j == k: parts.append(f"{{\\c{_bgr(accent)}\\fscx108\\fscy108}}{txt}{{\\c&H00FFFFFF&\\fscx100\\fscy100}}")
                elif is_kw: parts.append(f"{{\\c{_bgr(keyword_color)}}}{txt}{{\\c&H00FFFFFF&}}")
                else: parts.append(txt)
            pop = "{\\fad(60,0)}" if k == 0 else ""
            ev.append(f"Dialogue: 0,{_t(t0)},{_t(t1)},cap,,0,0,0,,{pop}{' '.join(parts)}")
    if lower_third:   # {"name": "...", "title": "...", "at": 0.6, "dur": 4}
        a = lower_third.get("at", 0.6); b = a + lower_third.get("dur", 4.0)
        ev.append(f"Dialogue: 1,{_t(a)},{_t(b)},lt1,,0,0,0,,{{\\fad(250,250)}}{_esc(lower_third['name'])}")
        if lower_third.get("title"): ev.append(f"Dialogue: 1,{_t(a + 0.15)},{_t(b)},lt2,,0,0,0,,{{\\fad(250,250)}}{_esc(lower_third['title'])}")
    open(path, "w", encoding="utf-8").write(head + "\n".join(ev) + "\n")
    return path


def srt_words(srt_path):
    """Read an SRT into pseudo-words (one per cue, evenly timed) so old SRT captions can use the ASS renderer."""
    txt = open(srt_path, encoding="utf-8").read(); out = []
    for blk in re.split(r"\n\s*\n", txt.strip()):
        ls = blk.strip().splitlines()
        if len(ls) < 3: continue
        m = re.match(r"(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)", ls[1])
        if not m: continue
        g = list(map(int, m.groups())); s = g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000; e = g[4] * 3600 + g[5] * 60 + g[6] + g[7] / 1000
        ws = " ".join(ls[2:]).split(); d = (e - s) / max(1, len(ws))
        out += [{"w": w, "s": s + i * d, "e": s + (i + 1) * d} for i, w in enumerate(ws)]
    return out


def burn_filter(ass_path):
    p = ass_path.replace("\\", "/").replace(":", "\\:").replace("'", "\\'")
    return f"ass='{p}':fontsdir='{FONTS}':shaping=complex"
