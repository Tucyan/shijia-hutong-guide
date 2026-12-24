package com.shijiahutong.guide

import android.content.Context
import android.content.res.AssetFileDescriptor
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Build
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule

/**
 * 离线随包语音讲解播放原生模块（零新增第三方依赖，绝不调用系统 TTS）
 * - 直接从 Android assets/ 读取预合成的 AAC/M4A 音频文件（如 audio/h01-p001.m4a）
 * - 管理音频焦点（AudioFocus），退出页面或切换点位时自动停止并释放 MediaPlayer
 */
class ShijiaAudioModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private val lock = Any()
  private var mediaPlayer: MediaPlayer? = null
  private var activePoiId: String? = null
  private var activeAssetPath: String? = null
  private var isPlayingState: Boolean = false
  private var audioFocusRequest: AudioFocusRequest? = null

  private val audioManager by lazy {
    reactContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
  }

  private val focusChangeListener = AudioManager.OnAudioFocusChangeListener { focusChange ->
    when (focusChange) {
      AudioManager.AUDIOFOCUS_LOSS,
      AudioManager.AUDIOFOCUS_LOSS_TRANSIENT -> {
        stopInternal(emitEvent = true, reason = "focus_loss")
      }
      AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK -> {
        synchronized(lock) {
          mediaPlayer?.setVolume(0.25f, 0.25f)
        }
      }
      AudioManager.AUDIOFOCUS_GAIN -> {
        synchronized(lock) {
          mediaPlayer?.setVolume(1.0f, 1.0f)
        }
      }
    }
  }

  override fun getName(): String = "ShijiaAudio"

  @ReactMethod
  fun addListener(eventName: String) {
    // 兼容 NativeEventEmitter
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // 兼容 NativeEventEmitter
  }

  @ReactMethod
  fun playAsset(assetPath: String, poiId: String, promise: Promise) {
    val cleanPath = assetPath.trim().removePrefix("/")
    if (cleanPath.isEmpty() || cleanPath.contains("..")) {
      promise.reject("E_AUDIO_PATH", "无效的离线音频路径")
      return
    }

    stopInternal(emitEvent = false, reason = "replaced")

    var afd: AssetFileDescriptor? = null
    try {
      afd = reactApplicationContext.assets.openFd(cleanPath)
      val player = MediaPlayer()
      player.setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_MEDIA)
          .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
          .build()
      )
      player.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
      afd.close()
      afd = null

      var settled = false
      player.setOnPreparedListener { mp ->
        requestFocus()
        synchronized(lock) {
          if (mediaPlayer !== mp) {
            return@setOnPreparedListener
          }
          mp.setVolume(1.0f, 1.0f)
          mp.start()
          isPlayingState = true
          activePoiId = poiId
          activeAssetPath = cleanPath
        }
        emitState("playing", poiId, cleanPath, mp.duration)
        if (!settled) {
          settled = true
          val result = Arguments.createMap().apply {
            putBoolean("playing", true)
            putString("poiId", poiId)
            putString("assetPath", cleanPath)
            putInt("durationMs", mp.duration)
          }
          promise.resolve(result)
        }
      }

      player.setOnCompletionListener { mp ->
        val finishedPoiId: String?
        val finishedPath: String?
        synchronized(lock) {
          if (mediaPlayer !== mp) {
            return@setOnCompletionListener
          }
          finishedPoiId = activePoiId
          finishedPath = activeAssetPath
          isPlayingState = false
          releasePlayerLocked()
        }
        abandonFocus()
        emitState("completed", finishedPoiId, finishedPath, 0)
      }

      player.setOnErrorListener { mp, what, extra ->
        val errPoiId: String?
        val errPath: String?
        synchronized(lock) {
          if (mediaPlayer !== mp) {
            return@setOnErrorListener true
          }
          errPoiId = activePoiId
          errPath = activeAssetPath
          isPlayingState = false
          releasePlayerLocked()
        }
        abandonFocus()
        emitState("error", errPoiId, errPath, 0, "what=$what,extra=$extra")
        if (!settled) {
          settled = true
          promise.reject("E_AUDIO_PLAY", "音频解码播放失败 (what=$what, extra=$extra)")
        }
        true
      }

      synchronized(lock) {
        mediaPlayer = player
        activePoiId = poiId
        activeAssetPath = cleanPath
        isPlayingState = false
      }
      player.prepareAsync()
    } catch (e: Exception) {
      try {
        afd?.close()
      } catch (_: Exception) {
      }
      synchronized(lock) {
        releasePlayerLocked()
      }
      abandonFocus()
      promise.reject("E_AUDIO_LOAD", e.message ?: "读取离线音频失败", e)
    }
  }

  @ReactMethod
  fun stop(promise: Promise) {
    stopInternal(emitEvent = true, reason = "user_stop")
    promise.resolve(true)
  }

  @ReactMethod
  fun getStatus(promise: Promise) {
    val map = Arguments.createMap()
    synchronized(lock) {
      map.putBoolean("isPlaying", isPlayingState)
      map.putString("poiId", activePoiId)
      map.putString("assetPath", activeAssetPath)
      val mp = mediaPlayer
      if (mp != null && isPlayingState) {
        map.putInt("positionMs", mp.currentPosition)
        map.putInt("durationMs", mp.duration)
      } else {
        map.putInt("positionMs", 0)
        map.putInt("durationMs", 0)
      }
    }
    promise.resolve(map)
  }

  override fun invalidate() {
    stopInternal(emitEvent = false, reason = "invalidate")
    super.invalidate()
  }

  private fun stopInternal(emitEvent: Boolean, reason: String) {
    val prevPoiId: String?
    val prevPath: String?
    val hadActive: Boolean
    synchronized(lock) {
      prevPoiId = activePoiId
      prevPath = activeAssetPath
      hadActive = mediaPlayer != null || isPlayingState
      releasePlayerLocked()
    }
    abandonFocus()
    if (emitEvent && hadActive) {
      emitState("stopped", prevPoiId, prevPath, 0, reason)
    }
  }

  private fun releasePlayerLocked() {
    val mp = mediaPlayer
    mediaPlayer = null
    activePoiId = null
    activeAssetPath = null
    isPlayingState = false
    if (mp != null) {
      try {
        if (mp.isPlaying) {
          mp.stop()
        }
      } catch (_: Exception) {
      }
      try {
        mp.reset()
      } catch (_: Exception) {
      }
      try {
        mp.release()
      } catch (_: Exception) {
      }
    }
  }

  private fun requestFocus() {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
          .setAudioAttributes(
            AudioAttributes.Builder()
              .setUsage(AudioAttributes.USAGE_MEDIA)
              .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
              .build()
          )
          .setOnAudioFocusChangeListener(focusChangeListener)
          .build()
        audioFocusRequest = req
        audioManager.requestAudioFocus(req)
      } else {
        @Suppress("DEPRECATION")
        audioManager.requestAudioFocus(
          focusChangeListener,
          AudioManager.STREAM_MUSIC,
          AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK
        )
      }
    } catch (_: Exception) {
    }
  }

  private fun abandonFocus() {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        audioFocusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
        audioFocusRequest = null
      } else {
        @Suppress("DEPRECATION")
        audioManager.abandonAudioFocus(focusChangeListener)
      }
    } catch (_: Exception) {
    }
  }

  private fun emitState(
    status: String,
    poiId: String?,
    assetPath: String?,
    durationMs: Int,
    reason: String? = null
  ) {
    if (!reactApplicationContext.hasActiveReactInstance()) {
      return
    }
    try {
      val payload = Arguments.createMap().apply {
        putString("status", status)
        putString("poiId", poiId)
        putString("assetPath", assetPath)
        putInt("durationMs", durationMs)
        if (reason != null) {
          putString("reason", reason)
        }
      }
      reactApplicationContext
        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
        .emit(EVENT_NAME, payload)
    } catch (_: Exception) {
    }
  }

  companion object {
    const val EVENT_NAME = "shijiaAudioState"
  }
}
