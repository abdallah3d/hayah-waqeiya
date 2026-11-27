package com.abusanad.hayahwaqeiya;

import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.DisplayCutout;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

/**
 * «حياة واقعية»: the whole game is one page (assets/www/index.html) shown full screen in a WebView.
 * It runs offline and keeps the cities, medals and settings in the WebView's localStorage.
 *
 * The page answers these hooks (see the "Android app" part of the game's main.js):
 *   onAndroidBack()            the back button; returns false on the main menu, where back leaves the app
 *   onAndroidPause() / onAndroidResume()   save the city and hush the sounds while the app is away
 *   onAndroidInsets(top, bottom)           where the camera hole and any visible system bars are, in dp
 * and it can call window.AndroidBridge.vibrate(ms) and window.AndroidBridge.exit().
 *
 * Saving a city to a file and opening one (the game's «حفظ مدينتك» panel) use Android's own pickers:
 *   AndroidBridge.saveFile(name, text)  asks where to keep the file, then answers onAndroidFileSaved(true|false|null)
 *   AndroidBridge.openFile()            picks a file and hands its text to onAndroidFileOpened(text|null)
 */
public class MainActivity extends Activity {

    private static final String GAME_URL = "file:///android_asset/www/index.html";
    private static final int NIGHT = 0xFF101820;   // the game's background colour

    private FrameLayout root;
    private WebView web;
    private boolean pageReady = false;
    private float insetTop = 0f, insetBottom = 0f, insetLeft = 0f, insetRight = 0f;   // in dp, which is CSS px in the page
    private static final int REQ_SAVE = 41, REQ_OPEN = 42;
    private static final int MAX_FILE = 8 * 1024 * 1024;   // a city file is a few dozen KB; nothing bigger is read whole
    private String pendingSave = null;                     // the city's text while the user picks where it goes

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        root = new FrameLayout(this);
        root.setBackgroundColor(NIGHT);
        setContentView(root);
        createWebView();
        watchInsets();
        if (Build.VERSION.SDK_INT >= 33) Api33.watchBack(this);
        hideSystemBars();
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void createWebView() {
        pageReady = false;
        web = new WebView(this);
        web.setBackgroundColor(NIGHT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);                    // localStorage = the saved cities
        s.setMediaPlaybackRequiresUserGesture(false);    // city sounds
        s.setTextZoom(100);                              // a large phone font must not break the layout
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false);                     // the game sits in assets, which stay readable
        web.setWebViewClient(new GameClient());
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);   // chrome://inspect, debug builds only
        }
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(GAME_URL);
    }

    private class GameClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if ("file".equals(uri.getScheme())) return false;          // the game itself
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));     // any web link opens in the browser
            } catch (ActivityNotFoundException e) {
                // nothing on the phone can open it
            }
            return true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            pageReady = true;
            sendInsets();
        }

        // Android stopped the page's process (low memory or a crash). The city was saved when the
        // app was last paused, so load the game again instead of letting the whole app close.
        @TargetApi(26)
        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view == web) {
                root.removeView(web);
                web.destroy();
                web = null;
                createWebView();
            }
            return true;
        }
    }

    /** Called from the game's JavaScript as window.AndroidBridge. */
    private class Bridge {
        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public void vibrate(int ms) {
            Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            int d = Math.max(1, Math.min(ms, 400));
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(d, VibrationEffect.DEFAULT_AMPLITUDE));
            else v.vibrate(d);
        }

        /** «احفظه في ملف»: Android asks where to keep the city's file, then onActivityResult writes it there. */
        @JavascriptInterface
        public void saveFile(final String name, final String text) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    pendingSave = text;
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("text/plain");
                    i.putExtra(Intent.EXTRA_TITLE, name);
                    try {
                        startActivityForResult(i, REQ_SAVE);
                    } catch (ActivityNotFoundException e) {
                        pendingSave = null;
                        tellPage("onAndroidFileSaved", "false");
                    }
                }
            });
        }

        /** «افتح ملف»: pick a city's file; onActivityResult reads it and hands its text to the page. */
        @JavascriptInterface
        public void openFile() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("*/*");
                    try {
                        startActivityForResult(i, REQ_OPEN);
                    } catch (ActivityNotFoundException e) {
                        tellPage("onAndroidFileOpened", "null");
                    }
                }
            });
        }

        /** «اطلع» in the game's leave dialog: the city is already saved. */
        @JavascriptInterface
        public void exit() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    finish();
                }
            });
        }
    }

    // ---------- city files ----------

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        Uri uri = (resultCode == RESULT_OK && data != null) ? data.getData() : null;
        if (requestCode == REQ_SAVE) {
            String text = pendingSave;
            pendingSave = null;
            if (uri == null || text == null) { tellPage("onAndroidFileSaved", "null"); return; }   // cancelled
            tellPage("onAndroidFileSaved", writeText(uri, text) ? "true" : "false");
        } else if (requestCode == REQ_OPEN) {
            String text = uri == null ? null : readText(uri);
            tellPage("onAndroidFileOpened", text == null ? "null" : JSONObject.quote(text));
        }
    }

    private boolean writeText(Uri uri, String text) {
        OutputStream out = null;
        boolean ok = false;
        try {
            out = getContentResolver().openOutputStream(uri);
            if (out != null) {
                out.write(text.getBytes("UTF-8"));
                out.flush();
                ok = true;
            }
        } catch (IOException | SecurityException e) {
            ok = false;
        } finally {
            if (out != null) {
                try {
                    out.close();
                } catch (IOException e) {
                    ok = false;
                }
            }
        }
        return ok;
    }

    private String readText(Uri uri) {
        InputStream in = null;
        try {
            in = getContentResolver().openInputStream(uri);
            if (in == null) return null;
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            int n, total = 0;
            while ((n = in.read(b)) > 0) {
                total += n;
                if (total > MAX_FILE) return null;
                buf.write(b, 0, n);
            }
            return buf.toString("UTF-8");
        } catch (IOException | SecurityException e) {
            return null;
        } finally {
            if (in != null) {
                try {
                    in.close();
                } catch (IOException e) {
                    // already read
                }
            }
        }
    }

    /** Calls window.fn(arg) in the page, if the page is there to answer. */
    private void tellPage(String fn, String arg) {
        if (web == null || !pageReady) return;
        web.evaluateJavascript("window." + fn + " && window." + fn + "(" + arg + ")", null);
    }

    // ---------- back button ----------

    /** Android 12 and older. Android 13+ uses the callback registered in Api33. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        goBack();
    }

    /** The game closes its top panel or tool, or asks before leaving; on the main menu, back leaves the app. */
    void goBack() {
        if (web == null || !pageReady) {
            moveTaskToBack(true);
            return;
        }
        web.evaluateJavascript("(window.onAndroidBack&&window.onAndroidBack())?'1':'0'", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String r) {
                if (!"\"1\"".equals(r)) moveTaskToBack(true);
            }
        });
    }

    // ---------- leaving and coming back ----------

    @Override
    protected void onPause() {
        if (web != null) {
            web.evaluateJavascript("window.onAndroidPause&&window.onAndroidPause()", null);   // save, hush
            web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            web.evaluateJavascript("window.onAndroidResume&&window.onAndroidResume()", null);
        }
        hideSystemBars();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    // ---------- full screen, camera cut-out and keyboard ----------

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @SuppressWarnings("deprecation")
    private void hideSystemBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            Api30.hideBars(getWindow());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    /**
     * The page fills the whole screen. The keyboard pushes it up (padding), and the game is told
     * where the camera hole and any visible system bars are so its buttons stay clear of them.
     */
    private void watchInsets() {
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
          @Override
          @SuppressWarnings("deprecation")
          public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
            float dp = getResources().getDisplayMetrics().density;
            int top, bottom, ime, left = 0, right = 0;
            if (Build.VERSION.SDK_INT >= 30) {
                int[] t = Api30.insets(insets);
                top = t[0];
                bottom = t[1];
                ime = t[2];
                left = t[3];
                right = t[4];
            } else {
                top = insets.getSystemWindowInsetTop();
                int low = insets.getSystemWindowInsetBottom();
                // before Android 11 the bottom inset is either the keyboard or the navigation bar
                boolean keyboard = low > getResources().getDisplayMetrics().heightPixels / 5;
                ime = keyboard ? low : 0;
                bottom = keyboard ? 0 : low;
                if (Build.VERSION.SDK_INT >= 28) {
                    int[] c = Api28.cutout(insets);
                    top = Math.max(top, c[0]);
                    if (!keyboard) bottom = Math.max(bottom, c[1]);
                    left = c[2];
                    right = c[3];
                }
            }
            v.setPadding(0, 0, 0, ime);
            insetTop = top / dp;
            insetBottom = ime > 0 ? 0f : bottom / dp;
            // on its side the camera hole is on the left or the right
            insetLeft = left / dp;
            insetRight = right / dp;
            sendInsets();
            // used up here, so the WebView does not add its own safe areas on top of the game's
            if (Build.VERSION.SDK_INT >= 30) return WindowInsets.CONSUMED;
            WindowInsets out = insets.consumeSystemWindowInsets();
            if (Build.VERSION.SDK_INT >= 28) out = out.consumeDisplayCutout();
            return out;
          }
        });
    }

    private void sendInsets() {
        if (web == null || !pageReady) return;
        web.evaluateJavascript("window.onAndroidInsets&&window.onAndroidInsets(" + insetTop + "," + insetBottom + "," + insetLeft + "," + insetRight + ")", null);
    }

    // ---------- newer Android only ----------

    @TargetApi(28)
    private static final class Api28 {
        /** {top, bottom, left, right} in px kept clear of the camera cut-out (Android 9 and 10). */
        static int[] cutout(WindowInsets in) {
            DisplayCutout c = in.getDisplayCutout();
            return c == null ? new int[] { 0, 0, 0, 0 } : new int[] { c.getSafeInsetTop(), c.getSafeInsetBottom(), c.getSafeInsetLeft(), c.getSafeInsetRight() };
        }
    }

    @TargetApi(30)
    private static final class Api30 {
        @SuppressWarnings("deprecation")   // still needed on Android 11-14; 15+ is edge-to-edge anyway
        static void hideBars(Window w) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = w.getInsetsController();
            if (c == null) return;
            c.hide(WindowInsets.Type.systemBars());
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        }

        /** {top, bottom, keyboard, left, right} in px: visible bars or the cut-out, whichever is larger. */
        static int[] insets(WindowInsets in) {
            Insets bars = in.getInsets(WindowInsets.Type.systemBars());
            Insets cut = in.getInsets(WindowInsets.Type.displayCutout());
            Insets ime = in.getInsets(WindowInsets.Type.ime());
            return new int[] { Math.max(bars.top, cut.top), Math.max(bars.bottom, cut.bottom), ime.bottom, Math.max(bars.left, cut.left), Math.max(bars.right, cut.right) };
        }
    }

    @TargetApi(33)
    private static final class Api33 {
        /** Android 13+ (and required on 16+ for apps targeting it): back reaches the game here. */
        static void watchBack(final MainActivity a) {
            a.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, new OnBackInvokedCallback() {
                @Override
                public void onBackInvoked() {
                    a.goBack();
                }
            });
        }
    }
}
