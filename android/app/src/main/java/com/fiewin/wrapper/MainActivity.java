package com.fiewin.wrapper;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.ProgressDialog;
import android.content.Intent;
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
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService updateExecutor = Executors.newSingleThreadExecutor();
    private ProgressDialog updateProgress;
    private File pendingUpdateFile;
    private boolean updateCheckRunning = false;
    private boolean waitingForInstallPermission = false;
    private boolean installLaunched = false;

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        setContentView(webView);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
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

        // Always load the live website rather than restoring an old WebView page.
        webView.clearCache(true);
        webView.clearHistory();
        webView.loadUrl(BuildConfig.APP_URL + (BuildConfig.APP_URL.contains("?") ? "&" : "?") + "app_refresh=" + System.currentTimeMillis());

        // Check for a signed release after the app has opened.
        mainHandler.postDelayed(this::checkForAppUpdate, 2500);
    }

    private void checkForAppUpdate() {
        if (isFinishing() || updateCheckRunning) return;
        if (pendingUpdateFile != null && pendingUpdateFile.exists()) {
            installDownloadedUpdate();
            return;
        }
        long lastCheck = getPreferences(MODE_PRIVATE).getLong("last_update_check", 0L);
        if (System.currentTimeMillis() - lastCheck < 4L * 60L * 60L * 1000L) return;

        updateCheckRunning = true;
        updateExecutor.execute(() -> {
            try {
                HttpURLConnection connection = (HttpURLConnection) new URL(RELEASE_API).openConnection();
                connection.setRequestMethod("GET");
                connection.setConnectTimeout(12000);
                connection.setReadTimeout(12000);
                connection.setRequestProperty("Accept", "application/vnd.github+json");
                connection.setRequestProperty("User-Agent", "FieWin-Android-Updater");
                int status = connection.getResponseCode();
                if (status != 200) throw new IllegalStateException("Update check HTTP " + status);

                StringBuilder response = new StringBuilder();
                try (InputStream in = connection.getInputStream()) {
                    byte[] buffer = new byte[4096];
                    int count;
                    while ((count = in.read(buffer)) != -1) response.append(new String(buffer, 0, count, "UTF-8"));
                } finally {
                    connection.disconnect();
                }

                JSONObject release = new JSONObject(response.toString());
                String tag = release.optString("tag_name", "");
                int latestVersion = parseReleaseVersion(tag);
                long installedVersion = getInstalledVersionCode();
                if (latestVersion <= installedVersion) {
                    getPreferences(MODE_PRIVATE).edit().putLong("last_update_check", System.currentTimeMillis()).apply();
                    mainHandler.post(() -> updateCheckRunning = false);
                    return;
                }

                JSONArray assets = release.optJSONArray("assets");
                String downloadUrl = null;
                if (assets != null) {
                    for (int i = 0; i < assets.length(); i++) {
                        JSONObject asset = assets.optJSONObject(i);
                        if (asset != null && BuildConfig.UPDATE_ASSET.equals(asset.optString("name"))) {
                            downloadUrl = asset.optString("browser_download_url", null);
                            break;
                        }
                    }
                }
                if (downloadUrl == null || !downloadUrl.startsWith("https://github.com/")) {
                    throw new IllegalStateException("Matching APK asset not found in latest release");
                }

                final String apkUrl = downloadUrl;
                getPreferences(MODE_PRIVATE).edit().putLong("last_update_check", System.currentTimeMillis()).apply();
                mainHandler.post(() -> {
                    updateCheckRunning = false;
                    if (isFinishing()) return;
                    new AlertDialog.Builder(this)
                        .setTitle("FieWin update available")
                        .setMessage("A newer version is ready. Update now?")
                        .setNegativeButton("Later", (dialog, which) -> dialog.dismiss())
                        .setPositiveButton("Update", (dialog, which) -> downloadUpdate(apkUrl))
                        .setCancelable(true)
                        .show();
                });
            } catch (Exception error) {
                mainHandler.post(() -> updateCheckRunning = false);
            }
        });
    }

    private int parseReleaseVersion(String tag) {
        if (tag == null || !tag.startsWith("android-v")) return -1;
        try { return Integer.parseInt(tag.substring("android-v".length())); }
        catch (NumberFormatException error) { return -1; }
    }

    private long getInstalledVersionCode() {
        try {
            PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
            if (Build.VERSION.SDK_INT >= 28) return info.getLongVersionCode();
            return info.versionCode;
        } catch (Exception error) {
            return 0L;
        }
    }

    private void downloadUpdate(String downloadUrl) {
        if (isFinishing()) return;
        updateProgress = new ProgressDialog(this);
        updateProgress.setTitle("Downloading update");
        updateProgress.setMessage("Please wait…");
        updateProgress.setIndeterminate(true);
        updateProgress.setCancelable(false);
        updateProgress.show();

        updateExecutor.execute(() -> {
            File downloaded = null;
            try {
                File base = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (base == null) throw new IllegalStateException("Download folder unavailable");
                File folder = new File(base, "updates");
                if (!folder.exists() && !folder.mkdirs()) throw new IllegalStateException("Cannot create update folder");
                downloaded = new File(folder, BuildConfig.UPDATE_ASSET);
                File partial = new File(folder, BuildConfig.UPDATE_ASSET + ".part");

                HttpURLConnection connection = (HttpURLConnection) new URL(downloadUrl).openConnection();
                connection.setConnectTimeout(20000);
                connection.setReadTimeout(30000);
                connection.setInstanceFollowRedirects(true);
                connection.setRequestProperty("User-Agent", "FieWin-Android-Updater");
                if (connection.getResponseCode() != 200) throw new IllegalStateException("APK download failed");
                try (InputStream in = connection.getInputStream(); FileOutputStream out = new FileOutputStream(partial)) {
                    byte[] buffer = new byte[8192];
                    int count;
                    while ((count = in.read(buffer)) != -1) out.write(buffer, 0, count);
                    out.getFD().sync();
                } finally {
                    connection.disconnect();
                }
                if (downloaded.exists()) downloaded.delete();
                if (!partial.renameTo(downloaded)) throw new IllegalStateException("Could not save APK");
                PackageInfo apkInfo = getPackageManager().getPackageArchiveInfo(downloaded.getAbsolutePath(), 0);
                if (apkInfo == null || !getPackageName().equals(apkInfo.packageName)) {
                    downloaded.delete();
                    throw new IllegalStateException("Downloaded APK does not match this app");
                }
                long apkVersion = Build.VERSION.SDK_INT >= 28 ? apkInfo.getLongVersionCode() : apkInfo.versionCode;
                if (apkVersion <= getInstalledVersionCode()) {
                    downloaded.delete();
                    throw new IllegalStateException("No newer compatible version found");
                }
                File finalDownloaded = downloaded;
                mainHandler.post(() -> {
                    dismissUpdateProgress();
                    pendingUpdateFile = finalDownloaded;
                    installDownloadedUpdate();
                });
            } catch (Exception error) {
                if (downloaded != null && downloaded.exists()) downloaded.delete();
                mainHandler.post(() -> {
                    dismissUpdateProgress();
                    Toast.makeText(this, "Update download failed. Please try again later.", Toast.LENGTH_LONG).show();
                });
            }
        });
    }

    private void installDownloadedUpdate() {
        if (pendingUpdateFile == null || !pendingUpdateFile.exists() || isFinishing() || installLaunched) return;
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            new AlertDialog.Builder(this)
                .setTitle("Allow app update")
                .setMessage("Android needs your permission to install an update downloaded from this app. Allow installs for FieWin, then return here.")
                .setNegativeButton("Cancel", (dialog, which) -> dialog.dismiss())
                .setPositiveButton("Open settings", (dialog, which) -> {
                    Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName()));
                    waitingForInstallPermission = true;
                    startActivity(settings);
                })
                .show();
            return;
        }

        try {
            Uri apkUri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", pendingUpdateFile);
            Intent install = new Intent(Intent.ACTION_VIEW);
            install.setDataAndType(apkUri, "application/vnd.android.package-archive");
            install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            installLaunched = true;
            startActivity(install);
        } catch (Exception error) {
            Toast.makeText(this, "Could not open Android installer.", Toast.LENGTH_LONG).show();
        }
    }

    private void dismissUpdateProgress() {
        if (updateProgress != null && updateProgress.isShowing()) updateProgress.dismiss();
        updateProgress = null;
    }

    @Override protected void onResume() {
        super.onResume();
        if (waitingForInstallPermission) {
            waitingForInstallPermission = false;
            if (Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls()) {
                mainHandler.postDelayed(this::installDownloadedUpdate, 300);
            } else {
                Toast.makeText(this, "Install permission was not enabled.", Toast.LENGTH_LONG).show();
            }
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
        dismissUpdateProgress();
        if (webView != null) webView.destroy();
        updateExecutor.shutdown();
        super.onDestroy();
    }
}
