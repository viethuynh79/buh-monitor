package vn.hub.news.model

import kotlinx.serialization.Serializable
import java.text.Normalizer
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter

@Serializable
data class AuthorInfo(
    val name: String = "Huynh Viet",
    val fbUrl: String = "https://www.facebook.com/profile.php?id=61591547874181",
)

@Serializable
data class SourceMeta(
    val key: String = "",
    val code: String = "",
    val name: String = "",
    val shortName: String = "",
    val emoji: String = "",
    val url: String = "",
    val priority: Int = 99,
)

@Serializable
data class PortalHealth(
    val key: String = "",
    val ok: Boolean = false,
    val fallback: Boolean = false,
    val ms: Long = 0,
    val count: Int = 0,
    val latestDate: String = "—",
    val error: String = "",
)

@Serializable
data class AdminAnnouncement(
    val id: String = "",
    val text: String = "",
    val urgent: Boolean = false,
    val createdAt: Long = 0,
    val label: String = "",
    val author: String = "Huynh Viet",
)

@Serializable
data class NewsItem(
    val uid: String = "",
    val id: String = "",
    val code: String = "",
    val source: String = "",
    val sourceName: String = "",
    val sourceShort: String = "",
    val sourceEmoji: String = "",
    val priority: Int = 99,
    val title: String = "",
    val date: String = "",
    val ts: Long = 0,
    val url: String = "",
    val topicKey: String = "general",
    val topicLabel: String = "Thông báo HUB",
    val topicTag: String = "#ThongBaoHUB",
    val urgent: Boolean = false,
    val alsoIn: List<String> = emptyList(),
)

@Serializable
data class NewsFeedResponse(
    val ok: Boolean = false,
    val brand: String = "HUB News",
    val fetchedAt: String = "",
    val savedAt: Long = 0,
    val author: AuthorInfo = AuthorInfo(),
    val sources: List<SourceMeta> = emptyList(),
    val health: List<PortalHealth> = emptyList(),
    val announcements: List<AdminAnnouncement> = emptyList(),
    val total: Int = 0,
    val items: List<NewsItem> = emptyList(),
)

@Serializable
data class ExtraLink(
    val url: String = "",
    val label: String = "",
)

@Serializable
data class ArticleDetail(
    val code: String = "",
    val id: String = "",
    val source: String = "",
    val sourceName: String = "",
    val sourceEmoji: String = "",
    val title: String = "",
    val date: String = "",
    val sender: String = "",
    val url: String = "",
    val webUrl: String = "",
    val bodyText: String = "",
    val deadline: String = "",
    val topicKey: String = "general",
    val topicLabel: String = "Thông báo HUB",
    val topicTag: String = "#ThongBaoHUB",
    val urgent: Boolean = false,
    val pdfs: List<String> = emptyList(),
    val downloads: List<String> = emptyList(),
    val extraLinks: List<ExtraLink> = emptyList(),
)

@Serializable
data class ArticleDetailResponse(
    val ok: Boolean = false,
    val error: String = "",
    val detail: ArticleDetail? = null,
)

@Serializable
data class StatusResponse(
    val ok: Boolean = false,
    val brand: String = "HUB News",
    val fetchedAt: String = "",
    val okCount: Int = 0,
    val totalSources: Int = 7,
    val totalItems: Int = 0,
    val sources: List<SourceMeta> = emptyList(),
    val health: List<PortalHealth> = emptyList(),
)

enum class ThemeMode(val key: String, val label: String) {
    SYSTEM("system", "Hệ thống"),
    LIGHT("light", "Sáng"),
    DARK("dark", "Tối");

    companion object {
        fun fromKey(key: String?): ThemeMode = entries.firstOrNull { it.key == key } ?: SYSTEM
    }
}

enum class TimeFilter(val days: Int?, val label: String) {
    LATEST(null, "Mới nhất"),
    DAYS_7(7, "7 ngày"),
    DAYS_30(30, "30 ngày"),
}

data class TopicFilter(
    val key: String,
    val label: String,
)

data class StudentUtility(
    val title: String,
    val subtitle: String,
    val url: String,
)

data class AppPreferences(
    val notificationsEnabled: Boolean = true,
    val fastFiveMinMode: Boolean = false,
    val urgentOnly: Boolean = false,
    val mutedSources: Set<String> = emptySet(),
    val themeMode: ThemeMode = ThemeMode.SYSTEM,
    val lastSyncAtLabel: String = "Chưa kiểm tra",
    val lastSyncNewCount: Int = 0,
)

object HubCatalog {
    const val AUTHOR_NAME = "Huynh Viet"
    const val AUTHOR_FB_URL = "https://www.facebook.com/profile.php?id=61591547874181"

    val DEFAULT_SOURCES = listOf(
        SourceMeta("online", "onl", "Online HUB", "Online HUB", "🏛️", "https://online.hub.edu.vn/", 1),
        SourceMeta("ktdbcl", "kt", "Phòng Khảo thí & ĐBCL", "Khảo thí & ĐBCL", "📝", "https://phongktdbcl.hub.edu.vn/thong-bao", 2),
        SourceMeta("daotao", "dt", "Phòng Đào tạo", "Phòng Đào tạo", "🎓", "https://phongdaotao.hub.edu.vn/thong-bao", 3),
        SourceMeta("daotao_news", "dtn", "Đào tạo · Tin & Thực tập", "Đào tạo (Tin)", "📰", "https://phongdaotao.hub.edu.vn/", 4),
        SourceMeta("scc", "scc", "Trung tâm SV (SCC)", "Trung tâm SV", "🤝", "https://scc.hub.edu.vn/thong-bao", 5),
        SourceMeta("hub", "hub", "Cổng Chính HUB", "Cổng Chính HUB", "🏫", "https://hub.edu.vn/thong-bao", 6),
        SourceMeta("ketoan", "ktc", "Tài chính - Kế toán", "Tài chính - KT", "💰", "https://phongketoan.hub.edu.vn/thong-bao", 7),
    )

    val TOPICS = listOf(
        TopicFilter("all", "Tất cả chủ đề"),
        TopicFilter("urgent", "Khẩn & Lưu ý"),
        TopicFilter("exam", "Lịch thi"),
        TopicFilter("tuition", "Học phí"),
        TopicFilter("scholar", "Học bổng"),
        TopicFilter("grad", "Tốt nghiệp"),
        TopicFilter("reg", "Đào tạo"),
        TopicFilter("student", "Sinh viên"),
    )

    val QUICK_KEYWORDS = listOf(
        "lich thi",
        "hoc bong",
        "hoc phi",
        "tot nghiep",
        "thuc tap",
        "dang ky",
        "phuc khao",
        "tieng anh",
    )

    val UTILITIES = listOf(
        StudentUtility("Online HUB", "Cổng thông tin sinh viên #1", "https://online.hub.edu.vn/"),
        StudentUtility("LMS HUB", "Hệ thống học tập trực tuyến", "https://lms.hub.edu.vn/"),
        StudentUtility("Đăng ký tín chỉ", "Đăng ký học phần trực tuyến", "https://dangkytinchi.hub.edu.vn/"),
        StudentUtility("eStudent", "Cổng dịch vụ sinh viên HUB", "https://estudent.hub.edu.vn/"),
        StudentUtility("Thư viện HUB", "Tài liệu & giáo trình số", "https://library.hub.edu.vn/"),
        StudentUtility("Tra cứu văn bằng", "Xác thực văn bằng tốt nghiệp", "https://hub.edu.vn/tra-cuu-van-bang"),
    )
}

fun stripVietnameseAccents(input: String): String {
    val replaced = input.replace('đ', 'd').replace('Đ', 'D')
    val normalized = Normalizer.normalize(replaced, Normalizer.Form.NFD)
    return normalized.replace(Regex("\\p{InCombiningDiacriticalMarks}+"), "").lowercase()
}

fun prettyAttachmentName(url: String, index: Int): String {
    return try {
        val raw = java.net.URLDecoder.decode(url.substringAfterLast('/').substringBefore('?'), "UTF-8")
        val clean = raw
            .replace(Regex("^\\d{10,}-?\\d*[a-z]*-?", RegexOption.IGNORE_CASE), "")
            .replace(Regex("[_-]+"), " ")
            .replace(Regex("\\s+"), " ")
            .trim()
        when {
            clean.length >= 5 && clean.length > 34 -> clean.take(31) + "..."
            clean.length >= 5 -> clean
            else -> "Tài liệu #${index + 1}"
        }
    } catch (_: Exception) {
        "Tài liệu #${index + 1}"
    }
}

data class SyncDiffResult(
    val seeded: Boolean,
    val newItems: List<NewsItem>,
    val newAnnouncements: List<AdminAnnouncement>,
    val updatedSeenUids: Set<String>,
    val updatedSeenAnnIds: Set<String>,
)

object NewsDiffEngine {
    private const val MAX_SEEN = 450

    fun computeDiff(
        feedItems: List<NewsItem>,
        announcements: List<AdminAnnouncement>,
        previousSeenUids: Set<String>,
        previousSeenAnnIds: Set<String>,
        hasSeededBefore: Boolean,
        mutedSources: Set<String>,
        urgentOnly: Boolean,
    ): SyncDiffResult {
        val allIncomingUids = feedItems.mapNotNull { it.uid.ifBlank { null } }
        val allIncomingAnnIds = announcements.mapNotNull { it.id.ifBlank { null } }

        val mergedUids = (allIncomingUids + previousSeenUids).distinct().take(MAX_SEEN).toSet()
        val mergedAnnIds = (allIncomingAnnIds + previousSeenAnnIds).distinct().take(100).toSet()

        if (!hasSeededBefore) {
            return SyncDiffResult(
                seeded = true,
                newItems = emptyList(),
                newAnnouncements = emptyList(),
                updatedSeenUids = mergedUids,
                updatedSeenAnnIds = mergedAnnIds,
            )
        }

        val freshItems = feedItems.filter { item ->
            item.uid.isNotBlank() &&
                item.uid !in previousSeenUids &&
                item.source !in mutedSources &&
                (!urgentOnly || item.urgent)
        }

        val freshAnns = announcements.filter { ann ->
            ann.id.isNotBlank() && ann.id !in previousSeenAnnIds
        }

        return SyncDiffResult(
            seeded = false,
            newItems = freshItems,
            newAnnouncements = freshAnns,
            updatedSeenUids = mergedUids,
            updatedSeenAnnIds = mergedAnnIds,
        )
    }

    fun filterLocalItems(
        items: List<NewsItem>,
        selectedSource: String,
        selectedTopic: String,
        timeFilter: TimeFilter,
        query: String,
        nowMs: Long = System.currentTimeMillis(),
    ): List<NewsItem> {
        val cutoffTs = timeFilter.days?.let { days ->
            nowMs - days.toLong() * 86_400_000L
        }
        val normQuery = stripVietnameseAccents(query.trim())

        return items.filter { item ->
            val matchSource = selectedSource == "all" ||
                item.source == selectedSource ||
                selectedSource in item.alsoIn
            val matchTopic = when (selectedTopic) {
                "all" -> true
                "urgent" -> item.urgent
                else -> item.topicKey == selectedTopic
            }
            val matchTime = cutoffTs == null || item.ts == 0L || item.ts >= cutoffTs
            val matchQuery = normQuery.isBlank() ||
                stripVietnameseAccents(item.title).contains(normQuery) ||
                stripVietnameseAccents(item.sourceName).contains(normQuery)
            matchSource && matchTopic && matchTime && matchQuery
        }
    }
}

@Serializable
data class ClassScheduleItem(
    val id: String = "",
    val courseCode: String = "",
    val courseName: String = "",
    val dayOfWeek: Int = 2,
    val dayLabel: String = "Thứ 2",
    val session: String = "morning",
    val sessionLabel: String = "Ca Sáng",
    val startHour: Int = 7,
    val startMinute: Int = 0,
    val timeLabel: String = "07:00",
    val room: String = "",
    val campus: String = "",
    val startDate: String = "",
    val endDate: String = "",
    val excludedDates: List<String> = emptyList(),
    val note: String = "",
)

@Serializable
data class ScheduleOccurrence(
    val key: String = "",
    val classId: String = "",
    val courseCode: String = "",
    val courseName: String = "",
    val dateYmd: String = "",
    val dateLabel: String = "",
    val dayLabel: String = "",
    val session: String = "morning",
    val sessionLabel: String = "Ca Sáng",
    val timeLabel: String = "07:00",
    val room: String = "",
    val campus: String = "",
    val note: String = "",
    val classStartMs: Long = 0L,
    val remind12hMs: Long = 0L,
    val remind30mMs: Long = 0L,
    val remind12hLabel: String = "",
    val remind30mLabel: String = "",
)

@Serializable
data class ScheduleParseResponse(
    val ok: Boolean = false,
    val error: String = "",
    val fileName: String = "",
    val count: Int = 0,
    val morningStart: String = "07:00",
    val afternoonStart: String = "13:00",
    val classes: List<ClassScheduleItem> = emptyList(),
)

object ScheduleReminderEngine {
    val VN_ZONE: ZoneId = ZoneId.of("Asia/Ho_Chi_Minh")
    const val MORNING_HOUR = 7
    const val AFTERNOON_HOUR = 13
    const val EVENING_HOUR = 18
    const val REMIND_12H_MS = 12L * 3600L * 1000L
    const val REMIND_30M_MS = 30L * 60L * 1000L

    private val ymdFormatter = DateTimeFormatter.ofPattern("yyyy-MM-dd")
    private val dmYFormatter = DateTimeFormatter.ofPattern("dd/MM/yyyy")
    private val hmDmFormatter = DateTimeFormatter.ofPattern("HH:mm · dd/MM")

    fun dayLabelFor(dayOfWeek: Int): String = when (dayOfWeek) {
        2 -> "Thứ 2"
        3 -> "Thứ 3"
        4 -> "Thứ 4"
        5 -> "Thứ 5"
        6 -> "Thứ 6"
        7 -> "Thứ 7"
        8 -> "Chủ nhật"
        else -> "Thứ 2"
    }

    fun vnDayOfWeekFromJava(dow: DayOfWeek): Int = when (dow) {
        DayOfWeek.MONDAY -> 2
        DayOfWeek.TUESDAY -> 3
        DayOfWeek.WEDNESDAY -> 4
        DayOfWeek.THURSDAY -> 5
        DayOfWeek.FRIDAY -> 6
        DayOfWeek.SATURDAY -> 7
        DayOfWeek.SUNDAY -> 8
    }

    fun buildManualClass(
        courseName: String,
        courseCode: String = "",
        dayOfWeek: Int = 2,
        session: String = "morning",
        room: String = "",
        campus: String = "",
        startDate: String = "",
        endDate: String = "",
        note: String = "",
    ): ClassScheduleItem {
        val (hour, label) = when (session) {
            "afternoon" -> AFTERNOON_HOUR to "Ca Chiều"
            "evening" -> EVENING_HOUR to "Ca Tối"
            else -> MORNING_HOUR to "Ca Sáng"
        }
        val cleanSession = when (session) {
            "afternoon", "evening" -> session
            else -> "morning"
        }
        val safeDow = dayOfWeek.coerceIn(2, 8)
        val timeText = "%02d:00".format(hour)
        return ClassScheduleItem(
            id = "manual_${System.currentTimeMillis()}_${(100..999).random()}",
            courseCode = courseCode.trim(),
            courseName = courseName.trim(),
            dayOfWeek = safeDow,
            dayLabel = dayLabelFor(safeDow),
            session = cleanSession,
            sessionLabel = label,
            startHour = hour,
            startMinute = 0,
            timeLabel = timeText,
            room = room.trim(),
            campus = campus.trim(),
            startDate = startDate.trim(),
            endDate = endDate.trim(),
            excludedDates = emptyList(),
            note = note.trim(),
        )
    }

    fun generateUpcoming(
        classes: List<ClassScheduleItem>,
        nowMs: Long = System.currentTimeMillis(),
        maxDays: Int = 210,
        maxCount: Int = 60,
    ): List<ScheduleOccurrence> {
        if (classes.isEmpty()) return emptyList()
        val nowZoned = Instant.ofEpochMilli(nowMs).atZone(VN_ZONE)
        val today = nowZoned.toLocalDate()
        val out = mutableListOf<ScheduleOccurrence>()

        for (offset in 0..maxDays) {
            val date = today.plusDays(offset.toLong())
            val ymd = date.format(ymdFormatter)
            val dateLabel = date.format(dmYFormatter)
            val vnDow = vnDayOfWeekFromJava(date.dayOfWeek)

            for (cls in classes) {
                if (cls.dayOfWeek != vnDow) continue
                if (cls.startDate.isNotBlank() && ymd < cls.startDate) continue
                if (cls.endDate.isNotBlank() && ymd > cls.endDate) continue
                if (ymd in cls.excludedDates) continue

                val startHour = when {
                    cls.startHour in 0..23 -> cls.startHour
                    cls.session == "afternoon" -> AFTERNOON_HOUR
                    cls.session == "evening" -> EVENING_HOUR
                    else -> MORNING_HOUR
                }
                val startMin = cls.startMinute.coerceIn(0, 59)
                val classZdt = ZonedDateTime.of(date, LocalTime.of(startHour, startMin), VN_ZONE)
                val classStartMs = classZdt.toInstant().toEpochMilli()
                if (classStartMs <= nowMs) continue

                val r12Ms = classStartMs - REMIND_12H_MS
                val r30Ms = classStartMs - REMIND_30M_MS
                val r12Label = Instant.ofEpochMilli(r12Ms).atZone(VN_ZONE).format(hmDmFormatter)
                val r30Label = Instant.ofEpochMilli(r30Ms).atZone(VN_ZONE).format(hmDmFormatter)
                val timeLabel = cls.timeLabel.ifBlank { "%02d:%02d".format(startHour, startMin) }

                out += ScheduleOccurrence(
                    key = "${cls.id}_$ymd",
                    classId = cls.id,
                    courseCode = cls.courseCode,
                    courseName = cls.courseName,
                    dateYmd = ymd,
                    dateLabel = dateLabel,
                    dayLabel = cls.dayLabel.ifBlank { dayLabelFor(vnDow) },
                    session = cls.session,
                    sessionLabel = cls.sessionLabel.ifBlank {
                        when (cls.session) {
                            "afternoon" -> "Ca Chiều"
                            "evening" -> "Ca Tối"
                            else -> "Ca Sáng"
                        }
                    },
                    timeLabel = timeLabel,
                    room = cls.room,
                    campus = cls.campus,
                    note = cls.note,
                    classStartMs = classStartMs,
                    remind12hMs = r12Ms,
                    remind30mMs = r30Ms,
                    remind12hLabel = r12Label,
                    remind30mLabel = r30Label,
                )
            }
            if (out.size >= maxCount * 2) break
        }

        return out
            .sortedWith(compareBy<ScheduleOccurrence> { it.classStartMs }.thenBy { it.courseName })
            .take(maxCount)
    }

    fun formatCountdown(targetMs: Long, nowMs: Long = System.currentTimeMillis()): String {
        val diffMin = ((targetMs - nowMs) / 60_000L).coerceAtLeast(1L)
        val days = diffMin / (24L * 60L)
        val hours = (diffMin % (24L * 60L)) / 60L
        val mins = diffMin % 60L
        return when {
            days > 0 -> if (hours > 0) "Còn $days ngày $hours giờ" else "Còn $days ngày"
            hours > 0 -> if (mins > 0) "Còn $hours giờ $mins phút" else "Còn $hours giờ"
            else -> "Còn $mins phút"
        }
    }
}
