package com.fiewin.wrapper;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.ProgressDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.ValueCallback;
import android.webkit.PermissionRequest;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private WebView webView;
    private ValueCallback<Uri[]> uploadCallback;
    private static final int FILE_CHOOSER_REQUEST = 4102;
    private static final String RELEASE_API = "https://api.github.com/repos/fresh-lang/fiewin/releases/latest";
    private static final long UPDATE_CHECK_INTERVAL = 6L * 60L * 60L * 1000L;
    private final ExecutorService updateExecutor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private ProgressDialog downloadDialog;
    private boolean updateCheckRunning = false;

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        setContentView(webView);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (uploadCallback != null) uploadCallback.onReceiveValue(null);
                uploadCallback = callback;
                Intent intent = params.createIntent();
                try { startActivityForResult(intent, FILE_CHOOSER_REQUEST); }
                catch (Exception e) { uploadCallback = null; Toast.makeText(MainActivity.this, "File picker unavailable", Toast.LENGTH_SHORT).show(); return false; }
                return true;
            }
            @Override public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> request.deny());
            }
        });
        if (savedInstanceState == null) webView.loadUrl(BuildConfig.APP_URL);
        else webView.restoreState(savedInstanceState);
        mainHandler.postDelayed(this::checkForUpdatesIfDue, 2500L);
    }

    @Override protected void onResume() {
        super.onResume();
        SharedPreferences prefs = getSharedPreferences("fiewin_updates", MODE_PRIVATE);
        String pendingPath = prefs.getString("pending_apk", null);
        if (pendingPath != null && Build.VERSION.SDK_INT >= 26 && getPackageManager().canRequestPackageInstalls()) {
            prefs.edit().remove("pending_apk").apply();
            installApk(new File(pendingPath));
        }
        checkForUpdatesIfDue();
    }

    private void checkForUpdatesIfDue() {
        if (isFinishing() || updateCheckRunning) return;
        SharedPreferences prefs = getSharedPreferences("fiewin_updates", MODE_PRIVATE);
        long lastCheck = prefs.getLong("last_check", 0L);
        if (System.currentTimeMillis() - lastCheck < UPDATE_CHECK_INTERVAL) return;
        updateCheckRunning = true;
        prefs.edit().putLong("last_check", System.currentTimeMillis()).apply();
        updateExecutor.execute(() -> {
            try {
                HttpURLConnection connection = (HttpURLConnection) new URL(RELEASE_API).openConnection();
                connection.setRequestMethod("GET");
                connection.setConnectTimeout(12000);
                connection.setReadTimeout(12000);
                connection.setRequestProperty("Accept", "application/vnd.github+json");
                connection.setRequestProperty("User-Agent", "FieWin-Android-Updater");
                int status = connection.getResponseCode();
                if (status != 200) throw new IllegalStateException("Release check unavailable");
                StringBuilder response = new StringBuilder();
                try (InputStream in = connection.getInputStream()) {
                    byte[] buffer = new byte[4096];
                    int count;
                    while ((count = in.read(buffer)) != -1) response.append(new String(buffer, 0, count, "UTF-8"));
                } finally { connection.disconnect(); }

                JSONObject release = new JSONObject(response.toString());
                String tag = release.optString("tag_name", "");
                if (!tag.matches("android-v[0-9]+")) return;
                long latestCode = Long.parseLong(tag.substring("android-v".length()));
                PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
                long installedCode = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
                if (latestCode <= installedCode) return;

                String assetName = "admin".equals(BuildConfig.FLAVOR) ? "Admin Panel.apk" : "FieWin.apk";
                JSONArray assets = release.optJSONArray("assets");
                String downloadUrl = null;
                if (assets != null) {
                    for (int i = 0; i < assets.length(); i++) {
                        JSONObject asset = assets.getJSONObject(i);
                        if (assetName.equals(asset.optString("name"))) {
                            downloadUrl = asset.optString("browser_download_url");
                            break;
                        }
                    }
                }
                if (downloadUrl == null || !downloadUrl.startsWith("https://github.com/fresh-lang/fiewin/releases/download/")) return;
                String releaseName = release.optString("name", "Version " + latestCode);
                String finalDownloadUrl = downloadUrl;
                mainHandler.post(() -> showUpdateDialog(releaseName, finalDownloadUrl));
            } catch (Exception ignored) {
                // Keep the app usable if the release service or network is unavailable.
            } finally {
                updateCheckRunning = false;
            }
        });
    }

    private void showUpdateDialog(String releaseName, String downloadUrl) {
        if (isFinishing()) return;
        new AlertDialog.Builder(this)
            .setTitle("FieWin update available")
            .setMessage(releaseName + "\n\nA new version is ready. Download and install it now?")
            .setNegativeButton("Later", (dialog, which) -> { })
            .setPositiveButton("Update", (dialog, which) -> downloadUpdate(downloadUrl))
            .show();
    }

    private void downloadUpdate(String downloadUrl) {
        if (isFinishing()) return;
        downloadDialog = new ProgressDialog(this);
        downloadDialog.setTitle("Downloading update");
        downloadDialog.setMessage("Please wait…");
        downloadDialog.setIndeterminate(true);
        downloadDialog.setCancelable(false);
        downloadDialog.show();
        updateExecutor.execute(() -> {
            File apk = null;
            try {
                HttpURLConnection connection = (HttpURLConnection) new URL(downloadUrl).openConnection();
                connection.setConnectTimeout(20000);
                connection.setReadTimeout(30000);
                connection.setInstanceFollowRedirects(true);
                connection.setRequestProperty("User-Agent", "FieWin-Android-Updater");
                if (connection.getResponseCode() != 200) throw new IllegalStateException("Download failed");
                File directory = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "updates");
                if (!directory.exists() && !directory.mkdirs()) throw new IllegalStateException("Cannot create download folder");
                apk = new File(directory, "fiewin-update.apk");
                try (InputStream in = connection.getInputStream(); FileOutputStream out = new FileOutputStream(apk)) {
                    byte[] buffer = new byte[16384];
                    int count;
                    while ((count = in.read(buffer)) != -1) out.write(buffer, 0, count);
                    out.getFD().sync();
                } finally { connection.disconnect(); }
                if (apk.length() < 100000) throw new IllegalStateException("Downloaded APK is incomplete");
                File finalApk = apk;
                mainHandler.post(() -> {
                    if (downloadDialog != null && downloadDialog.isShowing()) downloadDialog.dismiss();
                    installApk(finalApk);
                });
            } catch (Exception e) {
                if (apk != null) apk.delete();
                mainHandler.post(() -> {
                    if (downloadDialog != null && downloadDialog.isShowing()) downloadDialog.dismiss();
                    Toast.makeText(this, "Update download failed. Please try again later.", Toast.LENGTH_LONG).show();
                });
            }
        });
    }

    private void installApk(File apk) {
        if (apk == null || !apk.isFile()) return;
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            getSharedPreferences("fiewin_updates", MODE_PRIVATE).edit().putString("pending_apk", apk.getAbsolutePath()).apply();
            new AlertDialog.Builder(this)
                .setTitle("Allow app updates")
                .setMessage("Android needs permission to install updates downloaded by this app. Allow installs for FieWin, then return here.")
                .setNegativeButton("Cancel", (dialog, which) -> { })
                .setPositiveButton("Open settings", (dialog, which) -> {
                    Intent settingsIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName()));
                    startActivity(settingsIntent);
                }).show();
            return;
        }
        try {
            Uri apkUri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", apk);
            Intent install = new Intent(Intent.ACTION_VIEW);
            install.setDataAndType(apkUri, "application/vnd.android.package-archive");
            install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(install);
        } catch (Exception e) {
            Toast.makeText(this, "Could not open Android installer.", Toast.LENGTH_LONG).show();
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

    @Override protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (uploadCallback != null) uploadCallback.onReceiveValue(null);
        if (downloadDialog != null && downloadDialog.isShowing()) downloadDialog.dismiss();
        updateExecutor.shutdownNow();
        if (webView != null) webView.destroy();
        super.onDestroy();
    }
}
