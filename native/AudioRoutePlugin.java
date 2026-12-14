package com.moi.app;

import android.Manifest;
import android.app.NotificationManager;
import android.content.pm.PackageManager;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.view.WindowManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/* কলের অডিও কোথায় বাজবে: কান (earpiece) / লাউড স্পিকার / ব্লুটুথ-হেডসেট */
@CapacitorPlugin(name = "AudioRoute")
public class AudioRoutePlugin extends Plugin {

    private AudioManager am() {
        return (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    private boolean hasExternal(AudioManager a) {
        try {
            for (AudioDeviceInfo d : a.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
                int t = d.getType();
                if (t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP
                        || t == AudioDeviceInfo.TYPE_WIRED_HEADSET || t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES
                        || t == AudioDeviceInfo.TYPE_USB_HEADSET) return true;
            }
        } catch (Exception e) { }
        return false;
    }

    private boolean hasBluetooth(AudioManager a) {
        try {
            for (AudioDeviceInfo d : a.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
                int t = d.getType();
                if (t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP) return true;
            }
        } catch (Exception e) { }
        return false;
    }

    private AudioDeviceInfo find(AudioManager a, int... types) {
        if (Build.VERSION.SDK_INT >= 31) {
            for (AudioDeviceInfo d : a.getAvailableCommunicationDevices()) {
                for (int t : types) if (d.getType() == t) return d;
            }
        }
        return null;
    }

    /* speaker=true → লাউড। false → হেডসেট/ব্লুটুথ থাকলে সেখানে, না থাকলে কানের স্পিকার */
    private JSObject apply(boolean speaker) {
        AudioManager a = am();
        boolean bt = false;
        try {
            if (Build.VERSION.SDK_INT >= 31) {
                AudioDeviceInfo dev;
                if (speaker) {
                    dev = find(a, AudioDeviceInfo.TYPE_BUILTIN_SPEAKER);
                } else {
                    dev = find(a, AudioDeviceInfo.TYPE_BLUETOOTH_SCO, AudioDeviceInfo.TYPE_BLE_HEADSET,
                            AudioDeviceInfo.TYPE_WIRED_HEADSET, AudioDeviceInfo.TYPE_WIRED_HEADPHONES, AudioDeviceInfo.TYPE_USB_HEADSET);
                    if (dev != null) {
                        int t = dev.getType();
                        bt = (t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || t == AudioDeviceInfo.TYPE_BLE_HEADSET);
                    } else {
                        dev = find(a, AudioDeviceInfo.TYPE_BUILTIN_EARPIECE);
                    }
                }
                if (dev != null) a.setCommunicationDevice(dev);
                else if (speaker) a.setSpeakerphoneOn(true);
            } else {
                if (speaker) {
                    try { a.stopBluetoothSco(); a.setBluetoothScoOn(false); } catch (Exception e) { }
                    a.setSpeakerphoneOn(true);
                } else {
                    a.setSpeakerphoneOn(false);
                    if (hasBluetooth(a) && a.isBluetoothScoAvailableOffCall()) {
                        a.startBluetoothSco(); a.setBluetoothScoOn(true); bt = true;
                    }
                }
            }
        } catch (Exception e) { }
        JSObject r = new JSObject();
        r.put("speaker", speaker);
        r.put("bluetooth", bt);
        r.put("external", hasExternal(a));
        return r;
    }

    @PluginMethod
    public void start(PluginCall call) {
        AudioManager a = am();
        try { a.setMode(AudioManager.MODE_IN_COMMUNICATION); } catch (Exception e) { }
        Boolean sp = call.getBoolean("speaker", false);
        call.resolve(apply(sp != null && sp));
    }

    @PluginMethod
    public void setSpeaker(PluginCall call) {
        Boolean sp = call.getBoolean("speaker", false);
        call.resolve(apply(sp != null && sp));
    }

    @PluginMethod
    public void stop(PluginCall call) {
        AudioManager a = am();
        try {
            if (Build.VERSION.SDK_INT >= 31) a.clearCommunicationDevice();
            try { a.stopBluetoothSco(); a.setBluetoothScoOn(false); } catch (Exception e) { }
            a.setSpeakerphoneOn(false);
            a.setMode(AudioManager.MODE_NORMAL);
        } catch (Exception e) { }
        call.resolve();
    }

    /* অ্যাপ খোলা থাকলে ফোনের স্ক্রিন বন্ধ হবে না */
    @PluginMethod
    public void keepScreenOn(PluginCall call) {
        try {
            getActivity().runOnUiThread(() -> getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
        } catch (Exception e) { }
        call.resolve();
    }

    /* Android 14+ এ পুরো-স্ক্রিন কলের বিশেষ অনুমতি আছে কিনা */
    @PluginMethod
    public void fullScreenStatus(PluginCall call) {
        boolean can = true;
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                NotificationManager nm = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
                can = nm != null && nm.canUseFullScreenIntent();
            }
        } catch (Exception e) { }
        JSObject r = new JSObject();
        r.put("can", can);
        call.resolve(r);
    }

    @PluginMethod
    public void openFullScreenSettings(PluginCall call) {
        try {
            Intent i;
            if (Build.VERSION.SDK_INT >= 34) {
                i = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
                i.setData(Uri.parse("package:" + getContext().getPackageName()));
            } else {
                i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                i.setData(Uri.parse("package:" + getContext().getPackageName()));
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception e) { }
        call.resolve();
    }

    /* ব্লুটুথ হেডসেটে কল শোনার জন্য "আশেপাশের ডিভাইস" অনুমতি (Android 12+) — না থাকলে চায় */
    @PluginMethod
    public void requestBluetooth(PluginCall call) {
        boolean granted = true;
        try {
            if (Build.VERSION.SDK_INT >= 31) {
                granted = ContextCompat.checkSelfPermission(getContext(), Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED;
                if (!granted) ActivityCompat.requestPermissions(getActivity(), new String[]{Manifest.permission.BLUETOOTH_CONNECT}, 9917);
            }
        } catch (Exception e) { }
        JSObject r = new JSObject();
        r.put("granted", granted);
        call.resolve(r);
    }
}
