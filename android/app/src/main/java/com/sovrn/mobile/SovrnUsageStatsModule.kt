package com.sovrn.mobile

import android.app.AppOpsManager
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class SovrnUsageStatsModule(
  private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = "SovrnUsageStats"

  @ReactMethod
  fun isUsageAccessGranted(promise: Promise) {
    promise.resolve(hasUsageAccess())
  }

  @ReactMethod
  fun openUsageAccessSettings(promise: Promise) {
    try {
      val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      reactContext.startActivity(intent)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("USAGE_ACCESS_SETTINGS_ERROR", "Unable to open usage access settings.", error)
    }
  }

  @ReactMethod
  fun getDailyAggregate(startTime: Double, endTime: Double, promise: Promise) {
    if (!hasUsageAccess()) {
      val result = Arguments.createMap().apply {
        putBoolean("permissionGranted", false)
        putInt("appsUsedCount", 0)
        putDouble("totalForegroundTimeMillis", 0.0)
        putDouble("windowStart", startTime)
        putDouble("windowEnd", endTime)
      }
      promise.resolve(result)
      return
    }

    try {
      val usageStatsManager = reactContext.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
      val stats = usageStatsManager.queryUsageStats(
        UsageStatsManager.INTERVAL_DAILY,
        startTime.toLong(),
        endTime.toLong(),
      ).orEmpty()

      var appsUsedCount = 0
      var totalForegroundTimeMillis = 0L

      // Package names are deliberately handled only in memory. They are never
      // returned to JavaScript or written to the network payload.
      for (stat in stats) {
        val foregroundMillis = stat.totalTimeInForeground
        if (foregroundMillis > 0L) {
          appsUsedCount += 1
          totalForegroundTimeMillis += foregroundMillis
        }
      }

      val result = Arguments.createMap().apply {
        putBoolean("permissionGranted", true)
        putInt("appsUsedCount", appsUsedCount)
        putDouble("totalForegroundTimeMillis", totalForegroundTimeMillis.toDouble())
        putDouble("windowStart", startTime)
        putDouble("windowEnd", endTime)
      }
      promise.resolve(result)
    } catch (error: Exception) {
      promise.reject("USAGE_STATS_QUERY_ERROR", "Unable to read aggregate usage statistics.", error)
    }
  }

  private fun hasUsageAccess(): Boolean {
    val appOps = reactContext.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      appOps.unsafeCheckOpNoThrow(
        AppOpsManager.OPSTR_GET_USAGE_STATS,
        android.os.Process.myUid(),
        reactContext.packageName,
      )
    } else {
      @Suppress("DEPRECATION")
      appOps.checkOpNoThrow(
        AppOpsManager.OPSTR_GET_USAGE_STATS,
        android.os.Process.myUid(),
        reactContext.packageName,
      )
    }

    return mode == AppOpsManager.MODE_ALLOWED
  }
}
