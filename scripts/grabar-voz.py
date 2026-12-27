"""Graba con una voz natural las frases que todavía no están grabadas y las guarda en voz/.
La voz se genera aquí, en el computador, con Supertonic 3 (gratis, sin internet). Es una voz artificial, no la de una persona.

Antes:  node scripts/textos-voz.js      (deja la lista en dist/textos-voz.json)
        pip install sherpa-onnx numpy scipy num2words librosa      (y tener ffmpeg)
        bajar y descomprimir los dos modelos de https://github.com/k2-fsa/sherpa-onnx/releases :
          tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2   (la voz)
          asr-models/sherpa-onnx-whisper-small.tar.bz2                      (escribe lo que oye: sirve para revisar)
Correr: MODELOS=/carpeta/de/los/modelos python3 scripts/grabar-voz.py [minutos]

Solo graba lo nuevo. Cada tanda se suma en archivos aparte: los que ya existen no se tocan."""
import difflib, hashlib, json, os, pathlib, re, subprocess, sys, tempfile, time
import numpy as np, librosa, sherpa_onnx as so
from num2words import num2words
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

RAIZ = pathlib.Path(__file__).resolve().parent.parent
VOZ = RAIZ / 'voz'; LISTA = RAIZ / 'dist/textos-voz.json'; BORRADOR = RAIZ / 'dist/voz-lineas'
MODELOS = pathlib.Path(os.environ.get('MODELOS', '.'))
MINUTOS = float(sys.argv[1]) if len(sys.argv) > 1 else 600
SR = 44100; HABLANTE = 9          # la misma voz de hombre, grave y tranquila, para toda la app
PAQUETE = 450_000                 # tamaño de cada archivo de voz: unos dos minutos

# ---------- Cómo se dice cada cosa ----------
def n(x): return num2words(int(x), lang='es')
FONOS = [(r'\*\s?4141', 'asterisco, cuarenta y uno, cuarenta y uno'), (r'600 360 7777', 'seiscientos, trescientos sesenta, setenta y siete, setenta y siete'),
         (r'\b1412\b', 'catorce doce'), (r'\b1455\b', 'catorce cincuenta y cinco'), (r'\b131\b', 'uno, tres, uno'), (r'\b133\b', 'uno, tres, tres'), (r'\b149\b', 'uno, cuatro, nueve')]
SIGLAS = {'mdma': 'eme de eme a', 'lsd': 'ele ese de', 'ghb': 'ge hache be', 'gbl': 'ge be ele', 'thc': 'te hache ce', 'cbd': 'ce be de', '2c-b': 'dos ce be', '2cb': 'dos ce be', 'vih': 've i hache',
          'k2': 'ca dos', 'sms': 'ese eme ese', 'pdf': 'pe de efe', 'uc': 'u ce', 'ia': 'i a', 'pcp': 'pe ce pe', 'oms': 'Organización Mundial de la Salud', 'pubmed': 'pab med', 'unodc': 'unodec', 'eeuu': 'estados unidos', 'ee.uu.': 'estados unidos', 'dj': 'di yei', 'whatsapp': 'guásap', 'reddit': 'rédit'}
def hablado(t):
    t = t.replace('\u2011', '-').replace('’', "'")
    for a, b in FONOS: t = re.sub(a, b, t)
    t = re.sub(r'https?://\S+|\b(?:[\w-]+\.)+(?:com|org|cl|gob|net|gov)\b\S*', 'el enlace que aparece aquí', t)
    t = re.sub(r"[\"'“”«»*☾]", '', t)
    for a, b in SIGLAS.items(): t = re.sub(r'(?<!\w)' + re.escape(a) + r'(?!\w)', b, t, flags=re.I)
    t = re.sub(r'\b(\d{1,2}):(\d{2})\b', lambda m: n(m[1]) + ('' if m[2] == '00' else ' ' + n(m[2])), t)
    t = re.sub(r'\b\d(?:-\d)+\b', lambda m: ', '.join(n(x) for x in m[0].split('-')), t)
    t = re.sub(r'(\d)\.(\d{3})\b', r'\1\2', t)
    t = re.sub(r'(\d+),(\d+)', lambda m: n(m[1]) + ' coma ' + n(m[2]), t)
    t = re.sub(r'(\d+)\s?%', lambda m: n(m[1]) + ' por ciento', t)
    t = re.sub(r'\b1 (?=(?:de )?(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre))', 'primero ', t)
    t = re.sub(r'(?<=\d) h\b', ' horas', t); t = re.sub(r'\d+', lambda m: n(m[0]), t)
    t = re.sub(r'\b(\w*)uno (días|minutos|años|segundos|meses|gramos)', lambda m: (m[1] + 'ún ' if m[1].endswith('ti') else m[1] + 'un ') + m[2], t)
    t = re.sub(r'\b(\w*)uno (horas|semanas|personas|cosas?)', r'\1una \2', t)
    t = t.replace('→', ', ').replace('·', ', ').replace('=', ' es igual a ').replace('+', ' más ').replace('°', ' grados').replace('/', ' o ').replace('…', '...')
    t = re.sub(r'[()\[\]]', ', ', t); t = re.sub(r'\s+([,.;:?!])', r'\1', re.sub(r'\s+', ' ', t)); t = re.sub(r',\s*(?=[,.;:?!])', '', t).strip(' ,')
    return t if t[-1:] in '.?!' else t.rstrip(':;') + '.'
def trozos(t, tope=230):
    """Un párrafo largo se graba por partes, cortando siempre donde termina una oración"""
    r = []
    for o in re.split(r'(?<=[.?!])\s+', t):
        if r and len(r[-1]) + len(o) < tope: r[-1] += ' ' + o
        else: r.append(o)
    return r

# ---------- La voz y el oído ----------
def cargar():
    d = str(next(MODELOS.rglob('sherpa-onnx-supertonic-3*/tts.json')).parent) + '/'
    o = str(next(MODELOS.rglob('small-tokens.txt')).parent) + '/small-'
    m = so.OfflineTtsSupertonicModelConfig(duration_predictor=d+'duration_predictor.int8.onnx', text_encoder=d+'text_encoder.int8.onnx', vector_estimator=d+'vector_estimator.int8.onnx', vocoder=d+'vocoder.int8.onnx', tts_json=d+'tts.json', unicode_indexer=d+'unicode_indexer.bin', voice_style=d+'voice.bin')
    return (so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=m, num_threads=2))),
            so.OfflineRecognizer.from_whisper(encoder=o+'encoder.int8.onnx', decoder=o+'decoder.int8.onnx', tokens=o+'tokens.txt', language='es', num_threads=2))
def decir(T, t, ritmo, pasos=10):
    g = so.GenerationConfig(); g.sid = HABLANTE; g.speed = ritmo; g.num_steps = pasos; g.extra = {'lang': 'es'}
    a = np.array(T.generate(t, g).samples, dtype=np.float32); a /= max(1e-6, np.abs(a).max())
    v = np.where(np.abs(a) > .012)[0]                        # saca el silencio de las puntas
    a = a[max(0, v[0] - int(.03*SR)):v[-1] + int(.08*SR)]; f = int(.01*SR); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
    return a
def oir(R, a):
    s = R.create_stream(); s.accept_waveform(16000, librosa.resample(a, orig_sr=SR, target_sr=16000)); R.decode_stream(s); return s.result.text
def letras(t):
    t = re.sub(r'\d+', lambda m: n(m[0]), t.lower()); return re.sub(r'[^a-zñ]', '', t.translate(str.maketrans('áéíóúü', 'aeiouu')))
def parecido(a, b): return difflib.SequenceMatcher(None, letras(a), letras(b)).ratio()

# ---------- Acabado cálido: menos brillo, volumen parejo y una pizca de sala ----------
_r = np.random.default_rng(3); _t = np.arange(int(.28*SR))/SR; _sala = _r.normal(size=len(_t))*np.exp(-_t/.055); _sala[:int(.012*SR)] = 0
_sala = sosfilt(butter(2, [250, 3500], 'band', fs=SR, output='sos'), _sala); _sala /= np.sqrt((_sala**2).sum())
FILTRO = 'highpass=f=65,equalizer=f=190:t=q:w=1:g=2.5,equalizer=f=3300:t=q:w=1.2:g=-1.5,highshelf=f=7500:g=-3,acompressor=threshold=-20dB:ratio=2:attack=12:release=160'
def a_mp3(a, tmp):
    a = np.concatenate([a, np.zeros(int(.2*SR))]); a = a + .05*fftconvolve(a, _sala)[:len(a)]
    f = a[:len(a)//882*882].reshape(-1, 882); e = np.sqrt((f**2).mean(1)); v = np.sqrt((e[e > e.max()*.1]**2).mean())
    a = a*(10**(-20/20)/v); a *= min(1, .89/np.abs(a).max()); wavfile.write(tmp+'/a.wav', SR, (a*32767).astype(np.int16))
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', tmp+'/a.wav', '-af', FILTRO, '-ac', '1', '-ar', '24000', '-b:a', '32k', '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], check=True, capture_output=True).stdout

def grabar(lista):
    BORRADOR.mkdir(parents=True, exist_ok=True); T, R = cargar(); fin = time.time() + MINUTOS*60; dudas = []
    with tempfile.TemporaryDirectory() as tmp:
        for i, x in enumerate(lista):
            destino = BORRADOR / (x['k'] + '.mp3')
            if destino.exists(): continue
            if time.time() > fin: print('Se acabó el tiempo; el resto queda para la próxima.'); break
            t = hablado(x['t']); revisar = len(t) < 32 or (x['o'] == 0 and re.search(r'\d', x['t'])); base = .9 if x['id'] == 'respira' else .97
            mejor = None
            for ritmo, pasos in ([(base, 8), (base-.04, 14), (base+.04, 12)] if revisar else [(base, 8)]):
                partes = [decir(T, p, ritmo, pasos) for p in trozos(t)]; a = partes[0]
                for p in partes[1:]: a = np.concatenate([a, np.zeros(int(.22*SR), np.float32), p])
                nota = parecido(oir(R, a), t) if revisar else 1
                if mejor is None or nota > mejor[0]: mejor = (nota, a)
                if nota > .9: break
            if mejor[0] < .8: dudas.append((round(mejor[0], 2), t))
            destino.write_bytes(a_mp3(mejor[1], tmp))
            if i % 50 == 0: print(i, 'de', len(lista), flush=True)
    for d in dudas: print('revisar', d)

def empaquetar(lista):
    """Junta las frases nuevas en archivos y las anota en el índice, en el orden en que se leen"""
    VOZ.mkdir(exist_ok=True); f = VOZ / 'indice.json'; J = json.loads(f.read_text()) if f.exists() else {'paquetes': [], 'lineas': {}}
    actual = b''; dentro = []
    def cerrar():
        nonlocal actual, dentro
        if not actual: return
        nombre = hashlib.sha256(actual).hexdigest()[:10] + '.mp3'; (VOZ / nombre).write_bytes(actual); J['paquetes'].append(nombre)
        for k, desde, largo in dentro: J['lineas'][k] = [len(J['paquetes'])-1, desde, largo]
        actual = b''; dentro = []
    for x in lista:
        p = BORRADOR / (x['k'] + '.mp3')
        if x['k'] in J['lineas'] or not p.exists(): continue
        b = p.read_bytes(); dentro.append((x['k'], len(actual), len(b))); actual += b
        if len(actual) > PAQUETE: cerrar()
    cerrar(); f.write_text(json.dumps(J, separators=(',', ':')))
    print(len(J['lineas']), 'frases en', len(J['paquetes']), 'archivos,', round(sum((VOZ/p).stat().st_size for p in J['paquetes'])/1e6, 1), 'MB')

if __name__ == '__main__':
    lista = json.loads(LISTA.read_text()); f = VOZ / 'indice.json'; ya = json.loads(f.read_text())['lineas'] if f.exists() else {}
    nuevas = [x for x in lista if x['k'] not in ya]; print(len(nuevas), 'frases nuevas')
    if os.environ.get('SOLO_EMPAQUETAR') != '1': grabar(nuevas)
    empaquetar(nuevas)
