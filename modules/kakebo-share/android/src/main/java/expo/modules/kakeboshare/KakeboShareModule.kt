package expo.modules.kakeboshare

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.OpenableColumns
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.nio.charset.Charset

// Rep fitxers compartits amb Kakebo (Compartir → Kakebo, o «Obre amb»)
// i en retorna el text perquè l'app l'importi.
class KakeboShareModule : Module() {
  private var pending: Intent? = null

  override fun definition() = ModuleDefinition {
    Name("KakeboShare")

    Events("onSharedFile")

    OnNewIntent { intent ->
      if (isFileIntent(intent)) {
        pending = intent
        sendEvent("onSharedFile", mapOf("pending" to true))
      }
    }

    Function("takeSharedFile") {
      take()
    }
  }

  private fun isFileIntent(intent: Intent?): Boolean {
    if (intent == null) return false
    return when (intent.action) {
      Intent.ACTION_SEND -> streamOf(intent) != null || !intent.getStringExtra(Intent.EXTRA_TEXT).isNullOrBlank()
      Intent.ACTION_VIEW -> intent.data != null && intent.data?.scheme != "kakebo"
      else -> false
    }
  }

  private fun streamOf(intent: Intent): Uri? =
    if (Build.VERSION.SDK_INT >= 33) {
      intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
    } else {
      @Suppress("DEPRECATION")
      intent.getParcelableExtra(Intent.EXTRA_STREAM)
    }

  private fun take(): Map<String, String>? {
    val activity = appContext.currentActivity
    val fromActivity = activity?.intent?.takeIf { isFileIntent(it) }
    val intent = pending ?: fromActivity ?: return null
    pending = null
    // Marca la intent com a llegida perquè no es torni a importar
    fromActivity?.let {
      it.action = Intent.ACTION_MAIN
      it.removeExtra(Intent.EXTRA_STREAM)
      it.removeExtra(Intent.EXTRA_TEXT)
      it.data = null
    }

    val uri = if (intent.action == Intent.ACTION_VIEW) intent.data else streamOf(intent)
    if (uri == null) {
      val text = intent.getStringExtra(Intent.EXTRA_TEXT) ?: return null
      return mapOf("name" to "text", "text" to text)
    }
    val resolver = appContext.reactContext?.contentResolver ?: return mapOf("error" to "no-context")
    return try {
      val bytes = resolver.openInputStream(uri)?.use { input ->
        val buf = input.readBytes()
        if (buf.size > 5 * 1024 * 1024) null else buf
      } ?: return mapOf("error" to "massa-gran")
      var text = String(bytes, Charsets.UTF_8)
      if (text.contains('�')) text = String(bytes, Charset.forName("windows-1252"))
      mapOf("name" to (displayName(uri) ?: uri.lastPathSegment ?: "fitxer"), "text" to text)
    } catch (e: Exception) {
      mapOf("error" to (e.message ?: "lectura"))
    }
  }

  private fun displayName(uri: Uri): String? = try {
    appContext.reactContext?.contentResolver?.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
      if (c.moveToFirst()) c.getString(0) else null
    }
  } catch (e: Exception) {
    null
  }
}
