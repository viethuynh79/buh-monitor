import Foundation

struct AuthorInfo: Codable, Equatable {
    var name: String = "Huynh Viet"
    var fbUrl: String = "https://www.facebook.com/profile.php?id=61591547874181"
}

struct SourceMeta: Codable, Identifiable, Equatable {
    var key: String
    var code: String
    var name: String
    var shortName: String
    var emoji: String
    var url: String
    var priority: Int

    var id: String { key }
}

struct PortalHealth: Codable, Identifiable, Equatable {
    var key: String
    var ok: Bool
    var fallback: Bool
    var ms: Int
    var count: Int
    var latestDate: String
    var error: String

    var id: String { key }
}

struct AdminAnnouncement: Codable, Identifiable, Equatable {
    var id: String
    var text: String
    var urgent: Bool
    var createdAt: Int64
    var label: String
    var author: String
}

struct NewsItem: Codable, Identifiable, Equatable {
    var uid: String
    var id: String
    var code: String
    var source: String
    var sourceName: String
    var sourceShort: String
    var sourceEmoji: String
    var priority: Int
    var title: String
    var date: String
    var ts: Int64
    var url: String
    var topicKey: String
    var topicLabel: String
    var topicTag: String
    var urgent: Bool
    var alsoIn: [String]

    enum CodingKeys: String, CodingKey {
        case uid, id, code, source, sourceName, sourceShort, sourceEmoji, priority
        case title, date, ts, url, topicKey, topicLabel, topicTag, urgent, alsoIn
    }

    init(
        uid: String = "",
        id: String = "",
        code: String = "",
        source: String = "",
        sourceName: String = "",
        sourceShort: String = "",
        sourceEmoji: String = "",
        priority: Int = 99,
        title: String = "",
        date: String = "",
        ts: Int64 = 0,
        url: String = "",
        topicKey: String = "general",
        topicLabel: String = "Thông báo HUB",
        topicTag: String = "#ThongBaoHUB",
        urgent: Bool = false,
        alsoIn: [String] = []
    ) {
        self.uid = uid
        self.id = id
        self.code = code
        self.source = source
        self.sourceName = sourceName
        self.sourceShort = sourceShort
        self.sourceEmoji = sourceEmoji
        self.priority = priority
        self.title = title
        self.date = date
        self.ts = ts
        self.url = url
        self.topicKey = topicKey
        self.topicLabel = topicLabel
        self.topicTag = topicTag
        self.urgent = urgent
        self.alsoIn = alsoIn
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        uid = (try? c.decode(String.self, forKey: .uid)) ?? ""
        id = (try? c.decode(String.self, forKey: .id)) ?? ""
        code = (try? c.decode(String.self, forKey: .code)) ?? ""
        source = (try? c.decode(String.self, forKey: .source)) ?? ""
        sourceName = (try? c.decode(String.self, forKey: .sourceName)) ?? ""
        sourceShort = (try? c.decode(String.self, forKey: .sourceShort)) ?? ""
        sourceEmoji = (try? c.decode(String.self, forKey: .sourceEmoji)) ?? ""
        priority = (try? c.decode(Int.self, forKey: .priority)) ?? 99
        title = (try? c.decode(String.self, forKey: .title)) ?? ""
        date = (try? c.decode(String.self, forKey: .date)) ?? ""
        ts = (try? c.decode(Int64.self, forKey: .ts)) ?? 0
        url = (try? c.decode(String.self, forKey: .url)) ?? ""
        topicKey = (try? c.decode(String.self, forKey: .topicKey)) ?? "general"
        topicLabel = (try? c.decode(String.self, forKey: .topicLabel)) ?? "Thông báo HUB"
        topicTag = (try? c.decode(String.self, forKey: .topicTag)) ?? "#ThongBaoHUB"
        urgent = (try? c.decode(Bool.self, forKey: .urgent)) ?? false
        alsoIn = (try? c.decode([String].self, forKey: .alsoIn)) ?? []
    }
}

struct NewsFeedResponse: Codable {
    var ok: Bool
    var brand: String?
    var fetchedAt: String?
    var savedAt: Int64?
    var author: AuthorInfo?
    var sources: [SourceMeta]?
    var health: [PortalHealth]?
    var announcements: [AdminAnnouncement]?
    var total: Int?
    var items: [NewsItem]?
}

struct ExtraLink: Codable, Identifiable, Equatable {
    var url: String
    var label: String
    var id: String { url }
}

struct ArticleDetail: Codable, Equatable {
    var code: String
    var id: String
    var source: String
    var sourceName: String
    var sourceEmoji: String
    var title: String
    var date: String
    var sender: String
    var url: String
    var webUrl: String
    var bodyText: String
    var deadline: String
    var topicKey: String
    var topicLabel: String
    var topicTag: String
    var urgent: Bool
    var pdfs: [String]
    var downloads: [String]
    var extraLinks: [ExtraLink]

    enum CodingKeys: String, CodingKey {
        case code, id, source, sourceName, sourceEmoji, title, date, sender
        case url, webUrl, bodyText, deadline, topicKey, topicLabel, topicTag
        case urgent, pdfs, downloads, extraLinks
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        code = (try? c.decode(String.self, forKey: .code)) ?? ""
        id = (try? c.decode(String.self, forKey: .id)) ?? ""
        source = (try? c.decode(String.self, forKey: .source)) ?? ""
        sourceName = (try? c.decode(String.self, forKey: .sourceName)) ?? ""
        sourceEmoji = (try? c.decode(String.self, forKey: .sourceEmoji)) ?? ""
        title = (try? c.decode(String.self, forKey: .title)) ?? ""
        date = (try? c.decode(String.self, forKey: .date)) ?? ""
        sender = (try? c.decode(String.self, forKey: .sender)) ?? ""
        url = (try? c.decode(String.self, forKey: .url)) ?? ""
        webUrl = (try? c.decode(String.self, forKey: .webUrl)) ?? ""
        bodyText = (try? c.decode(String.self, forKey: .bodyText)) ?? ""
        deadline = (try? c.decode(String.self, forKey: .deadline)) ?? ""
        topicKey = (try? c.decode(String.self, forKey: .topicKey)) ?? "general"
        topicLabel = (try? c.decode(String.self, forKey: .topicLabel)) ?? "Thông báo HUB"
        topicTag = (try? c.decode(String.self, forKey: .topicTag)) ?? "#ThongBaoHUB"
        urgent = (try? c.decode(Bool.self, forKey: .urgent)) ?? false
        pdfs = (try? c.decode([String].self, forKey: .pdfs)) ?? []
        downloads = (try? c.decode([String].self, forKey: .downloads)) ?? []
        extraLinks = (try? c.decode([ExtraLink].self, forKey: .extraLinks)) ?? []
    }
}

struct ArticleDetailResponse: Codable {
    var ok: Bool
    var error: String?
    var detail: ArticleDetail?
}

struct StatusResponse: Codable {
    var ok: Bool
    var brand: String?
    var fetchedAt: String?
    var okCount: Int?
    var totalSources: Int?
    var totalItems: Int?
    var sources: [SourceMeta]?
    var health: [PortalHealth]?
}

enum ThemeMode: String, CaseIterable, Identifiable {
    case system = "system"
    case light = "light"
    case dark = "dark"

    var id: String { rawValue }

    var label: String {
        switch self {
        case .system: return "Hệ thống"
        case .light: return "Sáng"
        case .dark: return "Tối"
        }
    }
}

enum TimeFilter: String, CaseIterable, Identifiable {
    case latest = "latest"
    case days7 = "7"
    case days30 = "30"

    var id: String { rawValue }

    var days: Int? {
        switch self {
        case .latest: return nil
        case .days7: return 7
        case .days30: return 30
        }
    }

    var label: String {
        switch self {
        case .latest: return "Mới nhất"
        case .days7: return "7 ngày"
        case .days30: return "30 ngày"
        }
    }
}

struct TopicFilter: Identifiable, Equatable {
    let key: String
    let label: String
    var id: String { key }
}

struct StudentUtility: Identifiable, Equatable {
    let title: String
    let subtitle: String
    let url: String
    var id: String { url }
}

struct AppPreferences: Equatable {
    var notificationsEnabled: Bool = true
    var urgentOnly: Bool = false
    var mutedSources: Set<String> = []
    var themeMode: ThemeMode = .system
    var lastSyncAtLabel: String = "Chưa kiểm tra"
    var lastSyncNewCount: Int = 0
}

enum HubCatalog {
    static let apiBaseURL = "https://buh-monitor.khanhvietcyber.workers.dev"
    static let authorName = "Huynh Viet"
    static let authorFacebookURL = "https://www.facebook.com/profile.php?id=61591547874181"
    static let bgRefreshIdentifier = "vn.hub.news.refresh"

    static let defaultSources: [SourceMeta] = [
        SourceMeta(key: "online", code: "onl", name: "Online HUB", shortName: "Online HUB", emoji: "🏛️", url: "https://online.hub.edu.vn/", priority: 1),
        SourceMeta(key: "ktdbcl", code: "kt", name: "Phòng Khảo thí & ĐBCL", shortName: "Khảo thí & ĐBCL", emoji: "📝", url: "https://phongktdbcl.hub.edu.vn/thong-bao", priority: 2),
        SourceMeta(key: "daotao", code: "dt", name: "Phòng Đào tạo", shortName: "Phòng Đào tạo", emoji: "🎓", url: "https://phongdaotao.hub.edu.vn/thong-bao", priority: 3),
        SourceMeta(key: "daotao_news", code: "dtn", name: "Đào tạo · Tin & Thực tập", shortName: "Đào tạo (Tin)", emoji: "📰", url: "https://phongdaotao.hub.edu.vn/", priority: 4),
        SourceMeta(key: "scc", code: "scc", name: "Trung tâm SV (SCC)", shortName: "Trung tâm SV", emoji: "🤝", url: "https://scc.hub.edu.vn/thong-bao", priority: 5),
        SourceMeta(key: "hub", code: "hub", name: "Cổng Chính HUB", shortName: "Cổng Chính HUB", emoji: "🏫", url: "https://hub.edu.vn/thong-bao", priority: 6),
        SourceMeta(key: "ketoan", code: "ktc", name: "Tài chính - Kế toán", shortName: "Tài chính - KT", emoji: "💰", url: "https://phongketoan.hub.edu.vn/thong-bao", priority: 7),
    ]

    static let topics: [TopicFilter] = [
        TopicFilter(key: "all", label: "Tất cả chủ đề"),
        TopicFilter(key: "urgent", label: "Khẩn & Lưu ý"),
        TopicFilter(key: "exam", label: "Lịch thi"),
        TopicFilter(key: "tuition", label: "Học phí"),
        TopicFilter(key: "scholar", label: "Học bổng"),
        TopicFilter(key: "grad", label: "Tốt nghiệp"),
        TopicFilter(key: "reg", label: "Đào tạo"),
        TopicFilter(key: "student", label: "Sinh viên"),
    ]

    static let quickKeywords: [String] = [
        "lich thi", "hoc bong", "hoc phi", "tot nghiep",
        "thuc tap", "dang ky", "phuc khao", "tieng anh",
    ]

    static let utilities: [StudentUtility] = [
        StudentUtility(title: "Online HUB", subtitle: "Cổng thông tin sinh viên #1", url: "https://online.hub.edu.vn/"),
        StudentUtility(title: "LMS HUB", subtitle: "Hệ thống học tập trực tuyến", url: "https://lms.hub.edu.vn/"),
        StudentUtility(title: "Đăng ký tín chỉ", subtitle: "Đăng ký học phần trực tuyến", url: "https://dangkytinchi.hub.edu.vn/"),
        StudentUtility(title: "eStudent", subtitle: "Cổng dịch vụ sinh viên HUB", url: "https://estudent.hub.edu.vn/"),
        StudentUtility(title: "Thư viện HUB", subtitle: "Tài liệu & giáo trình số", url: "https://library.hub.edu.vn/"),
        StudentUtility(title: "Tra cứu văn bằng", subtitle: "Xác thực văn bằng tốt nghiệp", url: "https://hub.edu.vn/tra-cuu-van-bang"),
    ]
}

func stripVietnameseAccents(_ input: String) -> String {
    let replaced = input
        .replacingOccurrences(of: "đ", with: "d")
        .replacingOccurrences(of: "Đ", with: "D")
    return replaced.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "vi_VN"))
}

func prettyAttachmentName(_ urlString: String, index: Int) -> String {
    let tail = urlString.components(separatedBy: "/").last ?? ""
    let cleanPart = tail.components(separatedBy: "?").first ?? ""
    let decoded = cleanPart.removingPercentEncoding ?? cleanPart
    let stripped = decoded
        .replacingOccurrences(of: #"^\d{10,}-?\d*[a-zA-Z]*-?"#, with: "", options: .regularExpression)
        .replacingOccurrences(of: #"[_-]+"#, with: " ", options: .regularExpression)
        .replacingOccurrences(of: #"\s+"#, with: " ", options: .regularExpression)
        .trimmingCharacters(in: .whitespacesAndNewlines)
    if stripped.count >= 5 {
        return stripped.count > 36 ? String(stripped.prefix(33)) + "..." : stripped
    }
    return "Tài liệu #\(index + 1)"
}

struct SyncDiffResult {
    let seeded: Bool
    let newItems: [NewsItem]
    let newAnnouncements: [AdminAnnouncement]
    let updatedSeenUids: Set<String>
    let updatedSeenAnnIds: Set<String>
}

enum NewsDiffEngine {
    static let maxSeen = 450

    static func computeDiff(
        feedItems: [NewsItem],
        announcements: [AdminAnnouncement],
        previousSeenUids: Set<String>,
        previousSeenAnnIds: Set<String>,
        hasSeededBefore: Bool,
        mutedSources: Set<String>,
        urgentOnly: Bool
    ) -> SyncDiffResult {
        let incomingUids = feedItems.map(\.uid).filter { !$0.isEmpty }
        let incomingAnnIds = announcements.map(\.id).filter { !$0.isEmpty }

        var mergedUidArr: [String] = []
        var seenSet = Set<String>()
        for u in incomingUids + Array(previousSeenUids) where seenSet.insert(u).inserted {
            mergedUidArr.append(u)
            if mergedUidArr.count >= maxSeen { break }
        }
        let mergedUids = Set(mergedUidArr)

        var mergedAnnArr: [String] = []
        var seenAnnSet = Set<String>()
        for a in incomingAnnIds + Array(previousSeenAnnIds) where seenAnnSet.insert(a).inserted {
            mergedAnnArr.append(a)
            if mergedAnnArr.count >= 100 { break }
        }
        let mergedAnnIds = Set(mergedAnnArr)

        if !hasSeededBefore {
            return SyncDiffResult(
                seeded: true,
                newItems: [],
                newAnnouncements: [],
                updatedSeenUids: mergedUids,
                updatedSeenAnnIds: mergedAnnIds
            )
        }

        let freshItems = feedItems.filter { item in
            !item.uid.isEmpty &&
                !previousSeenUids.contains(item.uid) &&
                !mutedSources.contains(item.source) &&
                (!urgentOnly || item.urgent)
        }

        let freshAnns = announcements.filter { ann in
            !ann.id.isEmpty && !previousSeenAnnIds.contains(ann.id)
        }

        return SyncDiffResult(
            seeded: false,
            newItems: freshItems,
            newAnnouncements: freshAnns,
            updatedSeenUids: mergedUids,
            updatedSeenAnnIds: mergedAnnIds
        )
    }

    static func filterItems(
        items: [NewsItem],
        normalizedIndex: [String: String] = [:],
        selectedSource: String,
        selectedTopic: String,
        timeFilter: TimeFilter,
        query: String,
        nowMs: Int64 = Int64(Date().timeIntervalSince1970 * 1000)
    ) -> [NewsItem] {
        let cutoffTs: Int64? = timeFilter.days.map { days in
            nowMs - Int64(days) * 86_400_000
        }
        let normQuery = stripVietnameseAccents(query.trimmingCharacters(in: .whitespacesAndNewlines))

        return items.filter { item in
            let matchSource = selectedSource == "all" ||
                item.source == selectedSource ||
                item.alsoIn.contains(selectedSource)
            let matchTopic: Bool
            switch selectedTopic {
            case "all": matchTopic = true
            case "urgent": matchTopic = item.urgent
            default: matchTopic = item.topicKey == selectedTopic
            }
            let matchTime = cutoffTs == nil || item.ts == 0 || item.ts >= cutoffTs!
            let matchQuery: Bool
            if normQuery.isEmpty {
                matchQuery = true
            } else {
                let hay = normalizedIndex[item.uid] ?? stripVietnameseAccents("\(item.title) \(item.sourceName)")
                matchQuery = hay.contains(normQuery)
            }
            return matchSource && matchTopic && matchTime && matchQuery
        }
    }
}

// MARK: - Personal Class Schedule & 12h / 30m Reminder Engine

struct ClassScheduleItem: Codable, Identifiable, Equatable {
    var id: String
    var courseCode: String
    var courseName: String
    var dayOfWeek: Int       // 2..8 (2=Thứ 2 .. 7=Thứ 7, 8=Chủ nhật)
    var dayLabel: String
    var session: String      // "morning" | "afternoon" | "evening"
    var sessionLabel: String
    var startHour: Int
    var startMinute: Int
    var timeLabel: String
    var room: String
    var campus: String
    var startDate: String    // "YYYY-MM-DD" or ""
    var endDate: String      // "YYYY-MM-DD" or ""
    var excludedDates: [String]
    var note: String

    enum CodingKeys: String, CodingKey {
        case id, courseCode, courseName, dayOfWeek, dayLabel
        case session, sessionLabel, startHour, startMinute, timeLabel
        case room, campus, startDate, endDate, excludedDates, note
    }

    init(
        id: String = UUID().uuidString,
        courseCode: String = "",
        courseName: String = "",
        dayOfWeek: Int = 2,
        dayLabel: String = "Thứ 2",
        session: String = "morning",
        sessionLabel: String = "Ca Sáng",
        startHour: Int = 7,
        startMinute: Int = 0,
        timeLabel: String = "07:00",
        room: String = "",
        campus: String = "",
        startDate: String = "",
        endDate: String = "",
        excludedDates: [String] = [],
        note: String = ""
    ) {
        self.id = id
        self.courseCode = courseCode
        self.courseName = courseName
        self.dayOfWeek = dayOfWeek
        self.dayLabel = dayLabel
        self.session = session
        self.sessionLabel = sessionLabel
        self.startHour = startHour
        self.startMinute = startMinute
        self.timeLabel = timeLabel
        self.room = room
        self.campus = campus
        self.startDate = startDate
        self.endDate = endDate
        self.excludedDates = excludedDates
        self.note = note
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = (try? c.decode(String.self, forKey: .id)) ?? UUID().uuidString
        courseCode = (try? c.decode(String.self, forKey: .courseCode)) ?? ""
        courseName = (try? c.decode(String.self, forKey: .courseName)) ?? ""
        dayOfWeek = (try? c.decode(Int.self, forKey: .dayOfWeek)) ?? 2
        dayLabel = (try? c.decode(String.self, forKey: .dayLabel)) ?? ScheduleReminderEngine.dayLabel(for: dayOfWeek)
        session = (try? c.decode(String.self, forKey: .session)) ?? "morning"
        sessionLabel = (try? c.decode(String.self, forKey: .sessionLabel)) ?? (session == "afternoon" ? "Ca Chiều" : (session == "evening" ? "Ca Tối" : "Ca Sáng"))
        let defaultHour = session == "afternoon" ? 13 : (session == "evening" ? 18 : 7)
        startHour = (try? c.decode(Int.self, forKey: .startHour)) ?? defaultHour
        startMinute = (try? c.decode(Int.self, forKey: .startMinute)) ?? 0
        timeLabel = (try? c.decode(String.self, forKey: .timeLabel)) ?? String(format: "%02d:%02d", startHour, startMinute)
        room = (try? c.decode(String.self, forKey: .room)) ?? ""
        campus = (try? c.decode(String.self, forKey: .campus)) ?? ""
        startDate = (try? c.decode(String.self, forKey: .startDate)) ?? ""
        endDate = (try? c.decode(String.self, forKey: .endDate)) ?? ""
        excludedDates = (try? c.decode([String].self, forKey: .excludedDates)) ?? []
        note = (try? c.decode(String.self, forKey: .note)) ?? ""
    }
}

struct ScheduleOccurrence: Identifiable, Equatable {
    let key: String
    let classId: String
    let courseCode: String
    let courseName: String
    let dateYmd: String
    let dateLabel: String
    let dayLabel: String
    let session: String
    let sessionLabel: String
    let timeLabel: String
    let room: String
    let campus: String
    let note: String
    let classStartDate: Date
    let remind12hDate: Date
    let remind30mDate: Date
    let remind12hLabel: String
    let remind30mLabel: String

    var id: String { key }
}

struct ScheduleParseResponse: Codable {
    var ok: Bool
    var error: String?
    var fileName: String?
    var count: Int?
    var morningStart: String?
    var afternoonStart: String?
    var classes: [ClassScheduleItem]?
}

enum ScheduleReminderEngine {
    static let morningHour = 7
    static let afternoonHour = 13
    static let eveningHour = 18
    static let remind12hInterval: TimeInterval = 12 * 3600
    static let remind30mInterval: TimeInterval = 30 * 60

    static var vnTimeZone: TimeZone {
        TimeZone(identifier: "Asia/Ho_Chi_Minh") ?? TimeZone(secondsFromGMT: 7 * 3600)!
    }

    static var vnCalendar: Calendar {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = vnTimeZone
        return cal
    }

    static func dayLabel(for dayOfWeek: Int) -> String {
        switch dayOfWeek {
        case 2: return "Thứ 2"
        case 3: return "Thứ 3"
        case 4: return "Thứ 4"
        case 5: return "Thứ 5"
        case 6: return "Thứ 6"
        case 7: return "Thứ 7"
        case 8: return "Chủ nhật"
        default: return "Thứ 2"
        }
    }

    static func vnDayOfWeek(from appleWeekday: Int) -> Int {
        // Gregorian Calendar: Sunday = 1, Monday = 2 .. Saturday = 7
        return appleWeekday == 1 ? 8 : appleWeekday
    }

    static func buildManualClass(
        courseName: String,
        courseCode: String = "",
        dayOfWeek: Int = 2,
        session: String = "morning",
        room: String = "",
        campus: String = "",
        startDate: String = "",
        endDate: String = "",
        note: String = ""
    ) -> ClassScheduleItem {
        let cleanSession: String
        let hour: Int
        let sessLabel: String
        switch session {
        case "afternoon":
            cleanSession = "afternoon"
            hour = afternoonHour
            sessLabel = "Ca Chiều"
        case "evening":
            cleanSession = "evening"
            hour = eveningHour
            sessLabel = "Ca Tối"
        default:
            cleanSession = "morning"
            hour = morningHour
            sessLabel = "Ca Sáng"
        }
        let safeDow = min(max(dayOfWeek, 2), 8)
        return ClassScheduleItem(
            id: "manual_\(Int(Date().timeIntervalSince1970))_\(Int.random(in: 100...999))",
            courseCode: courseCode.trimmingCharacters(in: .whitespacesAndNewlines),
            courseName: courseName.trimmingCharacters(in: .whitespacesAndNewlines),
            dayOfWeek: safeDow,
            dayLabel: dayLabel(for: safeDow),
            session: cleanSession,
            sessionLabel: sessLabel,
            startHour: hour,
            startMinute: 0,
            timeLabel: String(format: "%02d:00", hour),
            room: room.trimmingCharacters(in: .whitespacesAndNewlines),
            campus: campus.trimmingCharacters(in: .whitespacesAndNewlines),
            startDate: startDate.trimmingCharacters(in: .whitespacesAndNewlines),
            endDate: endDate.trimmingCharacters(in: .whitespacesAndNewlines),
            excludedDates: [],
            note: note.trimmingCharacters(in: .whitespacesAndNewlines)
        )
    }

    static func generateUpcoming(
        classes: [ClassScheduleItem],
        now: Date = Date(),
        maxDays: Int = 210,
        maxCount: Int = 60
    ) -> [ScheduleOccurrence] {
        guard !classes.isEmpty else { return [] }
        let cal = vnCalendar
        let tz = vnTimeZone

        let ymdFmt = DateFormatter()
        ymdFmt.calendar = cal
        ymdFmt.timeZone = tz
        ymdFmt.locale = Locale(identifier: "en_US_POSIX")
        ymdFmt.dateFormat = "yyyy-MM-dd"

        let dmYFmt = DateFormatter()
        dmYFmt.calendar = cal
        dmYFmt.timeZone = tz
        dmYFmt.locale = Locale(identifier: "vi_VN")
        dmYFmt.dateFormat = "dd/MM/yyyy"

        let hmDmFmt = DateFormatter()
        hmDmFmt.calendar = cal
        hmDmFmt.timeZone = tz
        hmDmFmt.locale = Locale(identifier: "vi_VN")
        hmDmFmt.dateFormat = "HH:mm · dd/MM"

        let todayStart = cal.startOfDay(for: now)
        var out: [ScheduleOccurrence] = []

        for offset in 0...maxDays {
            guard let dayDate = cal.date(byAdding: .day, value: offset, to: todayStart) else { continue }
            let dayComps = cal.dateComponents([.year, .month, .day, .weekday], from: dayDate)
            guard let appleWd = dayComps.weekday else { continue }
            let vnDow = vnDayOfWeek(from: appleWd)
            let ymd = ymdFmt.string(from: dayDate)
            let dateLabel = dmYFmt.string(from: dayDate)

            for cls in classes {
                if cls.dayOfWeek != vnDow { continue }
                if !cls.startDate.isEmpty && ymd < cls.startDate { continue }
                if !cls.endDate.isEmpty && ymd > cls.endDate { continue }
                if cls.excludedDates.contains(ymd) { continue }

                let hour: Int
                if (0...23).contains(cls.startHour) {
                    hour = cls.startHour
                } else if cls.session == "afternoon" {
                    hour = afternoonHour
                } else if cls.session == "evening" {
                    hour = eveningHour
                } else {
                    hour = morningHour
                }
                let minute = min(max(cls.startMinute, 0), 59)

                var startComps = DateComponents()
                startComps.calendar = cal
                startComps.timeZone = tz
                startComps.year = dayComps.year
                startComps.month = dayComps.month
                startComps.day = dayComps.day
                startComps.hour = hour
                startComps.minute = minute
                startComps.second = 0

                guard let classStartDate = cal.date(from: startComps), classStartDate > now else {
                    continue
                }

                let r12Date = classStartDate.addingTimeInterval(-remind12hInterval)
                let r30Date = classStartDate.addingTimeInterval(-remind30mInterval)
                let timeLabel = cls.timeLabel.isEmpty ? String(format: "%02d:%02d", hour, minute) : cls.timeLabel
                let sessLabel = cls.sessionLabel.isEmpty
                    ? (cls.session == "afternoon" ? "Ca Chiều" : (cls.session == "evening" ? "Ca Tối" : "Ca Sáng"))
                    : cls.sessionLabel

                out.append(
                    ScheduleOccurrence(
                        key: "\(cls.id)_\(ymd)",
                        classId: cls.id,
                        courseCode: cls.courseCode,
                        courseName: cls.courseName,
                        dateYmd: ymd,
                        dateLabel: dateLabel,
                        dayLabel: cls.dayLabel.isEmpty ? dayLabel(for: vnDow) : cls.dayLabel,
                        session: cls.session,
                        sessionLabel: sessLabel,
                        timeLabel: timeLabel,
                        room: cls.room,
                        campus: cls.campus,
                        note: cls.note,
                        classStartDate: classStartDate,
                        remind12hDate: r12Date,
                        remind30mDate: r30Date,
                        remind12hLabel: hmDmFmt.string(from: r12Date),
                        remind30mLabel: hmDmFmt.string(from: r30Date)
                    )
                )
            }
            if out.count >= maxCount * 2 { break }
        }

        out.sort { lhs, rhs in
            if lhs.classStartDate != rhs.classStartDate {
                return lhs.classStartDate < rhs.classStartDate
            }
            return lhs.courseName < rhs.courseName
        }
        return Array(out.prefix(maxCount))
    }

    static func formatCountdown(to target: Date, from now: Date = Date()) -> String {
        let diffMin = max(1, Int(target.timeIntervalSince(now) / 60))
        let days = diffMin / (24 * 60)
        let hours = (diffMin % (24 * 60)) / 60
        let mins = diffMin % 60
        if days > 0 {
            return hours > 0 ? "Còn \(days) ngày \(hours) giờ" : "Còn \(days) ngày"
        }
        if hours > 0 {
            return mins > 0 ? "Còn \(hours) giờ \(mins) phút" : "Còn \(hours) giờ"
        }
        return "Còn \(mins) phút"
    }
}
