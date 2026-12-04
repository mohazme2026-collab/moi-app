package com.moi.app;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /* অ্যাপ এখন স্ক্রিনে দেখা যাচ্ছে কিনা (কল-নোটিফিকেশন দেখাবে কিনা ঠিক করতে) */
    static volatile boolean visible = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AudioRoutePlugin.class);
        super.onCreate(savedInstanceState);
        handleCall(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleCall(intent);
    }

    /* কলের নোটিফিকেশন থেকে খুললে লক স্ক্রিনের উপরে দেখায় ও স্ক্রিন জ্বালে */
    private void handleCall(Intent i) {
        if (i == null || !i.getBooleanExtra("moi_call", false)) return;
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        visible = true;
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(MoiMessagingService.NID);
        } catch (Exception e) { }
    }

    @Override
    public void onPause() {
        super.onPause();
        visible = false;
    }
}
