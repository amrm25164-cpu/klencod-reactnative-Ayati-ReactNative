package com.ayati.quranvideo

import android.content.ContentValues
import android.graphics.*
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import com.arthenica.ffmpegkit.FFmpegKit
import com.arthenica.ffmpegkit.ReturnCode
import com.facebook.react.bridge.*
import org.json.JSONObject
import java.io.File
import java.util.concurrent.Executors
import kotlin.math.*

/**
 * React Native NativeModule wrapping real FFmpegKit (`dev.ffmpegkit-maintained:ffmpeg-kit-full:8.1.9`)
 * and native Android HarfBuzz/Skia Arabic text rendering (zero WebView / .mjs issues).
 */
class AyatiExporterModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val executor = Executors.newSingleThreadExecutor()

    override fun getName(): String = "AyatiExporter"

    @ReactMethod
    fun getAudioDurationMs(filePath: String, promise: Promise) {
        executor.execute {
            val retriever = MediaMetadataRetriever()
            try {
                retriever.setDataSource(filePath)
                val dur = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)
                    ?.toLongOrNull() ?: 0L
                promise.resolve(dur.toDouble())
            } catch (e: Exception) {
                promise.resolve(0.0)
            } finally {
                runCatching { retriever.release() }
            }
        }
    }

    @ReactMethod
    fun listLibraryVideos(promise: Promise) {
        executor.execute {
            try {
                val dir = File(reactContext.filesDir, "exports").apply { mkdirs() }
                val files = dir.listFiles { f -> f.isFile && f.extension.equals("mp4", true) }
                    ?.sortedByDescending { it.lastModified() } ?: emptyList()
                val arr = Arguments.createArray()
                files.forEach { file ->
                    val map = Arguments.createMap().apply {
                        putString("fileName", file.name)
                        putString("filePath", file.absolutePath)
                        putDouble("sizeBytes", file.length().toDouble())
                        putDouble("createdAtMs", file.lastModified().toDouble())
                        putDouble("durationMs", readDuration(file.absolutePath).toDouble())
                    }
                    arr.pushMap(map)
                }
                promise.resolve(arr)
            } catch (e: Exception) {
                promise.reject("LIB_ERR", e.message, e)
            }
        }
    }

    @ReactMethod
    fun deleteLibraryVideo(filePath: String, promise: Promise) {
        executor.execute {
            promise.resolve(runCatching { File(filePath).delete() }.getOrDefault(false))
        }
    }

    @ReactMethod
    fun exportVideo(payloadJson: String, promise: Promise) {
        executor.execute {
            val workDir = File(reactContext.cacheDir, "rn_export_${System.currentTimeMillis()}").apply { mkdirs() }
            try {
                val root = JSONObject(payloadJson)
                val ayahs = root.getJSONArray("ayahs")
                val surahNameAr = root.optString("surahNameAr", "")
                val settings = root.getJSONObject("settings")

                val resId = settings.optString("resolutionId", "1080")
                val ratioId = settings.optString("aspectRatioId", "9:16")
                val (w, h) = computeDims(ratioId, resId, settings.optInt("customWidthPx", 1080), settings.optInt("customHeightPx", 1920))
                val fps = if (settings.optInt("fps", 30) >= 60) 60 else 30
                val qualityId = settings.optString("qualityId", "medium")
                val bitrate = when (qualityId) { "high" -> "6500k"; "light" -> "2200k"; else -> "4000k" }
                val exportWithoutAudio = settings.optBoolean("exportWithoutAudio", false)
                val baseName = settings.optString("lastFileName", "ayati_video")
                    .replace(Regex("[^\\p{L}\\p{N}_-]+"), "_").ifBlank { "ayati_video" }

                val exportsDir = File(reactContext.filesDir, "exports").apply { mkdirs() }
                val outputFile = File(exportsDir, "${baseName}_${System.currentTimeMillis()}.mp4")

                val bgType = settings.optString("backgroundTypeId", "artwork")
                val useVideoBg = bgType == "imported_video" && !settings.isNull("importedMediaUri")

                val pngEntries = mutableListOf<Pair<File, Long>>()
                val audioPaths = mutableListOf<String>()
                var totalMs = 0L

                for (i in 0 until ayahs.length()) {
                    val a = ayahs.getJSONObject(i)
                    val text = a.getString("textUthmani")
                    val num = a.getInt("ayahNumber")
                    val tafsir = if (a.isNull("tafsirText")) null else a.optString("tafsirText")
                    val durMs = a.optLong("durationMs", 4000L).let { if (it > 0L) it else 4000L }
                    val audioPath = if (a.isNull("audioPath")) null else a.optString("audioPath")

                    val bmp = renderAyahBitmap(w, h, text, num, tafsir, surahNameAr, settings, useVideoBg)
                    val png = File(workDir, "frame_${i.toString().padStart(4, '0')}.png")
                    png.outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
                    bmp.recycle()

                    pngEntries.add(png to durMs)
                    if (!exportWithoutAudio && !audioPath.isNullOrBlank()) audioPaths.add(audioPath)
                    totalMs += durMs
                    Thread.yield() // Yield once per frame so JS/UI preview keeps running at 60Hz
                }

                val vConcat = File(workDir, "v.txt")
                vConcat.bufferedWriter().use { bw ->
                    pngEntries.forEach { (f, d) ->
                        bw.write("file '${f.absolutePath.replace("'", "'\\''")}'\n")
                        bw.write("duration ${"%.6f".format(d / 1000.0)}\n")
                    }
                    bw.write("file '${pngEntries.last().first.absolutePath.replace("'", "'\\''")}'\n")
                }

                val aConcat = if (!exportWithoutAudio && audioPaths.isNotEmpty()) {
                    File(workDir, "a.txt").also { af ->
                        af.bufferedWriter().use { bw ->
                            audioPaths.forEach { p -> bw.write("file '${p.replace("'", "'\\''")}'\n") }
                        }
                    }
                } else null

                val bgVideoFile = if (useVideoBg) {
                    val uri = Uri.parse(settings.getString("importedMediaUri"))
                    File(workDir, "bg.mp4").also { dest ->
                        reactContext.contentResolver.openInputStream(uri)?.use { inp ->
                            dest.outputStream().use { out -> inp.copyTo(out) }
                        }
                    }
                } else null

                val durSec = "%.3f".format(totalMs / 1000.0)
                var ok = false
                var lastLog = ""

                for (encoder in listOf("h264_mediacodec", "libopenh264", "mpeg4")) {
                    if (outputFile.exists()) outputFile.delete()
                    val sb = StringBuilder("-y ")
                    if (bgVideoFile != null && bgVideoFile.exists()) {
                        sb.append("-stream_loop -1 -i \"${bgVideoFile.absolutePath}\" -f concat -safe 0 -i \"${vConcat.absolutePath}\" ")
                        if (aConcat != null) sb.append("-f concat -safe 0 -i \"${aConcat.absolutePath}\" ")
                        sb.append("-filter_complex \"[0:v]scale=$w:$h:force_original_aspect_ratio=increase,crop=$w:$h,eq=brightness=-0.18[bg];[bg][1:v]overlay=0:0[v]\" -map \"[v]\" ")
                        if (aConcat != null) sb.append("-map 2:a ")
                    } else {
                        sb.append("-f concat -safe 0 -i \"${vConcat.absolutePath}\" ")
                        if (aConcat != null) sb.append("-f concat -safe 0 -i \"${aConcat.absolutePath}\" ")
                    }
                    sb.append("-t $durSec -r $fps -c:v $encoder -b:v $bitrate -pix_fmt yuv420p ")
                    if (aConcat != null) sb.append("-c:a aac -b:a 128k -ar 44100 -shortest ") else sb.append("-an ")
                    sb.append("-movflags +faststart \"${outputFile.absolutePath}\"")

                    val session = FFmpegKit.execute(sb.toString())
                    lastLog = session.output ?: ""
                    if (ReturnCode.isSuccess(session.returnCode) && outputFile.exists() && outputFile.length() > 2048L) {
                        ok = true
                        break
                    }
                }

                if (!ok) {
                    promise.reject("FFMPEG_FAIL", "فشل التصدير عبر FFmpeg على هذا الجهاز. جرب دقة 720p. (${lastLog.takeLast(300)})")
                    return@execute
                }

                val galleryUri = saveToMediaStore(outputFile, "$baseName.mp4")
                val res = Arguments.createMap().apply {
                    putString("outputPath", outputFile.absolutePath)
                    if (galleryUri != null) putString("galleryUri", galleryUri.toString())
                }
                promise.resolve(res)
            } catch (e: Exception) {
                promise.reject("EXPORT_ERR", e.message ?: "خطأ غير متوقع أثناء التصدير", e)
            } finally {
                runCatching { workDir.deleteRecursively() }
            }
        }
    }

    private fun renderAyahBitmap(
        w: Int, h: Int, text: String, num: Int, tafsir: String?,
        surahName: String, settings: JSONObject, transparent: Boolean
    ): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        if (!transparent) {
            val bgColor = runCatching { Color.parseColor(settings.optString("backgroundColorHex", "#06130E")) }.getOrDefault(Color.parseColor("#06130E"))
            c.drawColor(bgColor)
        } else {
            c.drawColor(Color.TRANSPARENT)
        }
        val scale = min(w, h) / 360f
        val pad = (w * 0.1f).toInt()
        val cw = (w - pad * 2).coerceAtLeast(100)
        val fontColor = runCatching { Color.parseColor(settings.optString("textColorHex", "#F4F7F5")) }.getOrDefault(Color.WHITE)
        val goldColor = runCatching { Color.parseColor(settings.optString("tafsirColorHex", "#D4AF37")) }.getOrDefault(Color.YELLOW)

        val hp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = goldColor; textAlign = Paint.Align.CENTER; textSize = 14f * scale
        }
        c.drawText("سُورَةُ $surahName", w / 2f, h * 0.12f, hp)

        val paint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = fontColor; textSize = settings.optDouble("fontSizeSp", 42.0).toFloat() * scale * 0.62f
            typeface = Typeface.SERIF
        }
        val display = if (settings.optString("numberStyleId") == "brackets") "$text  ﴿$num﴾" else text
        val layout = StaticLayout.Builder.obtain(display, 0, display.length, paint, cw)
            .setAlignment(Layout.Alignment.ALIGN_CENTER).setLineSpacing(6f * scale, 1.38f).build()

        val y = (h * settings.optDouble("verticalPosition", 0.48).toFloat() - layout.height / 2f)
            .coerceIn(h * 0.15f, h - layout.height - h * 0.1f)
        c.save(); c.translate(pad.toFloat(), y); layout.draw(c); c.restore()

        if (!tafsir.isNullOrBlank() && settings.optString("tafsirSourceId") != "none") {
            val tp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = goldColor; textSize = 13f * scale; typeface = Typeface.SERIF
            }
            val tl = StaticLayout.Builder.obtain(tafsir, 0, tafsir.length, tp, cw)
                .setAlignment(Layout.Alignment.ALIGN_CENTER).build()
            c.save(); c.translate(pad.toFloat(), y + layout.height + 24f * scale); tl.draw(c); c.restore()
        }
        return bmp
    }

    private fun computeDims(ratioId: String, resId: String, customW: Int, customH: Int): Pair<Int, Int> {
        if (ratioId == "custom") return (if (customW % 2 == 0) customW else customW + 1) to (if (customH % 2 == 0) customH else customH + 1)
        val s = when (resId) { "720" -> 720; "1440" -> 1440; else -> 1080 }
        val (wr, hr) = when (ratioId) { "16:9" -> 16 to 9; "1:1" -> 1 to 1; "4:5" -> 4 to 5; else -> 9 to 16 }
        val (rw, rh) = if (wr <= hr) s to (s * hr / wr) else (s * wr / hr) to s
        return (if (rw % 2 == 0) rw else rw + 1) to (if (rh % 2 == 0) rh else rh + 1)
    }

    private fun readDuration(path: String): Long {
        val r = MediaMetadataRetriever()
        return try { r.setDataSource(path); r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L }
        catch (_: Exception) { 0L } finally { runCatching { r.release() } }
    }

    private fun saveToMediaStore(file: File, name: String): Uri? {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return null
        val values = ContentValues().apply {
            put(MediaStore.Video.Media.DISPLAY_NAME, name)
            put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
            put(MediaStore.Video.Media.RELATIVE_PATH, "${Environment.DIRECTORY_MOVIES}/Ayati")
            put(MediaStore.Video.Media.IS_PENDING, 1)
        }
        val uri = reactContext.contentResolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values) ?: return null
        reactContext.contentResolver.openOutputStream(uri)?.use { out -> file.inputStream().use { it.copyTo(out) } }
        values.clear(); values.put(MediaStore.Video.Media.IS_PENDING, 0)
        reactContext.contentResolver.update(uri, values, null, null)
        return uri
    }
}
