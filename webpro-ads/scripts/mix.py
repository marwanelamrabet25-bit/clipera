#!/usr/bin/env python3
"""Mixage audio d'une vidéo : voix + bruitages + musique.

Usage : python3 scripts/mix.py v1 [v2 …]
Sorties (build/audio/) : vN_mix.wav, vN_nomusic.wav, vN_voix.wav, vN_bruitages.wav, vN_musique.wav
- voix : passe-haut 80 Hz + compression, toujours dominante
- bruitages : calés sur le début réel du son, ~18 LU sous la voix (+ gain du repère)
- musique : ~5 LU sous la voix hors parole, baissée de 7 dB pendant la parole (≈ 12 LU sous la voix), fondu final
- master : −14 LUFS intégré, crête vraie ≤ −1 dBTP
"""
import json, subprocess, sys, os
import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy.signal import resample_poly

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'build', 'audio')
METER = pyln.Meter(SR)

VOICE_TO_SFX = -18.0   # bruitages sous la voix (LU)
MUSIC_BED = -5.0       # musique hors parole, sous la voix (LU)
DUCK = -7.0            # baisse de la musique pendant la parole (dB) → ~12 LU sous la voix
TARGET = -14.0
TP_LIMIT = -1.0


def load(path, filt=None):
    cmd = ['ffmpeg', '-v', 'error', '-i', path]
    if filt: cmd += ['-af', filt]
    cmd += ['-f', 'f32le', '-ac', '2', '-ar', str(SR), '-']
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)


def loud(x):
    if len(x) < SR:  # mesure fiable : au moins 1 s
        x = np.concatenate([x, np.zeros((SR - len(x), 2))])
    return METER.integrated_loudness(x)


def db(g): return 10 ** (g / 20)


def true_peak(x):
    up = resample_poly(x, 4, 1, axis=0)
    return 20 * np.log10(np.max(np.abs(up)) + 1e-12)


def env_follow(x, attack, release, rate):
    """Suiveur d'enveloppe à une pôle (valeurs 0..1)."""
    a, r = np.exp(-1 / (attack * rate)), np.exp(-1 / (release * rate))
    y = np.zeros_like(x); s = 0.0
    for i, v in enumerate(x):
        c = a if v > s else r
        s = c * s + (1 - c) * v
        y[i] = s
    return y


def music_start(path, x):
    """Démarre la musique sur un temps fort, là où le morceau a atteint son niveau normal."""
    import librosa
    mono = x.mean(axis=1).astype(np.float32)
    hop = 512
    rms = librosa.feature.rms(y=mono, frame_length=2048, hop_length=hop)[0]
    rdb = 20 * np.log10(rms + 1e-9)
    med = np.median(rdb[rdb > rdb.max() - 40])
    first = np.argmax(rdb >= med - 4)
    _, beats = librosa.beat.beat_track(y=mono, sr=SR, hop_length=hop)
    beats = beats[beats >= first]
    fr = beats[0] if len(beats) else first
    return int(fr * hop)


def tapestop(x, dur):
    """Ralentit la bande jusqu'à l'arrêt (effet « coupure »)."""
    n = int(dur * SR)
    rate = np.linspace(1, 0, n) ** 1.6
    pos = np.cumsum(rate)
    pos = pos[pos < len(x) - 1]
    i = pos.astype(int); fr = (pos - i)[:, None]
    return x[i] * (1 - fr) + x[i + 1] * fr


def fade(x, a, b, g0, g1):
    """Rampe de gain (en amplitude) entre les échantillons a et b, maintenue après b."""
    a, b = max(0, a), min(len(x), b)
    if b > a:
        x[a:b] *= np.linspace(g0, g1, b - a)[:, None]
    x[b:] *= g1
    return x


def onset(x):
    m = np.abs(x).max(axis=1)
    thr = m.max() * 0.1
    return int(np.argmax(m >= thr))


# Série 2 : morceaux de la série 1 réutilisés (les autres : music/<id>.mp3)
MUSIC = {'w09': 'v3.mp3', 'w12': 'v4b.mp3', 'w13': 'v2.mp3', 'w14': 'v1.mp3', 'w15': 'v5.mp3'}
# Série 3 : musique étouffée (passe-bas) jusqu'au repère indiqué, puis elle s'ouvre (bascule « avant → après »)
MUFFLE = {'x3': 'after'}


def mix(vid):
    tl = json.load(open(os.path.join(ROOT, 'data', 'timeline', f'{vid}.json')))
    n = int(round(tl['durationInFrames'] / tl['fps'] * SR))

    # --- voix ---
    voice = load(os.path.join(ROOT, 'build', 'voice', f'{vid}.wav'),
                 'highpass=f=80:poles=2,acompressor=threshold=0.08:ratio=3:attack=5:release=90:makeup=1.6:knee=4')
    voice = np.pad(voice, ((0, max(0, n - len(voice))), (0, 0)))[:n]
    Lv = loud(voice)

    # --- bruitages ---
    sfx = np.zeros((n, 2))
    cache = {}
    for cid, c in tl['cues'].items():
        if not c.get('sfx'): continue
        name = c['sfx']
        if name not in cache:
            s = load(os.path.join(ROOT, 'cache', 'sfx', f'{name}.mp3'), 'highpass=f=40')
            s = s[onset(s):]
            s *= db(Lv + VOICE_TO_SFX - loud(s))
            fl = min(len(s), int(0.004 * SR))
            s[:fl] *= np.linspace(0, 1, fl)[:, None]
            cache[name] = s
        s = cache[name] * db(c.get('gain', 0))
        a = int(round(c['t'] * SR))
        b = min(n, a + len(s))
        if a < n: sfx[a:b] += s[:b - a]

    # --- musique ---
    def track(fname, length):
        x = load(os.path.join(ROOT, 'music', fname))
        st = music_start(fname, x)
        x = x[st:]
        while len(x) < length:  # sécurité (aucun morceau n'est trop court ici)
            x = np.concatenate([x, x])
        return x[:length]

    if vid == 'v4':
        stop, drop = int(tl['cues']['musicStop']['t'] * SR), int(tl['cues']['musicDrop']['t'] * SR)
        a = load(os.path.join(ROOT, 'music', 'v4a.mp3'))[:stop]
        tape = tapestop(load(os.path.join(ROOT, 'music', 'v4a.mp3'))[stop:stop + SR * 2], 0.7)
        a = np.concatenate([a, tape * np.linspace(1, 0.2, len(tape))[:, None]])
        b = track('v4b.mp3', n - drop)
        ga, gb = Lv + MUSIC_BED - loud(a), Lv + MUSIC_BED - loud(b)
        music = np.zeros((n, 2))
        music[:len(a)] += a[:n] * db(ga)
        fl = int(0.03 * SR); b[:fl] *= np.linspace(0, 1, fl)[:, None]
        music[drop:] += b * db(gb)
    else:
        music = track(MUSIC.get(vid, f'{vid}.mp3'), n)
        music *= db(Lv + MUSIC_BED - loud(music))
    if vid in MUFFLE:
        from scipy.signal import butter, sosfilt
        t0 = int(tl['cues'][MUFFLE[vid]]['t'] * SR)
        lp = sosfilt(butter(4, 650, 'low', fs=SR, output='sos'), music, axis=0) * db(-2)
        w = np.clip((np.arange(n) - t0) / (0.9 * SR), 0, 1)[:, None]
        music = lp * (1 - w) + music * w
    fade(music, 0, int(0.4 * SR), 0, 1)
    fade(music, n - int(2.2 * SR), n, 1, 0)

    # ducking : enveloppe de la voix (fenêtres de 10 ms)
    hop = SR // 100
    frames = n // hop
    vr = np.sqrt((voice[:frames * hop] ** 2).mean(axis=1).reshape(frames, hop).mean(axis=1))
    vdb = 20 * np.log10(vr + 1e-9)
    active = (vdb > vdb.max() - 38).astype(float)
    e = env_follow(active, 0.06, 0.45, 100)
    gain = db(DUCK * e)
    gain = np.interp(np.arange(n), np.arange(frames) * hop + hop / 2, gain)
    music *= gain[:, None]

    # garde-fou : pendant la parole, la musique reste au moins 14 dB sous la voix (fenêtres glissantes de 300 ms)
    from scipy.ndimage import uniform_filter1d
    def db_frames(x):
        p = (x[:frames * hop] ** 2).mean(axis=1).reshape(frames, hop).mean(axis=1)
        return 10 * np.log10(uniform_filter1d(p, 30) + 1e-12)
    vdb_s, mdb_s = db_frames(voice), db_frames(music)
    excess = np.where(e > 0.3, mdb_s - (vdb_s - 14), 0)
    att = env_follow(np.clip(excess, 0, 18) / 18, 0.05, 0.35, 100) * 18
    music *= np.interp(np.arange(n), np.arange(frames) * hop + hop / 2, db(-att))[:, None]

    # --- master ---
    def master(stems, tag):
        m = sum(stems)
        g = TARGET - loud(m)
        m = m * db(g)
        lim = limit(m)
        g2 = TARGET - loud(lim)  # compense la perte du limiteur
        lim = limit(m * db(g2))
        lim[-int(0.08 * SR):] *= np.linspace(1, 0, int(0.08 * SR))[:, None]
        return lim, db(g + g2)

    full, g_full = master([voice, sfx, music], 'mix')
    nomus, _ = master([voice, sfx], 'nomusic')
    os.makedirs(OUT, exist_ok=True)
    w = lambda name, x: sf.write(os.path.join(OUT, f'{vid}_{name}.wav'), x.astype(np.float32), SR, subtype='PCM_24')
    w('mix', full); w('nomusic', nomus)
    w('voix', voice * g_full); w('bruitages', sfx * g_full); w('musique', music * g_full)
    rep = {'video': vid, 'voix_LUFS': round(Lv, 1), 'mix_LUFS': round(loud(full), 2), 'mix_dBTP': round(true_peak(full), 2),
           'sans_musique_LUFS': round(loud(nomus), 2), 'sans_musique_dBTP': round(true_peak(nomus), 2), 'duree_s': round(n / SR, 3)}
    print(json.dumps(rep, ensure_ascii=False))


def limit(x, ceiling=TP_LIMIT - 0.6, look=0.003, release=0.08):
    """Limiteur à anticipation, mesuré sur le signal suréchantillonné ×4."""
    up = np.abs(resample_poly(x, 4, 1, axis=0)).max(axis=1)
    pk = up.reshape(-1, 4).max(axis=1)[:len(x)]
    pk = np.pad(pk, (0, len(x) - len(pk)))
    c = db(ceiling)
    need = np.minimum(1, c / np.maximum(pk, 1e-9))
    la = int(look * SR)
    # minimum glissant sur la fenêtre d'anticipation
    from scipy.ndimage import minimum_filter1d
    g = minimum_filter1d(need, size=2 * la + 1, origin=0)
    # relâchement progressif
    r = np.exp(-1 / (release * SR))
    out = np.empty_like(g); s = 1.0
    for i in range(len(g)):
        s = g[i] if g[i] < s else r * s + (1 - r) * g[i]
        out[i] = s
    from scipy.ndimage import uniform_filter1d
    out = uniform_filter1d(out, size=int(0.001 * SR))  # adoucit les marches de gain
    return x * out[:, None]


if __name__ == '__main__':
    for v in sys.argv[1:]:
        mix(v)
