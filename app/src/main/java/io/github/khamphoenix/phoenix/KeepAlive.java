package io.github.khamphoenix.phoenix;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.os.IBinder;

/** Running only while the radio is playing, a timer is going or the Jukebox has a memory stick, so Android doesn't put the app to sleep. */
public class KeepAlive extends Service {
    static volatile boolean running;

    @Override public void onDestroy() { running = false; super.onDestroy(); }

    @Override
    public int onStartCommand(Intent i, int flags, int id) {
        running = true;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        nm.createNotificationChannel(new NotificationChannel("running", "Radio, timers and Jukebox", NotificationManager.IMPORTANCE_LOW));
        startForeground(1, new Notification.Builder(this, "running").setSmallIcon(R.drawable.ic_front)
                .setContentTitle(getString(R.string.app_name)).setContentText("Radio, timer or Jukebox running").build());
        return START_NOT_STICKY;
    }

    @Override
    public IBinder onBind(Intent i) { return null; }
}
