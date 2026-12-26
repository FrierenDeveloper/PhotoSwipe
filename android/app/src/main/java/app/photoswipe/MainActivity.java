package app.photoswipe;

import android.Manifest;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.provider.MediaStore.Images.Media;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.util.AtomicFile;
import android.util.Log;
import android.util.Size;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Function;

/** Muestra el juego (assets) y le da acceso a la galería y a la papelera de Android. */
public class MainActivity extends Activity {
    private static final String HOST = "photoswipe.local"; // nunca sale a la red: se responde aquí
    private static final int ASK = 1, TRASH = 2;
    private static final ExecutorService DISK = Executors.newSingleThreadExecutor();
    private WebView web;
    private boolean asked;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.night));
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setTextZoom(100);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.addJavascriptInterface(new Bridge(), "Native");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("blob".equals(u.getScheme()) || "data".equals(u.getScheme())) return null;
                if (!HOST.equals(u.getHost())) return error(403);
                try {
                    return serve(u);
                } catch (Exception e) {
                    Log.w("PhotoSwipe", "No se pudo servir " + u, e);
                    return error(404);
                }
            }

            /** Si Android descarta el proceso que pinta la página, se vuelve a abrir en vez de cerrar la app. */
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                recreate();
                return true;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !HOST.equals(r.getUrl().getHost());
            }
        });
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    @Override
    protected void onDestroy() {
        if (voice != null) { voice.shutdown(); voice = null; }
        web.destroy();
        super.onDestroy();
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        web.evaluateJavascript("window.woke && woke()", null);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.goBack ? goBack() : false", r -> {
            if (!"true".equals(r)) moveTaskToBack(true);
        });
    }

    // ---------- Servidor interno ----------

    private WebResourceResponse serve(Uri u) throws Exception {
        String path = u.getPath() == null ? "/" : u.getPath();
        if (path.equals("/api/photos"))
            return ok("application/json", new ByteArrayInputStream(list(u.getQueryParameter("trash") != null).getBytes(StandardCharsets.UTF_8)), "no-store");
        if (path.startsWith("/photo/")) {
            String w = u.getQueryParameter("w");
            int px = Math.max(64, Math.min(w == null ? 1080 : Integer.parseInt(w), 2048));
            Uri photo = uri(Long.parseLong(path.substring(7)));
            Bitmap b = picture(photo, px);
            if (px >= 512) Log.i("PhotoSwipe", "foto pedida " + px + ": entregada " + b.getWidth() + "x" + b.getHeight());
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            b.compress(Bitmap.CompressFormat.JPEG, 88, out);
            b.recycle();
            return ok("image/jpeg", new ByteArrayInputStream(out.toByteArray()), "max-age=3600");
        }
        String mime = path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css"
                : path.endsWith(".woff2") ? "font/woff2" : path.endsWith(".wasm") ? "application/wasm"
                : path.endsWith(".tflite") ? "application/octet-stream" : "text/html";
        return ok(mime, getAssets().open(path.substring(1)), "no-cache");
    }

    /**
     * Las miniaturas de Android miden como mucho media pantalla, o son la diminuta que guarda la cámara:
     * sirven para las tiras, pero para ver la foto hay que abrir la original (ya reducida al leerla).
     */
    private Bitmap picture(Uri uri, int px) throws IOException {
        if (px >= 512) {
            try {
                return ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(), uri), (decoder, info, source) -> {
                    int w = info.getSize().getWidth(), h = info.getSize().getHeight();
                    // El lado corto llega a `px`, para que no se vea borrosa al recortarla en la carta.
                    double k = Math.min(1, Math.min((double) px / Math.min(w, h), 2.4 * px / Math.max(w, h)));
                    decoder.setTargetSize(Math.max(1, (int) Math.round(w * k)), Math.max(1, (int) Math.round(h * k)));
                    decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                });
            } catch (IOException | RuntimeException | OutOfMemoryError e) {
                Log.w("PhotoSwipe", "Se muestra la miniatura de " + uri, e);
            }
        }
        return getContentResolver().loadThumbnail(uri, new Size(px, px), null);
    }

    private static WebResourceResponse ok(String mime, InputStream in, String cache) {
        String charset = mime.startsWith("text") || mime.endsWith("json") ? "utf-8" : null;
        return new WebResourceResponse(mime, charset, 200, "OK", Map.of("Cache-Control", cache), in);
    }

    private static WebResourceResponse error(int code) {
        return new WebResourceResponse("text/plain", "utf-8", code, "Error", Map.of(), new ByteArrayInputStream(new byte[0]));
    }

    private static Uri uri(long id) {
        return ContentUris.withAppendedId(Media.getContentUri(MediaStore.VOLUME_EXTERNAL), id);
    }

    private String list(boolean trashed) throws Exception {
        String[] cols = {Media._ID, Media.SIZE, Media.DATE_TAKEN, Media.DATE_ADDED, Media.DISPLAY_NAME, Media.BUCKET_DISPLAY_NAME};
        JSONArray out = new JSONArray();
        Bundle q = new Bundle();
        q.putInt(MediaStore.QUERY_ARG_MATCH_TRASHED, trashed ? MediaStore.MATCH_ONLY : MediaStore.MATCH_EXCLUDE);
        q.putString(ContentResolver.QUERY_ARG_SQL_SORT_ORDER, Media.DATE_ADDED + " DESC");
        try (Cursor c = getContentResolver().query(Media.getContentUri(MediaStore.VOLUME_EXTERNAL), cols, q, null)) {
            if (c == null) throw new IOException("MediaStore no responde");
            while (c.moveToNext()) {
                long taken = c.getLong(2);
                out.put(new JSONObject()
                        .put("id", c.getLong(0))
                        .put("size", c.getLong(1))
                        .put("date", taken > 0 ? taken : c.getLong(3) * 1000)
                        .put("name", c.getString(4))
                        .put("album", c.getString(5)));
            }
        }
        return out.toString();
    }

    // ---------- Puente con el juego ----------

    private boolean has(String permission) {
        return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    private void emit(String type, String value) {
        runOnUiThread(() -> web.evaluateJavascript("nativeEvent('" + type + "'," + value + ")", null));
    }

    private AtomicFile file(String key) {
        return new AtomicFile(new File(getFilesDir(), key.replaceAll("[^a-z.-]", "") + ".json"));
    }

    /* La voz de la anunciadora: la síntesis del propio teléfono, con frases escritas en la app. */
    private TextToSpeech voice;
    private boolean voiceReady;
    private String pending;

    private void speak(String text) {
        if (voice == null) {
            pending = text;
            voice = new TextToSpeech(this, status -> {
                if (status != TextToSpeech.SUCCESS || voice == null) return;
                voice.setLanguage(new Locale("es", "ES"));
                voice.setPitch(1.45f);
                voice.setSpeechRate(1.15f);
                voiceReady = true;
                if (pending != null) speak(pending);
            });
        } else if (voiceReady) {
            pending = null;
            voice.speak(text, TextToSpeech.QUEUE_FLUSH, null, "anunciadora");
        } else pending = text;
    }

    private void hushVoice() {
        pending = null;
        if (voice != null) voice.stop();
    }

    @Override
    protected void onPause() {
        hushVoice();
        super.onPause();
    }

    private class Bridge {
        @JavascriptInterface
        public void say(String text) {
            runOnUiThread(() -> speak(text));
        }

        @JavascriptInterface
        public void hush() {
            runOnUiThread(MainActivity.this::hushVoice);
        }

        @JavascriptInterface
        public String load(String key) {
            try {
                // Por el mismo hilo que escribe: nunca lee algo a medias ni atrasado.
                return DISK.submit(() -> new String(file(key).readFully(), StandardCharsets.UTF_8)).get();
            } catch (Exception e) {
                return ""; // primera vez
            }
        }

        @JavascriptInterface
        public void save(String key, String value) {
            DISK.execute(() -> {
                AtomicFile f = file(key);
                FileOutputStream out = null;
                try {
                    out = f.startWrite();
                    out.write(value.getBytes(StandardCharsets.UTF_8));
                    f.finishWrite(out);
                } catch (IOException e) {
                    Log.e("PhotoSwipe", "No se pudo guardar " + key, e);
                    f.failWrite(out);
                }
            });
        }

        @JavascriptInterface
        public String access() {
            if (has(Build.VERSION.SDK_INT >= 33 ? Manifest.permission.READ_MEDIA_IMAGES : Manifest.permission.READ_EXTERNAL_STORAGE))
                return "full";
            if (Build.VERSION.SDK_INT >= 34 && has(Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED))
                return "partial";
            return "none";
        }

        @JavascriptInterface
        public void requestAccess() {
            runOnUiThread(() -> {
                String main = Build.VERSION.SDK_INT >= 33 ? Manifest.permission.READ_MEDIA_IMAGES : Manifest.permission.READ_EXTERNAL_STORAGE;
                // Tras varias negativas Android ya no pregunta: solo queda abrir los ajustes.
                if (asked && "none".equals(access()) && !shouldShowRequestPermissionRationale(main)) {
                    startActivityForResult(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)), ASK);
                    return;
                }
                asked = true;
                requestPermissions(Build.VERSION.SDK_INT >= 34
                        ? new String[]{main, Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED}
                        : new String[]{main}, ASK);
            });
        }

        @JavascriptInterface
        public void trash(String json) {
            request(json, uris -> MediaStore.createTrashRequest(getContentResolver(), uris, true));
        }

        @JavascriptInterface
        public void restore(String json) {
            request(json, uris -> MediaStore.createTrashRequest(getContentResolver(), uris, false));
        }

        /** Borrado definitivo. */
        @JavascriptInterface
        public void erase(String json) {
            request(json, uris -> MediaStore.createDeleteRequest(getContentResolver(), uris));
        }

        /** Android enseña su propia confirmación antes de cada cambio. */
        private void request(String json, Function<List<Uri>, PendingIntent> make) {
            try {
                JSONArray ids = new JSONArray(json);
                List<Uri> uris = new ArrayList<>();
                for (int i = 0; i < ids.length(); i++) uris.add(uri(Long.parseLong(ids.getString(i))));
                PendingIntent p = make.apply(uris);
                startIntentSenderForResult(p.getIntentSender(), TRASH, null, 0, 0, 0);
            } catch (Exception e) {
                Log.e("PhotoSwipe", "Falló la papelera", e);
                emit("trash", "false");
            }
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            Vibrator v = getSystemService(Vibrator.class);
            if (v != null && v.hasVibrator())
                v.vibrate(VibrationEffect.createOneShot(Math.max(1, Math.min(ms, 200)), VibrationEffect.DEFAULT_AMPLITUDE));
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code == ASK) emit("access", "true");
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == TRASH) emit("trash", result == RESULT_OK ? "true" : "false");
        if (code == ASK) emit("access", "true");
    }
}
