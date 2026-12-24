package com.shijiahutong.guide

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

/**
 * 史家胡同导览原生能力包（SQLite + 相机/相册/导出/剪贴板 + 离线体素 WebView）
 */
class ShijiaNativePackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(
      ShijiaSqliteModule(reactContext),
      ShijiaMediaModule(reactContext),
      ShijiaOrientationModule(reactContext),
      ShijiaAudioModule(reactContext)
    )

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    listOf(
      ShijiaVoxelWebViewManager()
    )
}
