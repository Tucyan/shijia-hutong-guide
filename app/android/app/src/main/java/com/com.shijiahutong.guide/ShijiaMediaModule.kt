package com.shijiahutong.guide

import android.Manifest
import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.media.ExifInterface
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.view.View
import android.webkit.MimeTypeMap
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.modules.core.PermissionAwareActivity
import com.facebook.react.modules.core.PermissionListener
import com.facebook.react.uimanager.UIManagerHelper
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.util.UUID
import java.util.concurrent.Executors
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * 原生媒体与导出模块（零第三方 npm/Maven 依赖）
 * - 真实拍照（CAMERA 动态权限 + FileProvider）
 * - 真实相册选图（ACTION_GET_CONTENT，适配 Android 10–15 分区存储）
 * - 图片复制至 App 私有沙盒 filesDir/user-photos/
 * - 视图截图导出（MediaStore 保存至相册 / FileProvider 系统分享）
 * - 剪贴板文本复制
 */
class ShijiaMediaModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext),
  ActivityEventListener,
  PermissionListener {

  private val ioExecutor = Executors.newSingleThreadExecutor()

  private var pendingCameraPromise: Promise? = null
  private var pendingCameraFile: File? = null
  private var pendingAlbumPromise: Promise? = null
  private var pendingPermissionPromise: Promise? = null
  private var pendingSaveBitmap: Pair<Bitmap, String>? = null
  private var pendingSavePromise: Promise? = null

  init {
    reactContext.addActivityEventListener(this)
  }

  override fun getName(): String = "ShijiaMedia"

  private fun authority(): String = "${reactApplicationContext.packageName}.fileprovider"

  private fun sandboxDir(): File {
    val dir = File(reactApplicationContext.filesDir, "user-photos")
    if (!dir.exists()) dir.mkdirs()
    return dir
  }

  private fun cameraCacheDir(): File {
    val dir = File(reactApplicationContext.cacheDir, "camera")
    if (!dir.exists()) dir.mkdirs()
    return dir
  }

  private fun exportCacheDir(): File {
    val dir = File(reactApplicationContext.cacheDir, "exports")
    if (!dir.exists()) dir.mkdirs()
    return dir
  }

  private fun sanitizeFileName(raw: String, fallback: String): String {
    val cleaned = raw.replace(Regex("[^a-zA-Z0-9._-]"), "_").trim('_')
    return if (cleaned.isEmpty()) fallback else cleaned.take(64)
  }

  private fun guessExtension(uri: Uri): String {
    val mime = reactApplicationContext.contentResolver.getType(uri)
    val extFromMime = mime?.let { MimeTypeMap.getSingleton().getExtensionFromMimeType(it) }
    if (!extFromMime.isNullOrBlank()) return extFromMime.lowercase()
    val path = uri.lastPathSegment ?: ""
    val dot = path.lastIndexOf('.')
    if (dot >= 0 && dot < path.length - 1) {
      val ext = path.substring(dot + 1).lowercase()
      if (ext in listOf("jpg", "jpeg", "png", "webp", "heic")) return ext
    }
    return "jpg"
  }

  private fun buildAssetMap(file: File, mimeType: String) = Arguments.createMap().apply {
    val opts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(file.absolutePath, opts)
    putString("uri", Uri.fromFile(file).toString())
    putString("filePath", file.absolutePath)
    putString("mimeType", mimeType)
    putDouble("sizeBytes", file.length().toDouble())
    if (opts.outWidth > 0 && opts.outHeight > 0) {
      putInt("width", opts.outWidth)
      putInt("height", opts.outHeight)
    }
  }

  private fun copyUriToSandbox(sourceUri: Uri, prefix: String): File {
    val safePrefix = sanitizeFileName(prefix, "photo")
    val ext = guessExtension(sourceUri)
    val dest = File(sandboxDir(), "${safePrefix}_${UUID.randomUUID()}.$ext")
    val input: InputStream = if (sourceUri.scheme == "file" && sourceUri.path != null) {
      File(sourceUri.path!!).inputStream()
    } else {
      reactApplicationContext.contentResolver.openInputStream(sourceUri)
        ?: throw IllegalStateException("无法读取所选图片内容")
    }
    input.use { src ->
      FileOutputStream(dest).use { dst ->
        src.copyTo(dst)
      }
    }
    return dest
  }

  @ReactMethod
  fun capturePhoto(promise: Promise) {
    if (pendingCameraPromise != null || pendingPermissionPromise != null) {
      promise.reject("CAMERA_BUSY", "相机操作正在进行中")
      return
    }
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "当前无可用 Activity，无法打开相机")
      return
    }
    val granted = ContextCompat.checkSelfPermission(
      reactApplicationContext,
      Manifest.permission.CAMERA
    ) == PackageManager.PERMISSION_GRANTED

    if (!granted) {
      if (activity is PermissionAwareActivity) {
        pendingPermissionPromise = promise
        try {
          activity.requestPermissions(arrayOf(Manifest.permission.CAMERA), REQ_CAMERA_PERMISSION, this)
        } catch (e: Exception) {
          pendingPermissionPromise = null
          promise.reject("CAMERA_PERMISSION_ERROR", e.message, e)
        }
      } else {
        promise.reject("CAMERA_PERMISSION_DENIED", "未获得相机权限")
      }
      return
    }
    launchCameraIntent(activity, promise)
  }

  private fun launchCameraIntent(activity: Activity, promise: Promise) {
    try {
      val tmpFile = File(cameraCacheDir(), "capture_${System.currentTimeMillis()}.jpg")
      val photoUri = FileProvider.getUriForFile(reactApplicationContext, authority(), tmpFile)
      val intent = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
        putExtra(MediaStore.EXTRA_OUTPUT, photoUri)
        addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      if (intent.resolveActivity(reactApplicationContext.packageManager) == null) {
        tmpFile.delete()
        promise.reject("CAMERA_UNAVAILABLE", "当前设备或模拟器没有可用相机应用")
        return
      }
      pendingCameraFile = tmpFile
      pendingCameraPromise = promise
      activity.startActivityForResult(intent, REQ_CAPTURE_PHOTO)
    } catch (e: Exception) {
      pendingCameraFile?.delete()
      pendingCameraFile = null
      pendingCameraPromise = null
      promise.reject("CAMERA_LAUNCH_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun pickFromAlbum(promise: Promise) {
    if (pendingAlbumPromise != null) {
      promise.reject("ALBUM_BUSY", "相册选择正在进行中")
      return
    }
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "当前无可用 Activity，无法打开相册")
      return
    }
    try {
      val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
        addCategory(Intent.CATEGORY_OPENABLE)
        type = "image/*"
        putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("image/jpeg", "image/png", "image/webp"))
      }
      val chooser = Intent.createChooser(intent, "选择图片")
      pendingAlbumPromise = promise
      activity.startActivityForResult(chooser, REQ_PICK_ALBUM)
    } catch (e: Exception) {
      pendingAlbumPromise = null
      promise.reject("ALBUM_LAUNCH_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun saveToSandbox(sourceUri: String, prefix: String?, promise: Promise) {
    ioExecutor.execute {
      try {
        val uri = Uri.parse(sourceUri)
        val dest = copyUriToSandbox(uri, prefix ?: "media")
        val mime = when (dest.extension.lowercase()) {
          "png" -> "image/png"
          "webp" -> "image/webp"
          else -> "image/jpeg"
        }
        promise.resolve(buildAssetMap(dest, mime))
      } catch (e: Exception) {
        promise.reject("SANDBOX_COPY_ERROR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun saveBase64ImageToSandbox(dataUrl: String, prefix: String?, promise: Promise) {
    ioExecutor.execute {
      try {
        if (dataUrl.isBlank()) {
          promise.reject("INVALID_IMAGE_DATA", "图像数据为空")
          return@execute
        }
        if (dataUrl.length > MAX_DATA_URL_CHARS) {
          promise.reject("IMAGE_TOO_LARGE", "图像数据超出安全上限")
          return@execute
        }
        val match = DATA_URL_REGEX.matchEntire(dataUrl)
        if (match == null) {
          promise.reject("INVALID_IMAGE_FORMAT", "仅支持 jpeg/png/webp Base64 图像")
          return@execute
        }
        val rawSubType = match.groupValues[1].lowercase()
        val ext = if (rawSubType == "jpeg" || rawSubType == "jpg") "jpg" else rawSubType
        val mime = if (ext == "jpg") "image/jpeg" else "image/$ext"
        val cleanBase64 = match.groupValues[2].replace(Regex("\\s+"), "")
        val bytes = Base64.decode(cleanBase64, Base64.DEFAULT)
        if (bytes.isEmpty() || bytes.size > MAX_DECODED_IMAGE_BYTES) {
          promise.reject("IMAGE_TOO_LARGE", "解码后图像字节大小无效或超限")
          return@execute
        }
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
          promise.reject("INVALID_IMAGE_CONTENT", "图像内容无法解析")
          return@execute
        }
        val safePrefix = sanitizeFileName(prefix ?: "voxel", "voxel")
        val dest = File(sandboxDir(), "${safePrefix}_${UUID.randomUUID()}.$ext")
        FileOutputStream(dest).use { out ->
          out.write(bytes)
          out.fd.sync()
        }
        promise.resolve(buildAssetMap(dest, mime))
      } catch (e: Exception) {
        promise.reject("SANDBOX_BASE64_ERROR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun deleteFromSandbox(uriString: String, promise: Promise) {
    ioExecutor.execute {
      try {
        val uri = Uri.parse(uriString)
        val targetPath = if (uri.scheme == "file") uri.path else uriString
        if (targetPath.isNullOrBlank()) {
          promise.resolve(false)
          return@execute
        }
        val rootDir = sandboxDir().canonicalFile
        val targetFile = File(targetPath).canonicalFile
        val insideSandbox = targetFile.path.startsWith(rootDir.path + File.separator)
        if (!insideSandbox) {
          promise.reject("SANDBOX_DELETE_FORBIDDEN", "仅允许删除 App 私有目录内的图片")
          return@execute
        }
        val deleted = if (targetFile.exists()) targetFile.delete() else false
        promise.resolve(deleted)
      } catch (e: Exception) {
        promise.reject("SANDBOX_DELETE_ERROR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun copyText(text: String, promise: Promise) {
    UiThreadUtil.runOnUiThread {
      try {
        val cm = reactApplicationContext.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(ClipData.newPlainText("ShijiaHutong", text))
        promise.resolve(true)
      } catch (e: Exception) {
        promise.reject("CLIPBOARD_ERROR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun captureAndExportView(viewTag: Int, action: String, fileName: String?, promise: Promise) {
    UiThreadUtil.runOnUiThread {
      try {
        val uiManager = UIManagerHelper.getUIManagerForReactTag(reactApplicationContext, viewTag)
        val view: View? = uiManager?.resolveView(viewTag)
        if (view == null) {
          promise.reject("VIEW_NOT_FOUND", "未找到待导出的卡片视图")
          return@runOnUiThread
        }
        if (view.width <= 0 || view.height <= 0) {
          promise.reject("VIEW_EMPTY", "卡片视图尚未完成布局")
          return@runOnUiThread
        }

        val maxWidth = 1080f
        val maxHeight = 2160f
        val targetScale = min(
          maxWidth / view.width.toFloat(),
          maxHeight / view.height.toFloat()
        ).coerceIn(1f, 3f)
        val bmpW = (view.width * targetScale).roundToInt().coerceAtLeast(1)
        val bmpH = (view.height * targetScale).roundToInt().coerceAtLeast(1)
        val bitmap = Bitmap.createBitmap(bmpW, bmpH, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        canvas.drawColor(Color.parseColor("#FAF7ED"))
        canvas.scale(targetScale, targetScale)
        view.draw(canvas)

        val safeName = sanitizeFileName(
          fileName ?: "shijia-card-${System.currentTimeMillis()}",
          "shijia-card"
        )
        val pngName = if (safeName.endsWith(".png")) safeName else "$safeName.png"

        if (action == "save") {
          handleSaveBitmap(bitmap, pngName, promise)
        } else {
          handleShareBitmap(bitmap, pngName, promise)
        }
      } catch (e: Exception) {
        promise.reject("EXPORT_CAPTURE_ERROR", e.message, e)
      }
    }
  }

  private fun handleSaveBitmap(bitmap: Bitmap, pngName: String, promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      if (pendingSavePromise != null || pendingSaveBitmap != null) {
        bitmap.recycle()
        promise.reject("SAVE_BUSY", "保存操作正在进行中")
        return
      }
      val granted = ContextCompat.checkSelfPermission(
        reactApplicationContext,
        Manifest.permission.WRITE_EXTERNAL_STORAGE
      ) == PackageManager.PERMISSION_GRANTED
      if (!granted) {
        val activity = reactApplicationContext.currentActivity
        if (activity is PermissionAwareActivity) {
          pendingSaveBitmap = Pair(bitmap, pngName)
          pendingSavePromise = promise
          try {
            activity.requestPermissions(
              arrayOf(Manifest.permission.WRITE_EXTERNAL_STORAGE),
              REQ_STORAGE_PERMISSION,
              this
            )
          } catch (e: Exception) {
            pendingSaveBitmap = null
            pendingSavePromise = null
            bitmap.recycle()
            promise.reject("STORAGE_PERMISSION_ERROR", e.message, e)
          }
          return
        }
        bitmap.recycle()
        promise.reject("STORAGE_PERMISSION_DENIED", "未获得存储权限，无法保存至相册")
        return
      }
    }
    writeBitmapToGallery(bitmap, pngName, promise)
  }

  private fun writeBitmapToGallery(bitmap: Bitmap, pngName: String, promise: Promise) {
    ioExecutor.execute {
      try {
        val width = bitmap.width
        val height = bitmap.height
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          val values = ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, pngName)
            put(MediaStore.Images.Media.MIME_TYPE, "image/png")
            put(
              MediaStore.Images.Media.RELATIVE_PATH,
              "${Environment.DIRECTORY_PICTURES}/ShijiaHutong"
            )
            put(MediaStore.Images.Media.IS_PENDING, 1)
          }
          val resolver = reactApplicationContext.contentResolver
          val uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
            ?: throw IllegalStateException("无法创建相册图片条目")
          try {
            resolver.openOutputStream(uri)?.use { out ->
              if (!bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)) {
                throw IllegalStateException("PNG 编码失败")
              }
            } ?: throw IllegalStateException("无法写入相册输出流")
            values.clear()
            values.put(MediaStore.Images.Media.IS_PENDING, 0)
            resolver.update(uri, values, null, null)
          } catch (inner: Exception) {
            try {
              resolver.delete(uri, null, null)
            } catch (_: Exception) {
              // ignore cleanup failure
            }
            throw inner
          }
          bitmap.recycle()
          val res = Arguments.createMap().apply {
            putString("uri", uri.toString())
            putString("action", "save")
            putInt("width", width)
            putInt("height", height)
          }
          promise.resolve(res)
        } else {
          @Suppress("DEPRECATION")
          val picturesDir = File(
            Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES),
            "ShijiaHutong"
          )
          if (!picturesDir.exists() && !picturesDir.mkdirs()) {
            throw IllegalStateException("无法创建相册目录")
          }
          val baseName = pngName.removeSuffix(".png")
          var dest = File(picturesDir, pngName)
          var suffix = 1
          while (!dest.createNewFile()) {
            dest = File(picturesDir, "${baseName}_$suffix.png")
            suffix++
          }
          try {
            FileOutputStream(dest).use { out ->
              if (!bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)) {
                throw IllegalStateException("PNG 编码失败")
              }
            }
          } catch (inner: Exception) {
            dest.delete()
            throw inner
          }
          bitmap.recycle()
          val fileUri = Uri.fromFile(dest)
          android.media.MediaScannerConnection.scanFile(
            reactApplicationContext, arrayOf(dest.absolutePath), arrayOf("image/png"), null
          )
          val res = Arguments.createMap().apply {
            putString("uri", fileUri.toString())
            putString("filePath", dest.absolutePath)
            putString("action", "save")
            putInt("width", width)
            putInt("height", height)
          }
          promise.resolve(res)
        }
      } catch (e: Exception) {
        bitmap.recycle()
        promise.reject("EXPORT_SAVE_ERROR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun sharePhoto(uri: String, watermarked: Boolean, promise: Promise) {
    ioExecutor.execute {
      try {
        val source = Uri.parse(uri)
        require(source.scheme == "file") { "仅支持分享本地照片" }
        val file = File(requireNotNull(source.path)).canonicalFile
        require(file.parentFile == sandboxDir().canonicalFile && file.isFile) { "手记照片不可用" }
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.path, bounds)
        val mime = bounds.outMimeType
        require(mime != null && mime.startsWith("image/") && bounds.outWidth > 0 && bounds.outHeight > 0) {
          "无法识别手记照片"
        }
        if (watermarked) {
          val bitmap = watermarkPhoto(file, bounds)
          handleShareBitmap(bitmap, "shijia-photo-${UUID.randomUUID()}.png", promise)
        } else {
          shareImageFile(file, mime, bounds.outWidth, bounds.outHeight, promise)
        }
      } catch (e: Exception) {
        promise.reject("PHOTO_SHARE_ERROR", e.message, e)
      }
    }
  }

  private fun watermarkPhoto(file: File, bounds: BitmapFactory.Options): Bitmap {
    val orientation = runCatching {
      ExifInterface(file.path).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1)
    }.getOrDefault(1)
    val transform = Matrix().apply {
      when (orientation) {
        ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> setScale(-1f, 1f)
        ExifInterface.ORIENTATION_ROTATE_180 -> setRotate(180f)
        ExifInterface.ORIENTATION_FLIP_VERTICAL -> setScale(1f, -1f)
        ExifInterface.ORIENTATION_TRANSPOSE -> { setRotate(90f); postScale(-1f, 1f) }
        ExifInterface.ORIENTATION_ROTATE_90 -> setRotate(90f)
        ExifInterface.ORIENTATION_TRANSVERSE -> { setRotate(-90f); postScale(-1f, 1f) }
        ExifInterface.ORIENTATION_ROTATE_270 -> setRotate(-90f)
      }
    }
    val options = BitmapFactory.Options().apply {
      inMutable = true
      inSampleSize = 1
      while (maxOf(bounds.outWidth, bounds.outHeight) / inSampleSize > 2048) {
        inSampleSize *= 2
      }
    }
    val source = BitmapFactory.decodeFile(file.path, options) ?: error("无法读取手记照片")
    val photo = Bitmap.createBitmap(source, 0, 0, source.width, source.height, transform, true)
    if (photo !== source) source.recycle()
    val size = min(photo.width, photo.height) * 0.046f
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      textSize = size
      textAlign = Paint.Align.RIGHT
      isFakeBoldText = true
      color = Color.WHITE
      setShadowLayer(size * 0.1f, 0f, size * 0.04f, Color.BLACK)
    }
    Canvas(photo).drawText("史家胡同", photo.width - size, photo.height - size, paint)
    return photo
  }

  private fun handleShareBitmap(bitmap: Bitmap, pngName: String, promise: Promise) {
    ioExecutor.execute {
      try {
        val width = bitmap.width
        val height = bitmap.height
        val exportFile = File(exportCacheDir(), pngName)
        FileOutputStream(exportFile).use { out ->
          if (!bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)) {
            throw IllegalStateException("PNG 编码失败")
          }
        }
        bitmap.recycle()
        shareImageFile(exportFile, "image/png", width, height, promise)
      } catch (e: Exception) {
        bitmap.recycle()
        promise.reject("EXPORT_SHARE_ERROR", e.message, e)
      }
    }
  }

  private fun shareImageFile(exportFile: File, mime: String, width: Int, height: Int, promise: Promise) {
    val shareUri = FileProvider.getUriForFile(reactApplicationContext, authority(), exportFile)
    UiThreadUtil.runOnUiThread {
      try {
        val sendIntent = Intent(Intent.ACTION_SEND).apply {
          type = mime
          clipData = ClipData.newRawUri("照片", shareUri)
          putExtra(Intent.EXTRA_STREAM, shareUri)
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        val chooser = Intent.createChooser(sendIntent, "分享图片").apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        val launchCtx = reactApplicationContext.currentActivity ?: reactApplicationContext
        launchCtx.startActivity(chooser)
        val res = Arguments.createMap().apply {
          putString("uri", Uri.fromFile(exportFile).toString())
          putString("filePath", exportFile.absolutePath)
          putString("action", "share")
          putInt("width", width)
          putInt("height", height)
        }
        promise.resolve(res)
      } catch (e: Exception) {
        promise.reject("EXPORT_SHARE_ERROR", e.message, e)
      }
    }
  }

  override fun onActivityResult(
    activity: Activity,
    requestCode: Int,
    resultCode: Int,
    data: Intent?
  ) {
    when (requestCode) {
      REQ_CAPTURE_PHOTO -> {
        val promise = pendingCameraPromise ?: return
        val tmpFile = pendingCameraFile
        pendingCameraPromise = null
        pendingCameraFile = null
        if (resultCode != Activity.RESULT_OK || tmpFile == null || !tmpFile.exists()) {
          tmpFile?.delete()
          promise.resolve(null)
          return
        }
        ioExecutor.execute {
          try {
            val dest = copyUriToSandbox(Uri.fromFile(tmpFile), "camera")
            tmpFile.delete()
            promise.resolve(buildAssetMap(dest, "image/jpeg"))
          } catch (e: Exception) {
            tmpFile.delete()
            promise.reject("CAMERA_SAVE_ERROR", e.message, e)
          }
        }
      }

      REQ_PICK_ALBUM -> {
        val promise = pendingAlbumPromise ?: return
        pendingAlbumPromise = null
        val pickedUri = data?.data
        if (resultCode != Activity.RESULT_OK || pickedUri == null) {
          promise.resolve(null)
          return
        }
        ioExecutor.execute {
          try {
            val dest = copyUriToSandbox(pickedUri, "album")
            val mime = reactApplicationContext.contentResolver.getType(pickedUri) ?: "image/jpeg"
            promise.resolve(buildAssetMap(dest, mime))
          } catch (e: Exception) {
            promise.reject("ALBUM_SAVE_ERROR", e.message, e)
          }
        }
      }
    }
  }

  override fun onNewIntent(intent: Intent) {
    // no-op
  }

  override fun onRequestPermissionsResult(
    requestCode: Int,
    permissions: Array<String>,
    grantResults: IntArray
  ): Boolean {
    when (requestCode) {
      REQ_CAMERA_PERMISSION -> {
        val promise = pendingPermissionPromise ?: return false
        pendingPermissionPromise = null
        val granted = grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED
        if (!granted) {
          promise.reject("CAMERA_PERMISSION_DENIED", "相机权限被拒绝，可改用相册选图或在系统设置开启")
          return true
        }
        val activity = reactApplicationContext.currentActivity
        if (activity == null) {
          promise.reject("NO_ACTIVITY", "当前无可用 Activity")
          return true
        }
        launchCameraIntent(activity, promise)
        return true
      }

      REQ_STORAGE_PERMISSION -> {
        val pair = pendingSaveBitmap ?: return false
        val promise = pendingSavePromise ?: return false
        pendingSaveBitmap = null
        pendingSavePromise = null
        val granted = grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED
        if (!granted) {
          pair.first.recycle()
          promise.reject("STORAGE_PERMISSION_DENIED", "存储权限被拒绝，无法保存至相册")
          return true
        }
        writeBitmapToGallery(pair.first, pair.second, promise)
        return true
      }
    }
    return false
  }

  override fun invalidate() {
    super.invalidate()
    reactApplicationContext.removeActivityEventListener(this)
    ioExecutor.shutdown()
  }

  companion object {
    private const val REQ_CAPTURE_PHOTO = 4201
    private const val REQ_PICK_ALBUM = 4202
    private const val REQ_CAMERA_PERMISSION = 4203
    private const val REQ_STORAGE_PERMISSION = 4204
    private const val MAX_DATA_URL_CHARS = 1_500_000
    private const val MAX_DECODED_IMAGE_BYTES = 1_200_000
    private val DATA_URL_REGEX =
      Regex("^data:image/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\\s]+)$")
  }
}
