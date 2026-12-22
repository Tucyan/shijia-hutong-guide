package com.shijiahutong.guide

import android.annotation.SuppressLint
import android.net.Uri
import android.os.Build
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.WritableMap
import com.facebook.react.common.MapBuilder
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.uimanager.events.Event
import org.json.JSONObject
import java.io.ByteArrayInputStream

private class VoxelBridgeEvent(
  surfaceId: Int,
  viewTag: Int,
  private val name: String,
  private val payload: WritableMap
) : Event<VoxelBridgeEvent>(surfaceId, viewTag) {
  override fun getEventName(): String = name
  override fun getEventData(): WritableMap = payload
}

/**
 * 离线体素 WebView 原生视图管理器（仅允许加载 file:///android_asset/ 本地资源）
 * - 对接 dist-web3d/index.html 内置的 window.ReactNativeWebView.postMessage 协议
 * - 拦截一切外网请求，保证 Offline-First 与安全性
 * - 加载异常、渲染进程崩溃或 WebGL 不可用时立即上报 onLoadError 供 RN 切换 2.5D 降级视图
 */
class ShijiaVoxelWebViewManager : SimpleViewManager<WebView>() {

  override fun getName(): String = "ShijiaVoxelWebView"

  private fun emit(context: ThemedReactContext, view: WebView, eventName: String, payload: WritableMap) {
    val dispatcher = UIManagerHelper.getEventDispatcherForReactTag(context, view.id) ?: return
    val surfaceId = UIManagerHelper.getSurfaceId(view)
    dispatcher.dispatchEvent(VoxelBridgeEvent(surfaceId, view.id, eventName, payload))
  }

  private fun isAllowedOfflineUrl(url: String?): Boolean {
    if (url.isNullOrBlank()) return false
    return url.startsWith("file:///android_asset/") || url == "about:blank"
  }

  private fun isAllowedBridgeOrigin(url: String?): Boolean {
    if (url.isNullOrBlank()) return false
    return url.startsWith("file:///android_asset/")
  }

  @SuppressLint("SetJavaScriptEnabled", "AddJavascriptInterface")
  override fun createViewInstance(reactContext: ThemedReactContext): WebView {
    val webView = WebView(reactContext).apply {
      layoutParams = ViewGroup.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
      setBackgroundColor(android.graphics.Color.parseColor("#F4ECDC"))
      settings.apply {
        javaScriptEnabled = true
        domStorageEnabled = true
        allowFileAccess = true
        allowContentAccess = false
        @Suppress("DEPRECATION")
        allowFileAccessFromFileURLs = false
        @Suppress("DEPRECATION")
        allowUniversalAccessFromFileURLs = false
        mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        cacheMode = WebSettings.LOAD_NO_CACHE
        mediaPlaybackRequiresUserGesture = true
        loadWithOverviewMode = true
        useWideViewPort = true
      }

      addJavascriptInterface(
        object {
          @JavascriptInterface
          fun postMessage(data: String?) {
            if (data.isNullOrEmpty() || data.length > MAX_BRIDGE_MESSAGE_CHARS) return
            this@apply.post {
              if (!isAllowedBridgeOrigin(this@apply.url)) return@post
              val map = Arguments.createMap().apply { putString("data", data) }
              emit(reactContext, this@apply, "topWebMessage", map)
            }
          }
        },
        "ReactNativeWebView"
      )

      webViewClient = object : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
          return !isAllowedOfflineUrl(request.url?.toString())
        }

        override fun shouldInterceptRequest(
          view: WebView,
          request: WebResourceRequest
        ): WebResourceResponse? {
          val url = request.url?.toString()
          return if (isAllowedOfflineUrl(url)) {
            null
          } else {
            WebResourceResponse("text/plain", "utf-8", 403, "Offline Only", emptyMap(), ByteArrayInputStream(ByteArray(0)))
          }
        }

        override fun onPageFinished(view: WebView, url: String?) {
          if (isAllowedOfflineUrl(url) && url != "about:blank") {
            val map = Arguments.createMap().apply { putString("url", url ?: "") }
            emit(reactContext, view, "topLoadReady", map)
          }
        }

        override fun onReceivedError(
          view: WebView,
          request: WebResourceRequest,
          error: WebResourceError
        ) {
          if (request.isForMainFrame) {
            val map = Arguments.createMap().apply {
              putString("reason", error.description?.toString() ?: "webview-load-error")
            }
            emit(reactContext, view, "topLoadError", map)
          }
        }

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
          val map = Arguments.createMap().apply {
            putString("reason", if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && detail.didCrash()) "render-crash" else "render-killed")
          }
          emit(reactContext, view, "topLoadError", map)
          return true
        }
      }
    }
    return webView
  }

  @ReactProp(name = "sourceUri")
  fun setSourceUri(view: WebView, sourceUri: String?) {
    if (sourceUri.isNullOrBlank()) return
    if (!isAllowedOfflineUrl(sourceUri)) {
      val ctx = view.context as? ThemedReactContext ?: return
      val map = Arguments.createMap().apply {
        putString("reason", "blocked-non-local-uri")
      }
      emit(ctx, view, "topLoadError", map)
      return
    }
    if (view.url != sourceUri) {
      view.loadUrl(sourceUri)
    }
  }

  override fun receiveCommand(root: WebView, commandId: String, args: ReadableArray?) {
    when (commandId) {
      "postMessage" -> {
        val raw = if (args != null && args.size() > 0) args.getString(0) else null
        if (!raw.isNullOrBlank() && raw.length <= MAX_COMMAND_CHARS) {
          val quoted = JSONObject.quote(raw)
          val js = "(function(){var d=$quoted;window.dispatchEvent(new MessageEvent('message',{data:d}));})();"
          root.post {
            if (isAllowedBridgeOrigin(root.url)) {
              root.evaluateJavascript(js, null)
            }
          }
        }
      }
      "reload" -> {
        root.post { root.reload() }
      }
    }
  }

  override fun getExportedCustomDirectEventTypeConstants(): Map<String, Any> =
    MapBuilder.of(
      "topWebMessage", MapBuilder.of("registrationName", "onWebMessage"),
      "topLoadReady", MapBuilder.of("registrationName", "onLoadReady"),
      "topLoadError", MapBuilder.of("registrationName", "onLoadError")
    )

  override fun onDropViewInstance(view: WebView) {
    view.stopLoading()
    view.removeJavascriptInterface("ReactNativeWebView")
    view.loadUrl("about:blank")
    view.destroy()
    super.onDropViewInstance(view)
  }

  companion object {
    private const val MAX_BRIDGE_MESSAGE_CHARS = 1_600_000
    private const val MAX_COMMAND_CHARS = 16_384
  }
}
