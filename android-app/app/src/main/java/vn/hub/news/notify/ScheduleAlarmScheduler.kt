package vn.hub.news.notify

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import vn.hub.news.data.HubPreferencesStore
import vn.hub.news.model.ScheduleReminderEngine

object ScheduleAlarmScheduler {
    private const val ACTION_SCHEDULE_ALARM = "vn.hub.news.ACTION_SCHEDULE_ALARM"
    private const val EXTRA_COURSE_NAME = "extra_course_name"
    private const val EXTRA_COURSE_CODE = "extra_course_code"
    private const val EXTRA_SESSION_LABEL = "extra_session_label"
    private const val EXTRA_TIME_LABEL = "extra_time_label"
    private const val EXTRA_DATE_LABEL = "extra_date_label"
    private const val EXTRA_ROOM = "extra_room"
    private const val EXTRA_CAMPUS = "extra_campus"
    private const val EXTRA_NOTE = "extra_note"
    private const val EXTRA_IS_1H = "extra_is_1h"
    private const val EXTRA_NOTIF_ID = "extra_notif_id"

    private const val MAX_SESSIONS_ARMED = 30

    fun rescheduleAll(context: Context): Int {
        val appCtx = context.applicationContext
        val store = HubPreferencesStore(appCtx)
        val alarmManager = appCtx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return 0

        // 1. Cancel any previously armed alarms cleanly
        val oldCodes = store.getScheduledAlarmCodes()
        for (rawCode in oldCodes) {
            val reqCode = rawCode.toIntOrNull() ?: continue
            val cancelIntent = Intent(appCtx, ScheduleAlarmReceiver::class.java).apply {
                action = ACTION_SCHEDULE_ALARM
            }
            val pi = PendingIntent.getBroadcast(
                appCtx,
                reqCode,
                cancelIntent,
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE,
            )
            if (pi != null) {
                alarmManager.cancel(pi)
                pi.cancel()
            }
        }

        val classes = store.getScheduleClasses()
        if (!store.isScheduleRemindersEnabled() || classes.isEmpty()) {
            store.saveScheduledAlarmCodes(emptySet())
            return 0
        }

        val nowMs = System.currentTimeMillis()
        val upcoming = ScheduleReminderEngine.generateUpcoming(
            classes = classes,
            nowMs = nowMs,
            maxDays = 210,
            maxCount = MAX_SESSIONS_ARMED,
        )

        val armedCodes = mutableSetOf<String>()
        for (occ in upcoming) {
            val targets = listOf(
                Triple(occ.remind12hMs, false, "${occ.key}|12h"),
                Triple(occ.remind1hMs, true, "${occ.key}|1h"),
            )
            for ((triggerAt, isOneHour, uniqueKey) in targets) {
                if (triggerAt <= nowMs + 5_000L) continue
                val reqCode = (uniqueKey.hashCode() and 0x7FFFFFFF).let {
                    if (it < 10_000) it + 10_000 else it
                }
                val intent = Intent(appCtx, ScheduleAlarmReceiver::class.java).apply {
                    action = ACTION_SCHEDULE_ALARM
                    putExtra(EXTRA_COURSE_NAME, occ.courseName)
                    putExtra(EXTRA_COURSE_CODE, occ.courseCode)
                    putExtra(EXTRA_SESSION_LABEL, occ.sessionLabel)
                    putExtra(EXTRA_TIME_LABEL, occ.timeLabel)
                    putExtra(EXTRA_DATE_LABEL, occ.dateLabel)
                    putExtra(EXTRA_ROOM, occ.room)
                    putExtra(EXTRA_CAMPUS, occ.campus)
                    putExtra(EXTRA_NOTE, occ.note)
                    putExtra(EXTRA_IS_1H, isOneHour)
                    putExtra(EXTRA_NOTIF_ID, reqCode)
                }
                val pi = PendingIntent.getBroadcast(
                    appCtx,
                    reqCode,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
                )
                scheduleSingleAlarm(alarmManager, triggerAt, pi)
                armedCodes += reqCode.toString()
            }
        }

        store.saveScheduledAlarmCodes(armedCodes)
        return armedCodes.size
    }

    private fun scheduleSingleAlarm(
        alarmManager: AlarmManager,
        triggerAtMs: Long,
        pendingIntent: PendingIntent,
    ) {
        val canUseExact = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            alarmManager.canScheduleExactAlarms()
        } else {
            true
        }
        try {
            if (canUseExact) {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pendingIntent)
            } else {
                alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pendingIntent)
            }
        } catch (_: SecurityException) {
            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pendingIntent)
        }
    }

    internal fun handleAlarmIntent(context: Context, intent: Intent) {
        val courseName = intent.getStringExtra(EXTRA_COURSE_NAME).orEmpty()
        if (courseName.isBlank()) return
        HubNotificationManager.notifyClassReminder(
            context = context,
            courseName = courseName,
            courseCode = intent.getStringExtra(EXTRA_COURSE_CODE).orEmpty(),
            sessionLabel = intent.getStringExtra(EXTRA_SESSION_LABEL).orEmpty().ifBlank { "Ca học" },
            timeLabel = intent.getStringExtra(EXTRA_TIME_LABEL).orEmpty().ifBlank { "07:00" },
            dateLabel = intent.getStringExtra(EXTRA_DATE_LABEL).orEmpty(),
            room = intent.getStringExtra(EXTRA_ROOM).orEmpty(),
            campus = intent.getStringExtra(EXTRA_CAMPUS).orEmpty(),
            note = intent.getStringExtra(EXTRA_NOTE).orEmpty(),
            isOneHour = intent.getBooleanExtra(EXTRA_IS_1H, false),
            notificationId = intent.getIntExtra(EXTRA_NOTIF_ID, 77001),
        )
        // Replenish rolling window for upcoming sessions
        rescheduleAll(context)
    }
}

class ScheduleAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        if (intent == null) return
        ScheduleAlarmScheduler.handleAlarmIntent(context.applicationContext, intent)
    }
}

class BootCompletedReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        val action = intent?.action ?: return
        if (action == Intent.ACTION_BOOT_COMPLETED ||
            action == Intent.ACTION_MY_PACKAGE_REPLACED ||
            action == Intent.ACTION_TIMEZONE_CHANGED ||
            action == Intent.ACTION_TIME_CHANGED
        ) {
            val appCtx = context.applicationContext
            HubNotificationManager.createChannels(appCtx)
            HubSyncCoordinator.applyScheduling(appCtx)
            ScheduleAlarmScheduler.rescheduleAll(appCtx)
        }
    }
}
