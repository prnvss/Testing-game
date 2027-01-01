package au.barberx.widget;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Connects this tablet to the shop, and says how to add the widget. */
public class MainActivity extends Activity {
    private TextView head, body; private Button open, check;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b); float d = getResources().getDisplayMetrics().density; LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER_VERTICAL); l.setBackgroundColor(Color.parseColor("#14100d")); l.setPadding((int) (32 * d), 0, (int) (32 * d), 0);
        head = new TextView(this); head.setTextSize(32); head.setTextColor(Color.parseColor("#f4831f")); head.setTypeface(android.graphics.Typeface.create("sans-serif-black", 0)); body = new TextView(this); body.setTextSize(18); body.setTextColor(Color.parseColor("#f1ece2")); body.setLineSpacing(0, 1.25f); body.setPadding(0, (int) (16 * d), 0, (int) (28 * d));
        check = new Button(this); check.setText("Check for bookings now"); open = new Button(this); open.setText("Open the live board"); l.addView(head); l.addView(body); l.addView(check); l.addView(open); setContentView(l);
        check.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { check(); } });
        open.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(Store.p(MainActivity.this).getString("board", "")))); } catch (Exception e) { body.setText("This tablet has no web browser."); } } });
        show(null); if (b == null) pair(getIntent());
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); pair(i); }

    private void show(String extra) {
        boolean on = Store.paired(this); head.setText(on ? "Connected" : "Connect this tablet"); open.setVisibility(on ? View.VISIBLE : View.GONE); check.setVisibility(on ? View.VISIBLE : View.GONE);
        body.setText((extra == null ? "" : extra + "\n\n") + (on ? "Press and hold an empty part of your home screen, tap Widgets, then drag Barber X Bookings onto it. Make it taller to see more bookings." : "On this tablet, open the board link from WordPress (Barber X, Tablets & widgets). Tap the squares button at the top, choose Android, then tap Connect widget."));
    }
    /** Other websites could try to open this app, so the person confirms the address first. */
    private void pair(Intent i) {
        Uri u = i == null ? null : i.getData(); if (u == null || !"barberx".equals(u.getScheme())) return; final String site = u.getQueryParameter("site"), key = u.getQueryParameter("key"), board = u.getQueryParameter("board"); i.setData(null);
        if (site == null || board == null || key == null || !key.matches("[a-f0-9]{16,128}") || !site.startsWith("https://") || !board.startsWith("https://")) { show("That link did not work. It needs to come from your own website and start with https."); return; }
        String host = Uri.parse(site).getHost(); if (host == null || !host.equals(Uri.parse(board).getHost())) { show("That link did not work. Make a new one in WordPress."); return; }
        new AlertDialog.Builder(this).setTitle("Connect to " + host + "?").setMessage("The widget will show bookings from this website.").setNegativeButton("Cancel", null).setPositiveButton("Connect", new DialogInterface.OnClickListener() { public void onClick(DialogInterface x, int w) { Store.pair(MainActivity.this, site, key, board); Board.schedule(MainActivity.this); show(null); check(); } }).show();
    }
    private void check() {
        check.setEnabled(false); new Thread() { public void run() { final boolean ok = Store.fetch(MainActivity.this); Board.drawAll(MainActivity.this); final boolean off = Store.p(MainActivity.this).getBoolean("off", false);
            runOnUiThread(new Runnable() { public void run() { check.setEnabled(true); show(off ? "This tablet was disconnected. Make a new link in WordPress." : ok ? "Bookings are up to date." : "No answer from the website. Check the internet and try again."); } }); } }.start();
    }
}
