package au.barberx.widget;

import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** The home-screen widget. */
public class Board extends AppWidgetProvider {
    static final String TAP = "au.barberx.widget.REFRESH"; static final int FIXED = 1 << 26; // PendingIntent.FLAG_IMMUTABLE

    static void schedule(Context c) {
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        js.schedule(new JobInfo.Builder(1, new ComponentName(c, Refresh.class)).setPeriodic(15 * 60 * 1000L).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
    }
    static void drawAll(Context c) { AppWidgetManager m = AppWidgetManager.getInstance(c); for (int id : m.getAppWidgetIds(new ComponentName(c, Board.class))) draw(c, m, id, null); }

    static void draw(Context c, AppWidgetManager m, int id, String busy) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget); SharedPreferences s = Store.p(c); v.removeAllViews(R.id.list); String note = null;
        try {
            String data = s.getString("data", null);
            if (!Store.paired(c)) note = "Open the Barber X app to connect this tablet";
            else if (s.getBoolean("off", false)) note = "This tablet was disconnected. Make a new link in WordPress.";
            else if (data == null) { note = "Getting today's bookings"; v.setTextViewText(R.id.foot, "Needs internet"); }
            else {
                Bundle o = m.getAppWidgetOptions(id); int dp = o.getInt(c.getResources().getConfiguration().orientation == 2 ? AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 180); if (dp <= 0) dp = 180;
                Plan p = Plan.of(new JSONObject(data), System.currentTimeMillis() / 1000, s.getBoolean("old", false), Math.min(12, (dp - 90) / 58)); v.setTextViewText(R.id.shop, p.shop); v.setTextViewText(R.id.foot, p.foot); note = p.note;
                for (int i = 0; i < p.rows.size(); i++) { Plan.Row r = p.rows.get(i); RemoteViews w = new RemoteViews(c.getPackageName(), i == 0 ? R.layout.hot : R.layout.row); w.setTextViewText(R.id.time, r.time); w.setTextViewText(R.id.name, r.name); w.setTextViewText(R.id.what, r.what); w.setTextViewText(R.id.here, r.here ? "Here" : ""); v.addView(R.id.list, w); }
            }
        } catch (Exception e) { note = "Tap Refresh to try again"; }
        if (note != null) { RemoteViews n = new RemoteViews(c.getPackageName(), R.layout.note); n.setTextViewText(R.id.note, note); v.addView(R.id.list, n); }
        if (busy != null) v.setTextViewText(R.id.foot, busy);
        String board = s.getString("board", null); Intent open = board == null || s.getBoolean("off", false) ? new Intent(c, MainActivity.class) : new Intent(Intent.ACTION_VIEW, Uri.parse(board)); open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        v.setOnClickPendingIntent(android.R.id.background, PendingIntent.getActivity(c, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | FIXED));
        v.setOnClickPendingIntent(R.id.refresh, PendingIntent.getBroadcast(c, 2, new Intent(c, Board.class).setAction(TAP), PendingIntent.FLAG_UPDATE_CURRENT | FIXED));
        m.updateAppWidget(id, v);
    }

    private void refresh(final Context c) { final PendingResult r = goAsync(); new Thread() { public void run() { try { Store.fetch(c); drawAll(c); } finally { r.finish(); } } }.start(); }
    @Override public void onReceive(Context c, Intent i) { if (TAP.equals(i.getAction())) { AppWidgetManager m = AppWidgetManager.getInstance(c); for (int id : m.getAppWidgetIds(new ComponentName(c, Board.class))) draw(c, m, id, "Checking"); refresh(c); } else super.onReceive(c, i); }
    @Override public void onEnabled(Context c) { schedule(c); }
    @Override public void onDisabled(Context c) { ((JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE)).cancel(1); }
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) draw(c, m, id, null); schedule(c); refresh(c); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { draw(c, m, id, null); }
}
