package au.barberx.widget;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;

/** The shop's link and the last bookings that were fetched. */
class Store {
    static SharedPreferences p(Context c) { return c.getSharedPreferences("barberx", Context.MODE_PRIVATE); }
    static boolean paired(Context c) { return p(c).getString("key", null) != null; }
    static void pair(Context c, String site, String key, String board) { p(c).edit().clear().putString("site", site).putString("key", key).putString("board", board).commit(); }

    /** Fetch today's bookings. Returns false when there was no answer, and keeps the last copy. */
    static boolean fetch(Context c) {
        SharedPreferences s = p(c); String site = s.getString("site", null), key = s.getString("key", null); if (key == null) return false;
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(site).openConnection(); h.setConnectTimeout(8000); h.setReadTimeout(8000); h.setUseCaches(false); h.setInstanceFollowRedirects(false);
            h.setRequestProperty("X-BX-Key", key); int code = h.getResponseCode();
            if (code == 401 || code == 403) { s.edit().remove("data").putBoolean("off", true).putBoolean("old", false).commit(); return true; }
            if (code != 200) throw new Exception("HTTP " + code);
            InputStream in = h.getInputStream(); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n);
            String t = o.toString("UTF-8"); new JSONObject(t).getJSONArray("bookings"); s.edit().putString("data", t).putBoolean("off", false).putBoolean("old", false).commit(); return true;
        } catch (Exception e) { s.edit().putBoolean("old", true).commit(); return false; } finally { if (h != null) h.disconnect(); }
    }
}
