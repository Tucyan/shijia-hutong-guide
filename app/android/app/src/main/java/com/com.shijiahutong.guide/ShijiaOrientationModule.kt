package com.shijiahutong.guide

import android.content.Context
import android.content.pm.ActivityInfo
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

/**
 * 屏幕方向与轻量 UI 偏好原生模块（零新增第三方依赖）
 * - 支持在体素漫游页按需切换横屏 / 竖屏，退出自动恢复竖屏
 * - SharedPreferences 持久化「不再提示横屏」开关，不改动 8 张 SQLite 业务表
 */
class ShijiaOrientationModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private val prefs by lazy {
    reactContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
  }

  override fun getName(): String = "ShijiaOrientation"

  @ReactMethod
  fun setOrientation(mode: String, promise: Promise) {
    UiThreadUtil.runOnUiThread {
      val activity = reactApplicationContext.currentActivity
      if (activity == null) {
        promise.resolve(false)
        return@runOnUiThread
      }
      try {
        activity.requestedOrientation = when (mode) {
          "landscape" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
          "portrait" -> ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
          else -> ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        }
        promise.resolve(true)
      } catch (e: Exception) {
        promise.reject("E_ORIENTATION", e.message ?: "切换屏幕方向失败", e)
      }
    }
  }

  @ReactMethod
  fun getBoolPref(key: String, defaultValue: Boolean, promise: Promise) {
    try {
      promise.resolve(prefs.getBoolean(key, defaultValue))
    } catch (e: Exception) {
      promise.resolve(defaultValue)
    }
  }

  @ReactMethod
  fun setBoolPref(key: String, value: Boolean, promise: Promise) {
    try {
      prefs.edit().putBoolean(key, value).apply()
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("E_PREF", e.message ?: "保存偏好失败", e)
    }
  }

  companion object {
    private const val PREFS_NAME = "shijia_ui_prefs"
  }
}
