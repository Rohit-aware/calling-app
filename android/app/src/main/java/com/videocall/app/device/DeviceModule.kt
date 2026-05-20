package com.videocall.app.device

import android.provider.Settings
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.videocall.app.NativeDeviceSpec

class DeviceModule(reactContext: ReactApplicationContext) : NativeDeviceSpec(reactContext) {

    override fun getName(): String {
        return NAME
    }

    override fun getUniqueId(promise: Promise) {
        try {
            val androidId = Settings.Secure.getString(
                reactApplicationContext.contentResolver,
                Settings.Secure.ANDROID_ID
            )
            if (androidId != null) {
                promise.resolve(androidId)
            } else {
                promise.reject("ERROR_GET_UNIQUE_ID", "ANDROID_ID is null")
            }
        } catch (e: Exception) {
            promise.reject("ERROR_GET_UNIQUE_ID", e.message, e)
        }
    }

    companion object {
        const val NAME = "NativeDevice"
    }
}
