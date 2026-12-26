"""Recorrido real en un emulador: lee la galería, juega y manda fotos a la papelera."""
import re, struct, subprocess, sys, time, xml.etree.ElementTree as ET, zlib

def adb(*a):
    return subprocess.run(['adb', 'shell', *a], capture_output=True, text=True).stdout

def png(path, color):
    row = b'\0' + bytes(color) * 300
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', 300, 400, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(row * 400)) + chunk(b'IEND', b''))

def crashed():
    """Traza del cierre de la app, si lo ha habido."""
    log = adb('logcat', '-b', 'crash', '-d')
    return log if 'app.photoswipe' in log else ''

def launch():
    """Abre la app. En un emulador recién arrancado el escritorio puede ponerse encima: se reabre, pero un cierre es un fallo."""
    for n in range(5):
        print(adb('am', 'start', '-W', '-n', 'app.photoswipe/.MainActivity'))
        time.sleep(5)
        if crashed():
            sys.exit('La app se ha cerrado:\n' + crashed())
        top = adb('dumpsys', 'activity', 'activities')
        if re.search(r'(topResumedActivity|mResumedActivity|ResumedActivity).*app\.photoswipe', top):
            return
        print(f'Intento {n + 1}: la app no está en primer plano. Proceso:', adb('pidof', 'app.photoswipe') or 'ninguno')
        print(adb('logcat', '-d', '-s', 'ActivityTaskManager:I', 'ActivityManager:I')[-3000:])
    sys.exit('La app no llega a primer plano')

def find(pattern, wait=40):
    """Centro del elemento cuyo texto encaja con el patrón."""
    end, seen = time.time() + wait, []
    while time.time() < end:
        adb('uiautomator', 'dump', '/sdcard/ui.xml')
        try:
            nodes = list(ET.fromstring(adb('cat', '/sdcard/ui.xml')).iter('node'))
        except ET.ParseError:
            nodes = []
        seen = [n.get('text') or n.get('content-desc') for n in nodes]
        for n, t in zip(nodes, seen):
            if t and re.search(pattern, t):
                print('visto:', t)
                x1, y1, x2, y2 = map(int, re.findall(r'\d+', n.get('bounds')))
                return (x1 + x2) // 2, (y1 + y2) // 2
        time.sleep(1)
    print(crashed())
    print('Proceso de la app:', adb('pidof', 'app.photoswipe') or 'ninguno')
    for line in adb('logcat', '-b', 'events,system,main', '-d').splitlines():
        if re.search(r'photoswipe|am_proc_died|am_kill|am_crash|am_anr|wm_.*(resume|pause|focus|finish|task_to_front)|lowmemorykiller|START u0|renderer', line, re.I):
            print('DIAG', line[:260])
    print(subprocess.run(['adb', 'logcat', '-d', 'PhotoSwipe:V', 'chromium:V', 'AndroidRuntime:E', '*:S'], capture_output=True, text=True).stdout)
    sys.exit(f'No aparece {pattern!r}. En pantalla: {[s for s in seen if s]}')

def visible(pattern):
    adb('uiautomator', 'dump', '/sdcard/ui.xml')
    return re.search(pattern, adb('cat', '/sdcard/ui.xml')) is not None

def tap(pattern):
    x, y = find(pattern)
    adb('input', 'tap', str(x), str(y))
    time.sleep(1.2)

subprocess.run(['adb', 'root'], check=True)  # solo para poder forzar el cierre
time.sleep(4)
subprocess.run(['adb', 'wait-for-device'], check=True)

images = lambda: len(re.findall(r'^Row:', adb('content', 'query', '--uri', 'content://media/external/images/media', '--projection', '_id'), re.M))

for i, c in enumerate([(200, 40, 40), (40, 160, 90), (40, 80, 200)]):
    png(f'/tmp/f{i}.png', c)
    for _ in range(30):  # recién arrancado, el almacenamiento tarda en admitir escrituras
        adb('mkdir', '-p', '/sdcard/DCIM/Camera')
        if subprocess.run(['adb', 'push', f'/tmp/f{i}.png', f'/sdcard/DCIM/Camera/f{i}.png']).returncode == 0:
            break
        time.sleep(2)
    else:
        sys.exit('El almacenamiento del emulador no admite escrituras')
adb('content', 'call', '--uri', 'content://media', '--method', 'scan_volume', '--arg', 'external_primary')
time.sleep(3)
n = images()
assert n >= 3, f'MediaStore ve {n} fotos'

subprocess.run(['adb', 'install', '-r', sys.argv[1]], check=True)
launch()
tap('^Dar acceso')
tap('(?i)^allow all|^allow$')
find(f'Quedan {n} fotos')
tap('^Jugar$')
time.sleep(2)
tap('^Borrar$')
if not visible('Quedan 9 cartas'):  # el emulador reinició Play Services justo al tocar: el toque no llegó
    print('El toque no llegó; se repite')
    find('Quedan 10 cartas')  # y aun así tiene que haber vuelto a la partida, no al inicio
    tap('^Borrar$')
    find('Quedan 9 cartas')

# Android mata la app si Play Services se reinicia (el WebView usa su proveedor de fuentes).
# Tiene que volver sola, a la misma partida y sin perder lo decidido.
def pid():
    return adb('pidof', 'app.photoswipe').strip()

before = pid()
adb('kill -9 $(pidof com.google.android.gms.persistent)')
time.sleep(4)
if pid() == before:
    print('Play Services no ha arrastrado a la app: se mata a mano')
    adb('kill', '-9', before)
    time.sleep(4)
find('Quedan 9 cartas')
find('^1 para borrar')
assert pid() and pid() != before, 'La app no se ha reabierto'
print('Recuperada tras el cierre forzado:', before, '->', pid())
time.sleep(2)

for _ in range(n - 1):
    tap('^Borrar$')
tap('^Revisar')
tap('^Borrar \\d')
tap('(?i)^allow$|^move to trash$')
find('No hay fotos')
left = images()
assert left == 0, f'Quedan {left} fotos sin mover a la papelera'

# Papelera: se recuperan todas, se comprueba la galería y se vuelven a tirar para borrarlas del todo.
def play(button):
    tap('^Jugar$')
    time.sleep(2)
    for _ in range((n + 1) // 2):  # en la papelera salen de 2 en 2
        tap(button)

tap('^Papelera$')
find(f'Hay {n} fotos en la papelera')
play('^Recuperar$')
tap('^Revisar')
tap('^Recuperar \\d')
tap('(?i)^allow$')
find('La papelera está vacía')
assert images() == n, f'Se han recuperado {images()} de {n}'

tap('^Galería$')
tap('^Repasar')
time.sleep(2)
for _ in range(n):
    tap('^Borrar$')
tap('^Revisar')
tap('^Borrar \\d')
tap('(?i)^allow$|^move to trash$')
find('No hay fotos')
tap('^Papelera$')
find(f'Hay {n} fotos en la papelera')
play('^Borrar$')
tap('^Revisar')
tap('^Borrar \\d')
tap('^Sí, borrar')
tap('(?i)^allow$|^delete$')
find('La papelera está vacía')
files = adb('ls', '-A', '/sdcard/DCIM/Camera').split()
assert not files, f'Siguen en disco: {files}'
assert not crashed(), crashed()
print('Recorrido completo: papelera, recuperar y borrado definitivo')
