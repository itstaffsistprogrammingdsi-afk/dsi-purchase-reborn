package id.co.dermasembilan.purchase.measure

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.os.Build
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import com.google.ar.core.ArCoreApk
import id.co.dermasembilan.purchase.BuildConfig

@CapacitorPlugin(
    name = "DsiMeasure",
    permissions = [
        Permission(alias = "camera", strings = [Manifest.permission.CAMERA])
    ]
)
class DsiMeasurePlugin : Plugin() {
    @PluginMethod
    fun isSupported(call: PluginCall) {
        val availability = try {
            ArCoreApk.getInstance().checkAvailability(context)
        } catch (error: Exception) {
            call.resolve(
                JSObject()
                    .put("supported", false)
                    .put("installed", false)
                    .put("reason", error.message ?: "ARCore tidak dapat diperiksa")
            )
            return
        }

        val supported = when (availability) {
            ArCoreApk.Availability.SUPPORTED_INSTALLED,
            ArCoreApk.Availability.SUPPORTED_NOT_INSTALLED,
            ArCoreApk.Availability.SUPPORTED_APK_TOO_OLD -> true
            else -> false
        }
        val reason = when (availability) {
            ArCoreApk.Availability.SUPPORTED_INSTALLED -> "ARCore siap dipakai"
            ArCoreApk.Availability.SUPPORTED_NOT_INSTALLED ->
                "ARCore belum terpasang; aplikasi akan membuka Google Play untuk memasangnya"
            ArCoreApk.Availability.SUPPORTED_APK_TOO_OLD ->
                "Versi ARCore terlalu lama dan perlu diperbarui"
            ArCoreApk.Availability.UNSUPPORTED_DEVICE_NOT_CAPABLE ->
                "HP ini tidak mendukung ARCore"
            ArCoreApk.Availability.UNKNOWN_CHECKING -> "Sedang memeriksa dukungan ARCore"
            ArCoreApk.Availability.UNKNOWN_TIMED_OUT ->
                "Pemeriksaan ARCore timeout; coba lagi saat internet tersedia"
            else -> "ARCore tidak tersedia"
        }

        call.resolve(
            JSObject()
                .put("supported", supported)
                .put("installed", availability == ArCoreApk.Availability.SUPPORTED_INSTALLED)
                .put("reason", reason)
                .put("device", "${Build.MANUFACTURER} ${Build.MODEL}")
        )
    }

    @PluginMethod
    fun getAppVersion(call: PluginCall) {
        call.resolve(
            JSObject()
                .put("version", BuildConfig.VERSION_NAME)
                .put("build", BuildConfig.VERSION_CODE)
        )
    }

    @PluginMethod
    fun measure(call: PluginCall) {
        if (getPermissionState("camera") != PermissionState.GRANTED) {
            requestPermissionForAlias("camera", call, "cameraPermissionCallback")
            return
        }
        launchMeasure(call)
    }

    @PermissionCallback
    private fun cameraPermissionCallback(call: PluginCall) {
        if (getPermissionState("camera") == PermissionState.GRANTED) {
            launchMeasure(call)
        } else {
            call.reject("Izin kamera ditolak. Aktifkan izin kamera di pengaturan aplikasi.", "CAMERA_PERMISSION_DENIED")
        }
    }

    private fun launchMeasure(call: PluginCall) {
        val intent = Intent(context, MeasureActivity::class.java)
        startActivityForResult(call, intent, "measureResult")
    }

    @ActivityCallback
    private fun measureResult(call: PluginCall, result: ActivityResult) {
        val data = result.data
        if (result.resultCode != Activity.RESULT_OK || data == null) {
            val message = data?.getStringExtra("error") ?: "Pengukuran dibatalkan"
            call.reject(message, "CANCELLED")
            return
        }

        val payload = JSObject()
            .put("lengthCm", data.getDoubleExtra("lengthCm", 0.0))
            .put("widthCm", data.getDoubleExtra("widthCm", 0.0))
            .put("heightCm", data.getDoubleExtra("heightCm", 0.0))
            .put("accuracyCm", data.getDoubleExtra("accuracyCm", 1.0))
            .put("method", "arcore")
            .put("measuredAt", data.getStringExtra("measuredAt"))
            .put("device", data.getStringExtra("device"))
            .put("arcoreVersion", data.getStringExtra("arcoreVersion"))
        call.resolve(payload)
    }
}
