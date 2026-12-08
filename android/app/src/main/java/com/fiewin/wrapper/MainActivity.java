package com.fiewin.wrapper;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

public class MainActivity extends Activity {
    private WebView webView;
    private ValueCallback<Uri[]> uploadCallback;
    private static final int FILE_CHOOSER_REQUEST = 4102;
    private static final int NOTIFICATION_PERMISSION_REQUEST = 4103;
    private static final String NOTIFICATION_CHANNEL = "fiewin_updates";
    private String appHost;

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        setContentView(webView);

        String appUrl = BuildConfig.APP_URL;
        Uri baseUri = Uri.parse(appUrl);
        appHost = baseUri.getHost();

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setSupportMultipleWindows(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        webView.addJavascriptInterface(new NativeNotifications(), "NativeNotifications");

        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return openExternalIfNeeded(url);
            }

            @Override public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                Uri uri = Uri.parse(url);
                if (uri.getHost() != null && uri.getHost().equalsIgnoreCase(appHost)) {
                    installNotificationBridge();
                }
            }
        });

        webView.setDownloadListener(new DownloadListener() {
            @Override public void onDownloadStart(String url, String userAgent,
                    String contentDisposition, String mimeType, long contentLength) {
                openExternal(url);
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (uploadCallback != null) uploadCallback.onReceiveValue(null);
                uploadCallback = callback;
                Intent intent = params.createIntent();
                try {
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST);
                } catch (Exception e) {
                    uploadCallback = null;
                    Toast.makeText(MainActivity.this, "File picker unavailable", Toast.LENGTH_SHORT).show();
                    return false;
                }
                return true;
            }

            @Override public boolean onCreateWindow(WebView view, boolean isDialog,
                    boolean isUserGesture, android.os.Message resultMsg) {
                WebView popup = new WebView(MainActivity.this);
                WebSettings popupSettings = popup.getSettings();
                popupSettings.setJavaScriptEnabled(true);
                popupSettings.setDomStorageEnabled(true);
                popup.setWebViewClient(new WebViewClient() {
                    @Override public boolean shouldOverrideUrlLoading(WebView popupView, String url) {
                        openExternal(url);
                        popupView.destroy();
                        return true;
                    }

                    @Override public void onPageStarted(WebView popupView, String url, Bitmap favicon) {
                        if (url != null && !"about:blank".equals(url)) {
                            openExternal(url);
                            popupView.stopLoading();
                            popupView.destroy();
                        }
                    }
                });
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(popup);
                resultMsg.sendToTarget();
                return true;
            }

            @Override public void onCloseWindow(WebView window) {
                window.destroy();
            }

            @Override public void onPermissionRequest(PermissionRequest request) {
                // Current FieWin pages do not require camera or microphone access.
                runOnUiThread(request::deny);
            }
        });

        createNotificationChannel();
        webView.clearCache(true);
        webView.clearHistory();
        webView.loadUrl(appUrl + (appUrl.contains("?") ? "&" : "?") + "app_refresh=" + System.currentTimeMillis());
    }

    private void installNotificationBridge() {
        String script = "(function(){"
            + "if(window.__fiewinNativeNotificationsInstalled)return;"
            + "window.__fiewinNativeNotificationsInstalled=true;"
            + "window.__fiewinResolveNotificationPermission=null;"
            + "class FieWinNativeNotification{"
            + "constructor(title,options){var o=options||{};if(window.NativeNotifications)NativeNotifications.show(String(title||'FieWin'),String(o.body||''));}"
            + "static get permission(){return window.NativeNotifications?NativeNotifications.permission():'default';}"
            + "static requestPermission(){return new Promise(function(resolve){window.__fiewinResolveNotificationPermission=resolve;if(window.NativeNotifications)NativeNotifications.requestPermission();else resolve('denied');});}"
            + "}"
            + "Object.defineProperty(window,'Notification',{value:FieWinNativeNotification,writable:true,configurable:true});"
            + "})();";
        webView.evaluateJavascript(script, null);
    }

    private void resolveNotificationPermission(boolean granted) {
        if (webView == null) return;
        String value = granted ? "granted" : "denied";
        webView.evaluateJavascript("if(window.__fiewinResolveNotificationPermission){window.__fiewinResolveNotificationPermission('" + value + "');window.__fiewinResolveNotificationPermission=null;}", null);
    }

    private boolean hasNotificationPermission() {
        return Build.VERSION.SDK_INT < 33 ||
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                NotificationChannel channel = new NotificationChannel(
                    NOTIFICATION_CHANNEL, "FieWin notifications", NotificationManager.IMPORTANCE_DEFAULT);
                channel.setDescription("FieWin account and app notifications");
                manager.createNotificationChannel(channel);
            }
        }
    }

    private boolean openExternalIfNeeded(String rawUrl) {
        Uri uri = Uri.parse(rawUrl);
        String scheme = uri.getScheme();
        if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme)) {
            openExternal(rawUrl);
            return true;
        }
        String host = uri.getHost();
        String path = uri.getPath() == null ? "" : uri.getPath();
        // The referral/download page must open in the user's external browser,
        // even though it shares the FieWin app's host.
        if (host != null && host.equalsIgnoreCase(appHost)
                && (path.equals("/share") || path.startsWith("/share/"))) {
            openChromeOrExternal(rawUrl);
            return true;
        }
        if (host != null && host.equalsIgnoreCase(appHost)) return false;
        openExternal(rawUrl);
        return true;
    }

    private void openChromeOrExternal(String rawUrl) {
        Uri uri = Uri.parse(rawUrl);
        try {
            Intent chrome = new Intent(Intent.ACTION_VIEW, uri);
            chrome.setPackage("com.android.chrome");
            startActivity(chrome);
        } catch (ActivityNotFoundException | SecurityException e) {
            openExternal(rawUrl);
        }
    }

    private void openExternal(String rawUrl) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(rawUrl)));
        } catch (ActivityNotFoundException | SecurityException e) {
            Toast.makeText(this, "No app available to open this link", Toast.LENGTH_SHORT).show();
        }
    }

    public class NativeNotifications {
        @JavascriptInterface public String permission() {
            if (hasNotificationPermission()) return "granted";
            return "default";
        }

        @JavascriptInterface public void requestPermission() {
            runOnUiThread(() -> {
                if (hasNotificationPermission()) {
                    resolveNotificationPermission(true);
                } else if (Build.VERSION.SDK_INT >= 33) {
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFICATION_PERMISSION_REQUEST);
                } else {
                    resolveNotificationPermission(false);
                }
            });
        }

        @JavascriptInterface public void show(String title, String body) {
            runOnUiThread(() -> {
                if (!hasNotificationPermission()) return;
                Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                    ? new Notification.Builder(MainActivity.this, NOTIFICATION_CHANNEL)
                    : new Notification.Builder(MainActivity.this);
                builder.setSmallIcon(R.mipmap.ic_launcher)
                    .setContentTitle(title == null || title.isEmpty() ? "FieWin" : title)
                    .setContentText(body == null ? "" : body)
                    .setAutoCancel(true)
                    .setShowWhen(true);
                NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                if (manager != null) manager.notify((int) (System.currentTimeMillis() & 0x7fffffff), builder.build());
            });
        }
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == NOTIFICATION_PERMISSION_REQUEST) {
            resolveNotificationPermission(grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED);
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && uploadCallback != null) {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            uploadCallback.onReceiveValue(results);
            uploadCallback = null;
        }
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (uploadCallback != null) {
            uploadCallback.onReceiveValue(null);
            uploadCallback = null;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}