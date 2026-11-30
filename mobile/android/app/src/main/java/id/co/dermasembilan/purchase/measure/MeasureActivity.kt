package id.co.dermasembilan.purchase.measure

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.graphics.Color as ComposeColor
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import com.google.ar.core.Anchor
import com.google.ar.core.ArCoreApk
import com.google.ar.core.Config
import com.google.ar.core.HitResult
import io.github.sceneview.ar.ARSceneView
import io.github.sceneview.ar.arcore.createAnchor
import io.github.sceneview.rememberOnGestureListener
import java.time.Instant
import kotlin.math.sqrt

class MeasureActivity : ComponentActivity() {
    private var arReady by mutableStateOf(false)
    private var errorMessage by mutableStateOf<String?>(null)
    private var installRequested = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = Color.parseColor("#533455")
        window.navigationBarColor = Color.parseColor("#FFFFFF")

        setContent {
            MaterialTheme {
                MeasureScreen(
                    arReady = arReady,
                    errorMessage = errorMessage,
                    onCancel = { finishCancelled("Pengukuran dibatalkan") },
                    onRetry = {
                        if (!hasCameraPermission()) {
                            errorMessage = "Izin kamera belum diberikan. Tutup lalu aktifkan izin kamera."
                        } else {
                            errorMessage = null
                            installRequested = false
                            checkArCore()
                        }
                    },
                    onDone = { values ->
                        finishWithResult(values)
                    },
                )
            }
        }

        if (!hasCameraPermission()) {
            errorMessage = "Izin kamera belum diberikan. Tutup lalu aktifkan izin kamera."
        } else {
            checkArCore()
        }
    }

    override fun onResume() {
        super.onResume()
        if (hasCameraPermission() && errorMessage == null) checkArCore()
    }

    private fun hasCameraPermission(): Boolean {
        return ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) ==
            PackageManager.PERMISSION_GRANTED
    }

    private fun checkArCore() {
        if (arReady) return
        try {
            when (ArCoreApk.getInstance().checkAvailability(this)) {
                ArCoreApk.Availability.SUPPORTED_INSTALLED -> {
                    arReady = true
                }

                ArCoreApk.Availability.SUPPORTED_NOT_INSTALLED -> {
                    if (installRequested) return
                    installRequested = true
                    ArCoreApk.getInstance().requestInstall(this, true)
                }

                ArCoreApk.Availability.UNKNOWN_CHECKING -> {
                    Handler(Looper.getMainLooper()).postDelayed({ checkArCore() }, 300)
                }

                ArCoreApk.Availability.SUPPORTED_APK_TOO_OLD -> {
                    if (!installRequested) {
                        installRequested = true
                        ArCoreApk.getInstance().requestInstall(this, true)
                    } else {
                        errorMessage = "Versi ARCore terlalu lama. Perbarui Google Play Services for AR, lalu coba lagi."
                    }
                }

                ArCoreApk.Availability.UNSUPPORTED_DEVICE_NOT_CAPABLE -> {
                    errorMessage = "HP ini tidak mendukung ARCore. Gunakan mode Ukur di Foto + Penggaris."
                }

                ArCoreApk.Availability.UNKNOWN_TIMED_OUT -> {
                    Handler(Looper.getMainLooper()).postDelayed({
                        errorMessage = "Pemeriksaan ARCore timeout. Pastikan internet aktif lalu coba lagi."
                    }, 3000)
                }

                else -> {
                    errorMessage = "ARCore tidak tersedia di perangkat ini."
                }
            }
        } catch (error: Exception) {
            errorMessage = error.message ?: "Gagal menyiapkan ARCore."
        }
    }

    private fun finishCancelled(message: String) {
        setResult(Activity.RESULT_CANCELED, Intent().putExtra("error", message))
        finish()
    }

    private fun finishWithResult(values: DoubleArray) {
        val maxValue = values.maxOrNull() ?: 0.0
        val accuracy = (0.5 + maxValue * 0.01).coerceIn(0.5, 3.0)
        val data = Intent()
            .putExtra("lengthCm", values.getOrElse(0) { 0.0 })
            .putExtra("widthCm", values.getOrElse(1) { 0.0 })
            .putExtra("heightCm", values.getOrElse(2) { 0.0 })
            .putExtra("accuracyCm", accuracy)
            .putExtra("measuredAt", Instant.now().toString())
            .putExtra("device", "${Build.MANUFACTURER} ${Build.MODEL}")
            .putExtra("arcoreVersion", "ARCore")
        setResult(Activity.RESULT_OK, data)
        finish()
    }
}

private val stepLabels = listOf("Panjang", "Lebar", "Tinggi")

@Composable
private fun MeasureScreen(
    arReady: Boolean,
    errorMessage: String?,
    onCancel: () -> Unit,
    onRetry: () -> Unit,
    onDone: (DoubleArray) -> Unit,
) {
    Box(Modifier.fillMaxSize()) {
        if (arReady && errorMessage == null) {
            MeasureArScene(
                onCancel = onCancel,
                onDone = onDone,
            )
        } else {
            Box(
                Modifier.fillMaxSize().background(ComposeColor(0xFF1D171E)),
                contentAlignment = Alignment.Center,
            ) {
                Card(
                    modifier = Modifier.padding(24.dp),
                    colors = CardDefaults.cardColors(containerColor = ComposeColor.White),
                ) {
                    Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Ukur dengan Kamera", fontWeight = FontWeight.Bold, fontSize = 20.sp)
                        Text(
                            errorMessage ?: "Menyiapkan ARCore…",
                            color = ComposeColor(0xFF5B4B5C),
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(onClick = onCancel) { Text("Tutup") }
                            Button(onClick = onRetry) { Text("Coba lagi") }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun MeasureArScene(onCancel: () -> Unit, onDone: (DoubleArray) -> Unit) {
    var step by remember { mutableIntStateOf(0) }
    var pairComplete by remember { mutableStateOf(false) }
    val results = remember { mutableStateListOf<Float?>(null, null, null) }
    val anchors = remember { mutableStateListOf<Anchor>() }
    var reticleHit by remember { mutableStateOf<HitResult?>(null) }
    var trackingIssue by remember { mutableStateOf<String?>(null) }

    Box(Modifier.fillMaxSize()) {
        BoxWithConstraints(Modifier.fillMaxSize()) {
            val density = LocalDensity.current
            val centerX = with(density) { maxWidth.toPx() / 2f }
            val centerY = with(density) { maxHeight.toPx() / 2f }

        ARSceneView(
            modifier = Modifier.fillMaxSize(),
            sessionConfiguration = { _, config ->
                config.planeFindingMode = Config.PlaneFindingMode.HORIZONTAL_AND_VERTICAL
                config.depthMode = Config.DepthMode.AUTOMATIC
                config.instantPlacementMode = Config.InstantPlacementMode.DISABLED
                config.focusMode = Config.FocusMode.AUTO
            },
            onTrackingFailureChanged = { reason ->
                trackingIssue = reason?.let { "Tracking terganggu: gerakkan HP perlahan." }
            },
            onGestureListener = rememberOnGestureListener(
                onSingleTapConfirmed = { _, _ ->
                    if (!pairComplete) {
                        reticleHit?.createAnchor()?.let { anchor ->
                            if (anchors.size < 2) {
                                anchors.add(anchor)
                                if (anchors.size == 2) {
                                    results[step] = distanceCm(anchors[0], anchors[1])
                                    pairComplete = true
                                }
                            }
                        }
                    }
                },
            ),
        ) {
            ReticleNode(
                xPx = centerX,
                yPx = centerY,
                depthPoint = true,
                minCameraDistance = 0.05f,
                onHitResultChanged = { reticleHit = it },
            ) {
                CylinderNode(radius = 0.035f, height = 0.003f)
            }

            anchors.forEach { anchor ->
                AnchorNode(anchor = anchor) {
                    SphereNode(radius = 0.012f)
                }
            }
        }
        }

        // Panduan framing: seluruh barang harus berada di dalam bingkai.
        Box(
            Modifier
                .align(Alignment.Center)
                .fillMaxWidth(0.9f)
                .fillMaxHeight(0.5f)
                .border(2.dp, ComposeColor.White.copy(alpha = 0.8f), RoundedCornerShape(20.dp)),
        ) {
            Text(
                "Area ukur",
                color = ComposeColor.White.copy(alpha = 0.85f),
                fontSize = 11.sp,
                modifier = Modifier.align(Alignment.TopCenter).padding(top = 8.dp),
            )
        }
        Box(
            Modifier.align(Alignment.Center).width(26.dp).height(1.dp)
                .background(ComposeColor.White.copy(alpha = 0.9f)),
        )
        Box(
            Modifier.align(Alignment.Center).width(1.dp).height(26.dp)
                .background(ComposeColor.White.copy(alpha = 0.9f)),
        )

        Column(
            Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding()
                .padding(12.dp),
            verticalArrangement = Arrangement.SpaceBetween,
        ) {
            Surface(
                color = ComposeColor(0xE61D171E),
                shape = MaterialTheme.shapes.large,
            ) {
                Row(
                    Modifier.padding(14.dp),
                    verticalAlignment = Alignment.Top,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            if (pairComplete) "Titik tercatat" else "Ukur ${stepLabels.getOrElse(step) { "selesai" }}",
                            color = ComposeColor.White,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            trackingIssue ?: if (pairComplete) {
                                "Lanjut ke dimensi berikutnya atau ulangi titik."
                            } else {
                                "Letakkan seluruh barang di dalam bingkai. Arahkan tanda tengah ke titik A/B, lalu tap. Pastikan bidang stabil dan cahaya cukup."
                            },
                            color = if (trackingIssue != null) ComposeColor(0xFFFFC46B) else ComposeColor(0xFFE7DDEA),
                            fontSize = 12.sp,
                        )
                    }
                    TextButton(onClick = onCancel) {
                        Text("Batal", color = ComposeColor.White)
                    }
                }
            }

            MeasureResultCard(
                step = step,
                pairComplete = pairComplete,
                results = results,
                onRetryPoints = {
                    anchors.clear()
                    pairComplete = false
                },
                onNext = {
                    if (step < 2) {
                        step += 1
                        pairComplete = false
                        anchors.clear()
                    } else {
                        step = 3
                    }
                },
                onDone = {
                    onDone(
                        doubleArrayOf(
                            (results[0] ?: 0f).toDouble(),
                            (results[1] ?: 0f).toDouble(),
                            (results[2] ?: 0f).toDouble(),
                        )
                    )
                },
            )
        }
    }
}


@Composable
private fun MeasureResultCard(
    step: Int,
    pairComplete: Boolean,
    results: List<Float?>,
    onRetryPoints: () -> Unit,
    onNext: () -> Unit,
    onDone: () -> Unit,
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = ComposeColor(0xF2FFFFFF)),
    ) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Hasil pengukuran", fontWeight = FontWeight.Bold)
            results.forEachIndexed { index, value ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(stepLabels[index], color = ComposeColor(0xFF5B4B5C))
                    Text(
                        value?.let { "%.1f cm".format(it) } ?: "—",
                        fontWeight = FontWeight.SemiBold,
                    )
                }
                if (index < results.lastIndex) HorizontalDivider(color = ComposeColor(0x22000000))
            }
            Text(
                "ARCore menaksir jarak; akurasi bukan milimeter. Untuk barang kecil, gunakan Ukur di Foto + Penggaris.",
                color = ComposeColor(0xFF8A7A8B),
                fontSize = 11.sp,
            )
            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                if (pairComplete) {
                    OutlinedButton(onClick = onRetryPoints, modifier = Modifier.weight(1f)) {
                        Text("Ulangi titik")
                    }
                    Button(
                        onClick = { if (step < 2) onNext() else onDone() },
                        modifier = Modifier.weight(1f),
                    ) {
                        Text(if (step < 2) "Lanjut" else "Gunakan hasil")
                    }
                } else {
                    Text(
                        "Menunggu dua titik…",
                        color = ComposeColor(0xFF8A7A8B),
                        modifier = Modifier.weight(1f),
                    )
                    if (step == 3) {
                        Button(onClick = onDone) { Text("Gunakan hasil") }
                    }
                }
            }
        }
    }
}

private fun distanceCm(a: Anchor, b: Anchor): Float {
    val p1 = a.pose.translation
    val p2 = b.pose.translation
    val dx = p1[0] - p2[0]
    val dy = p1[1] - p2[1]
    val dz = p1[2] - p2[2]
    return sqrt((dx * dx + dy * dy + dz * dz).toDouble()).toFloat() * 100f
}
