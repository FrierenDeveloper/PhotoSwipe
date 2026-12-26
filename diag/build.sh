set -e
W=web; J=android/app/src/main/java/app/photoswipe/MainActivity.java
cp -r web /tmp/web0; cp $J /tmp/J0
mk() { gradle -p android assembleDebug --no-daemon -q; cp android/app/build/outputs/apk/debug/app-debug.apk $1.apk; rm -rf web; cp -r /tmp/web0 web; cp /tmp/J0 $J; }
mk v0-completa
echo '<!DOCTYPE html><p>hola</p>' > web/index.html; mk v1-pagina-minima
sed -i '/@font-face/d' web/style.css; mk v2-sin-fontface
sed -i 's/system-ui,//g' web/style.css; mk v3-sin-systemui
sed -i 's/setContentView(web);/setContentView(new android.view.View(this));/; s/web.loadUrl(.*/\/\/ nada/' $J; mk v4-webview-sin-cargar
sed -i 's/import { sprite, castle, W } from/import { sprite, castle, W } from/; s/cx.*fillText.*//' web/main.js; sed -i 's/aria-label="[^"]*"//g' web/index.html; sed -i 's/★//g' web/main.js; mk v5-sin-simbolos
