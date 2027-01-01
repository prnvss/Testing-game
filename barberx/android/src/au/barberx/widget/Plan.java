package au.barberx.widget;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Works out what the widget shows. No Android code in here, so it can be tested anywhere. */
class Plan {
    static class Row { String time, name, what; long start; boolean here; }
    String shop, note, foot; List<Row> rows = new ArrayList<Row>();

    static String clock(long t, long offset) { long m = (t + offset) / 60 % 1440; long h = m / 60; return (h % 12 == 0 ? 12 : h % 12) + ":" + (m % 60 < 10 ? "0" : "") + (m % 60) + (h < 12 ? " am" : " pm"); }
    static long day(long t, long offset) { return (t + offset) / 86400; }

    static Plan of(JSONObject d, long now, boolean old, int room) throws Exception {
        Plan p = new Plan(); p.shop = d.getJSONObject("shop").getString("name"); long off = d.getLong("offset"), at = d.getLong("now"); List<Row> all = new ArrayList<Row>();
        if (day(now, off) == day(at, off)) {
            JSONArray b = d.getJSONArray("bookings");
            for (int i = 0; i < b.length(); i++) { JSONObject o = b.getJSONObject(i); String s = o.getString("status"); boolean here = s.equals("arrived"); if (!here && !(s.equals("booked") && o.getLong("end") > now)) continue; Row r = new Row(); r.time = o.getString("time"); r.name = o.getString("name"); String w = o.optString("with", ""); r.what = o.getString("service") + (w.length() > 0 ? ", " + w : ""); r.start = o.getLong("start"); r.here = here; all.add(r); }
            Collections.sort(all, new Comparator<Row>() { public int compare(Row a, Row b) { return Long.compare(a.start, b.start); } });
            if (all.isEmpty()) p.note = "Nobody else is booked today";
        } else p.note = "Waiting for today's bookings";
        int n = Math.min(Math.max(1, room), all.size()); p.rows = all.subList(0, n); int more = all.size() - n;
        p.foot = (more > 0 ? more + " more. " : "") + (old ? "Offline, last checked " : "Checked ") + clock(at, off); return p;
    }
}
