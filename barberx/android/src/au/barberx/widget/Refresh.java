package au.barberx.widget;

import android.app.job.JobParameters;
import android.app.job.JobService;

/** Android runs this about every 15 minutes while there is internet. */
public class Refresh extends JobService {
    @Override public boolean onStartJob(final JobParameters p) { new Thread() { public void run() { Store.fetch(Refresh.this); Board.drawAll(Refresh.this); jobFinished(p, false); } }.start(); return true; }
    @Override public boolean onStopJob(JobParameters p) { return false; }
}
