package com.moi.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/* অ্যাপ বন্ধ/লক স্ক্রিনে থাকলেও ইনকামিং কল পুরো স্ক্রিনে + রিংটোনসহ দেখায়।
   শুধু kind=call ডেটা-মেসেজ এখানে সামলানো হয়। অ্যাপ খোলা থাকলে অ্যাপের ভিতরের কল-স্ক্রিনই দেখায়। */
public class MoiMessagingService extends FirebaseMessagingService {
    static final String CH = "moi_ring";
    static final int NID = 7001;

    @Override
    public void onMessageReceived(RemoteMessage m) {
        Map<String, String> d = m.getData();
        if (d == null || !"call".equals(d.get("kind"))) return;
        if (MainActivity.visible) return;
        showCall(d);
    }

    private void showCall(Map<String, String> d) {
        Context c = getApplicationContext();
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        Uri ring = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        long[] vib = new long[]{0, 800, 600, 800, 600, 800, 600, 800};
        if (Build.VERSION.SDK_INT >= 26) {
            AudioAttributes aa = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
            NotificationChannel ch = new NotificationChannel(CH, "ইনকামিং কল (রিং)", NotificationManager.IMPORTANCE_HIGH);
            ch.setSound(ring, aa);
            ch.enableVibration(true);
            ch.setVibrationPattern(vib);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
        Intent i = new Intent(c, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        i.putExtra("moi_call", true);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) fl |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pi = PendingIntent.getActivity(c, NID, i, fl);

        String title = d.get("title") != null ? d.get("title") : "ইনকামিং কল";
        String body = d.get("body") != null ? d.get("body") : "ধরতে ট্যাপ করুন";
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CH)
                .setSmallIcon(c.getApplicationInfo().icon)
                .setContentTitle(title)
                .setContentText(body)
                .setCategory(NotificationCompat.CATEGORY_CALL)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setOngoing(true)
                .setTimeoutAfter(40000)
                .setContentIntent(pi)
                .setFullScreenIntent(pi, true);
        if (Build.VERSION.SDK_INT < 26) {
            b.setSound(ring);
            b.setVibrate(vib);
        }
        nm.notify(NID, b.build());
    }
}
