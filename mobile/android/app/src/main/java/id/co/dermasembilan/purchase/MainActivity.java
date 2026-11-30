package id.co.dermasembilan.purchase;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.webkit.WebView;
import android.window.OnBackInvokedDispatcher;
import com.getcapacitor.BridgeActivity;
import id.co.dermasembilan.purchase.measure.DsiMeasurePlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DsiMeasurePlugin.class);
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.parseColor("#533455"));
        getWindow().setNavigationBarColor(Color.parseColor("#FFFFFF"));

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                this::handleBack
            );
        }
    }

    @Override
    public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView == null) {
            finish();
            return;
        }

        // Inertia memakai history API, sehingga WebView.canGoBack() tidak selalu
        // mencerminkan riwayat SPA. Cek history.length dari halaman.
        webView.evaluateJavascript(
            "(function(){ if (window.history.length > 1) { window.history.back(); return true; } return false; })()",
            value -> {
                if (!"true".equals(value)) {
                    runOnUiThread(this::finish);
                }
            }
        );
    }
}
