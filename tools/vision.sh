#!/bin/bash
# Vuelve a generar web/vision: el reconocedor que usa la app, sin conexión.
#   MediaPipe Tasks Vision (Apache 2.0) y el modelo DeepLab v3 (Apache 2.0), 21 clases.
set -e
out=$(cd "$(dirname "$0")/.." && pwd)/web/vision; tmp=$(mktemp -d); cd "$tmp"
npm pack --silent @mediapipe/tasks-vision@1.5.0 >/dev/null; tar xzf ./*.tgz
mkdir -p "$out"
cp package/LICENSE "$out/LICENSE.txt"; cp package/NOTICE "$out/NOTICE.txt"
cp package/wasm/vision_wasm_module_internal.js package/wasm/vision_wasm_module_internal.wasm "$out/"
curl -sSf -o "$out/deeplab_v3.tflite" https://storage.googleapis.com/mediapipe-models/image_segmenter/deeplab_v3/float32/1/deeplab_v3.tflite
# La librería manda estadísticas de uso a Google cada minuto. Aquí se anula: nada sale del móvil.
python3 - package/vision_bundle.mjs "$out/vision_bundle.js" <<'P'
import sys
s = open(sys.argv[1]).read()
for a, b in [('this.h=setInterval(()=>{this.flush()},6e4)', 'this.h=void 0'),
             ('flush(t,e){if(this.error)', 'flush(t,e){this.j=[];t?.();return;if(this.error)'),
             ('https://odml.pa.googleapis.com/v1/log', '')]:
    assert s.count(a) == 1, (a, s.count(a))
    s = s.replace(a, b)
s = s.split('\n//# sourceMappingURL')[0] + '\n'
open(sys.argv[2], 'w').write('// Modificado: sin envío de estadísticas. Ver tools/vision.sh\n' + s)
P
rm -r "$tmp"
