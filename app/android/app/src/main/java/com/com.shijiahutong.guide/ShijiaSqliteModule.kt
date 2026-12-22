package com.shijiahutong.guide

import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteStatement
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableType
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * 轻量本地 SQLite 原生模块（零第三方 npm/Maven 依赖）
 * - 单线程串行执行所有数据库操作，保证 begin/commit/rollback 绑定同一线程
 * - 每次打开强制执行 PRAGMA foreign_keys = ON
 * - 通过 SharedPreferences 保存非核心 UI 元数据（如贴纸配置），不破坏 8 表 DDL
 */
class ShijiaSqliteModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private val executor: ExecutorService = Executors.newSingleThreadExecutor()
  private val prefs by lazy {
    reactContext.getSharedPreferences(META_PREFS_NAME, Context.MODE_PRIVATE)
  }

  @Volatile
  private var database: SQLiteDatabase? = null

  override fun getName(): String = "ShijiaSqlite"

  private fun ensureDb(): SQLiteDatabase {
    database?.let {
      if (it.isOpen) return it
    }
    val dbFile = reactApplicationContext.getDatabasePath(DB_NAME)
    dbFile.parentFile?.mkdirs()
    val db = SQLiteDatabase.openOrCreateDatabase(dbFile, null)
    db.setForeignKeyConstraintsEnabled(true)
    db.execSQL("PRAGMA foreign_keys = ON")
    database = db
    return db
  }

  private fun bindStatement(stmt: SQLiteStatement, params: ReadableArray?) {
    if (params == null) return
    for (i in 0 until params.size()) {
      val bindIndex = i + 1
      when (params.getType(i)) {
        ReadableType.Null -> stmt.bindNull(bindIndex)
        ReadableType.Boolean -> stmt.bindLong(bindIndex, if (params.getBoolean(i)) 1L else 0L)
        ReadableType.Number -> {
          val num = params.getDouble(i)
          if (num == Math.rint(num) && !num.isInfinite() && !num.isNaN() && num >= Long.MIN_VALUE && num <= Long.MAX_VALUE) {
            stmt.bindLong(bindIndex, num.toLong())
          } else {
            stmt.bindDouble(bindIndex, num)
          }
        }
        ReadableType.String -> stmt.bindString(bindIndex, params.getString(i))
        else -> stmt.bindNull(bindIndex)
      }
    }
  }

  private fun toSelectionArgs(params: ReadableArray?): Array<String>? {
    if (params == null || params.size() == 0) return null
    return Array(params.size()) { i ->
      when (params.getType(i)) {
        ReadableType.Null -> ""
        ReadableType.Boolean -> if (params.getBoolean(i)) "1" else "0"
        ReadableType.Number -> {
          val num = params.getDouble(i)
          if (num == Math.rint(num) && !num.isInfinite() && !num.isNaN()) {
            num.toLong().toString()
          } else {
            num.toString()
          }
        }
        ReadableType.String -> params.getString(i) ?: ""
        else -> ""
      }
    }
  }

  private fun cursorToArray(cursor: Cursor): WritableArray {
    val rows = Arguments.createArray()
    val columnCount = cursor.columnCount
    while (cursor.moveToNext()) {
      val map: WritableMap = Arguments.createMap()
      for (i in 0 until columnCount) {
        val name = cursor.getColumnName(i)
        when (cursor.getType(i)) {
          Cursor.FIELD_TYPE_NULL -> map.putNull(name)
          Cursor.FIELD_TYPE_INTEGER -> map.putDouble(name, cursor.getLong(i).toDouble())
          Cursor.FIELD_TYPE_FLOAT -> map.putDouble(name, cursor.getDouble(i))
          Cursor.FIELD_TYPE_STRING -> map.putString(name, cursor.getString(i))
          Cursor.FIELD_TYPE_BLOB -> map.putNull(name)
        }
      }
      rows.pushMap(map)
    }
    return rows
  }

  @ReactMethod
  fun open(promise: Promise) {
    executor.execute {
      try {
        val db = ensureDb()
        val result = Arguments.createMap().apply {
          putString("path", db.path)
          putBoolean("foreignKeys", true)
        }
        promise.resolve(result)
      } catch (e: Exception) {
        promise.reject("SQLITE_OPEN_ERROR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun exec(sql: String, promise: Promise) {
    executor.execute {
      try {
        val db = ensureDb()
        val trimmed = sql.trim()
        if (trimmed.isNotEmpty()) {
          if (trimmed.startsWith("PRAGMA", ignoreCase = true) && !trimmed.contains("=")) {
            db.rawQuery(trimmed, null).use { it.moveToFirst() }
          } else {
            db.execSQL(trimmed)
          }
        }
        promise.resolve(null)
      } catch (e: Exception) {
        promise.reject("SQLITE_EXEC_ERROR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun run(sql: String, params: ReadableArray?, promise: Promise) {
    executor.execute {
      try {
        val db = ensureDb()
        val trimmed = sql.trim()
        val upper = trimmed.uppercase()
        val changes = if (
          upper.startsWith("INSERT") ||
          upper.startsWith("UPDATE") ||
          upper.startsWith("DELETE") ||
          upper.startsWith("REPLACE")
        ) {
          db.compileStatement(trimmed).use { stmt ->
            bindStatement(stmt, params)
            if (upper.startsWith("INSERT") || upper.startsWith("REPLACE")) {
              val rowId = stmt.executeInsert()
              if (rowId == -1L) 0 else 1
            } else {
              stmt.executeUpdateDelete()
            }
          }
        } else {
          db.execSQL(trimmed)
          0
        }
        val result = Arguments.createMap().apply {
          putInt("changes", changes)
        }
        promise.resolve(result)
      } catch (e: Exception) {
        promise.reject("SQLITE_RUN_ERROR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun all(sql: String, params: ReadableArray?, promise: Promise) {
    executor.execute {
      try {
        val db = ensureDb()
        db.rawQuery(sql.trim(), toSelectionArgs(params)).use { cursor ->
          promise.resolve(cursorToArray(cursor))
        }
      } catch (e: Exception) {
        promise.reject("SQLITE_QUERY_ERROR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun beginTransaction(promise: Promise) {
    executor.execute {
      try {
        val db = ensureDb()
        db.beginTransaction()
        promise.resolve(null)
      } catch (e: Exception) {
        promise.reject("SQLITE_TX_BEGIN_ERROR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun commitTransaction(promise: Promise) {
    executor.execute {
      try {
        val db = ensureDb()
        if (db.inTransaction()) {
          db.setTransactionSuccessful()
          db.endTransaction()
        }
        promise.resolve(null)
      } catch (e: Exception) {
        promise.reject("SQLITE_TX_COMMIT_ERROR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun rollbackTransaction(promise: Promise) {
    executor.execute {
      try {
        val db = ensureDb()
        if (db.inTransaction()) {
          db.endTransaction()
        }
        promise.resolve(null)
      } catch (e: Exception) {
        promise.reject("SQLITE_TX_ROLLBACK_ERROR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun getMeta(key: String, promise: Promise) {
    try {
      promise.resolve(prefs.getString(key, null))
    } catch (e: Exception) {
      promise.reject("SQLITE_META_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun setMeta(key: String, value: String, promise: Promise) {
    try {
      prefs.edit().putString(key, value).apply()
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("SQLITE_META_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun removeMeta(key: String, promise: Promise) {
    try {
      prefs.edit().remove(key).apply()
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("SQLITE_META_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun close(promise: Promise) {
    executor.execute {
      try {
        database?.let {
          if (it.isOpen) it.close()
        }
        database = null
        promise.resolve(null)
      } catch (e: Exception) {
        promise.reject("SQLITE_CLOSE_ERROR", e.message, e)
      }
    }
  }

  override fun invalidate() {
    super.invalidate()
    executor.execute {
      try {
        database?.let {
          if (it.isOpen) it.close()
        }
        database = null
      } catch (_: Exception) {
        // ignore close failure during teardown
      }
    }
    executor.shutdown()
  }

  companion object {
    private const val DB_NAME = "shijia_hutong.db"
    private const val META_PREFS_NAME = "shijia_hutong_meta"
  }
}
