import XCTest
@testable import HUBNews

final class NewsDiffEngineTests: XCTestCase {
    private let sampleItems: [NewsItem] = [
        NewsItem(
            uid: "onl:4800",
            id: "4800",
            code: "onl",
            source: "online",
            sourceName: "Online HUB",
            sourceShort: "Online HUB",
            title: "Thông báo đăng ký học phần HK2 và hạn cuối nộp học phí",
            date: "27/11/2026",
            ts: 1_795_737_600_000,
            topicKey: "reg",
            urgent: true
        ),
        NewsItem(
            uid: "kt:901",
            id: "901",
            code: "kt",
            source: "ktdbcl",
            sourceName: "Phòng Khảo thí & ĐBCL",
            sourceShort: "Khảo thí & ĐBCL",
            title: "Lịch thi kết thúc học phần đợt 1",
            date: "27/11/2026",
            ts: 1_795_737_600_000,
            topicKey: "exam",
            urgent: false
        ),
        NewsItem(
            uid: "scc:501",
            id: "501",
            code: "scc",
            source: "scc",
            sourceName: "Trung tâm SV (SCC)",
            sourceShort: "Trung tâm SV",
            title: "Học bổng khuyến khích học tập năm 2026",
            date: "25/11/2026",
            ts: 1_795_564_800_000,
            topicKey: "scholar",
            urgent: false
        ),
    ]

    func testFirstLaunchSeedsSilentlyWithoutSpam() {
        let diff = NewsDiffEngine.computeDiff(
            feedItems: sampleItems,
            announcements: [AdminAnnouncement(id: "bc_1", text: "Chào mừng", urgent: false, createdAt: 1, label: "02:00", author: "Huynh Viet")],
            previousSeenUids: [],
            previousSeenAnnIds: [],
            hasSeededBefore: false,
            mutedSources: [],
            urgentOnly: false
        )
        XCTAssertTrue(diff.seeded)
        XCTAssertTrue(diff.newItems.isEmpty)
        XCTAssertTrue(diff.newAnnouncements.isEmpty)
        XCTAssertEqual(diff.updatedSeenUids.count, 3)
        XCTAssertEqual(diff.updatedSeenAnnIds.count, 1)
    }

    func testSubsequentSyncDetectsNewItemsAndRespectsMutedPortals() {
        let diff = NewsDiffEngine.computeDiff(
            feedItems: sampleItems,
            announcements: [AdminAnnouncement(id: "bc_2", text: "Khẩn", urgent: true, createdAt: 2, label: "02:05", author: "Huynh Viet")],
            previousSeenUids: ["onl:4800"],
            previousSeenAnnIds: ["bc_1"],
            hasSeededBefore: true,
            mutedSources: ["scc"],
            urgentOnly: false
        )
        XCTAssertFalse(diff.seeded)
        XCTAssertEqual(diff.newItems.map(\.uid), ["kt:901"])
        XCTAssertEqual(diff.newAnnouncements.map(\.id), ["bc_2"])
    }

    func testUrgentOnlyFilterKeepsOnlyUrgentNotices() {
        let diff = NewsDiffEngine.computeDiff(
            feedItems: sampleItems,
            announcements: [],
            previousSeenUids: [],
            previousSeenAnnIds: [],
            hasSeededBefore: true,
            mutedSources: [],
            urgentOnly: true
        )
        XCTAssertEqual(diff.newItems.map(\.uid), ["onl:4800"])
    }

    func testVietnameseDiacriticInsensitiveSearch() {
        XCTAssertEqual(stripVietnameseAccents("Học bổng ĐH Ngân hàng"), "hoc bong dh ngan hang")
        let filtered = NewsDiffEngine.filterItems(
            items: sampleItems,
            selectedSource: "all",
            selectedTopic: "all",
            timeFilter: .latest,
            query: "hoc bong"
        )
        XCTAssertEqual(filtered.map(\.uid), ["scc:501"])
    }

    func testParsesCloudflareApiPayload() throws {
        let raw = """
        {
          "ok": true,
          "brand": "HUB News",
          "fetchedAt": "02:30 · 28/11/2026",
          "savedAt": 1795804200000,
          "total": 1,
          "items": [
            {
              "uid": "onl:4800",
              "id": "4800",
              "code": "onl",
              "source": "online",
              "sourceName": "Online HUB",
              "sourceShort": "Online HUB",
              "title": "Quyết định trợ cấp xã hội",
              "date": "27/11/2026",
              "ts": 1795737600000,
              "url": "https://online.hub.edu.vn/Messages.aspx?id=4800",
              "topicKey": "tuition",
              "topicTag": "#HocPhi",
              "urgent": false,
              "alsoIn": []
            }
          ]
        }
        """.data(using: .utf8)!
        let parsed = try JSONDecoder().decode(NewsFeedResponse.self, from: raw)
        XCTAssertTrue(parsed.ok)
        XCTAssertEqual(parsed.brand, "HUB News")
        XCTAssertEqual(parsed.items?.first?.uid, "onl:4800")
    }

    func testScheduleReminderEngineComputesExactMorningAndAfternoonOffsets() {
        let morningClass = ClassScheduleItem(
            id: "cls_m",
            courseCode: "FIN101",
            courseName: "Tài chính doanh nghiệp",
            dayOfWeek: 2, // Thứ 2 (2027-02-15)
            dayLabel: "Thứ 2",
            session: "morning",
            sessionLabel: "Ca Sáng",
            startHour: 7,
            startMinute: 0,
            timeLabel: "07:00",
            room: "A005",
            campus: "TĐ",
            startDate: "2027-02-15",
            endDate: "2027-02-28",
            excludedDates: ["2027-02-22"]
        )
        let afternoonClass = ClassScheduleItem(
            id: "cls_a",
            courseCode: "ACC202",
            courseName: "Kế toán quản trị",
            dayOfWeek: 3, // Thứ 3 (2027-02-16)
            dayLabel: "Thứ 3",
            session: "afternoon",
            sessionLabel: "Ca Chiều",
            startHour: 13,
            startMinute: 0,
            timeLabel: "13:00",
            room: "B201",
            campus: "TĐ",
            startDate: "2027-02-15",
            endDate: "2027-02-20"
        )

        var comps = DateComponents()
        comps.calendar = ScheduleReminderEngine.vnCalendar
        comps.timeZone = ScheduleReminderEngine.vnTimeZone
        comps.year = 2027
        comps.month = 2
        comps.day = 14
        comps.hour = 10
        comps.minute = 0
        let now = ScheduleReminderEngine.vnCalendar.date(from: comps)!

        let upcoming = ScheduleReminderEngine.generateUpcoming(
            classes: [morningClass, afternoonClass],
            now: now,
            maxDays: 30,
            maxCount: 20
        )

        XCTAssertEqual(upcoming.count, 2)
        XCTAssertEqual(upcoming[0].dateYmd, "2027-02-15")
        XCTAssertEqual(upcoming[0].timeLabel, "07:00")
        XCTAssertEqual(upcoming[0].remind12hLabel, "19:00 · 14/02")
        XCTAssertEqual(upcoming[0].remind30mLabel, "06:30 · 15/02")
        XCTAssertEqual(upcoming[0].classStartDate.timeIntervalSince(upcoming[0].remind12hDate), 12 * 3600, accuracy: 1)
        XCTAssertEqual(upcoming[0].classStartDate.timeIntervalSince(upcoming[0].remind30mDate), 30 * 60, accuracy: 1)

        XCTAssertEqual(upcoming[1].dateYmd, "2027-02-16")
        XCTAssertEqual(upcoming[1].timeLabel, "13:00")
        XCTAssertEqual(upcoming[1].remind12hLabel, "01:00 · 16/02")
        XCTAssertEqual(upcoming[1].remind30mLabel, "12:30 · 16/02")
    }

    func testParsesScheduleParseResponsePayload() throws {
        let raw = """
        {
          "ok": true,
          "fileName": "tkb.htm",
          "count": 1,
          "morningStart": "07:00",
          "afternoonStart": "13:00",
          "classes": [
            {
              "id": "cls_1",
              "courseCode": "MES302",
              "courseName": "Kinh tế học vi mô",
              "dayOfWeek": 2,
              "dayLabel": "Thứ 2",
              "session": "morning",
              "sessionLabel": "Ca Sáng",
              "startHour": 7,
              "startMinute": 0,
              "timeLabel": "07:00",
              "room": "A005",
              "campus": "TĐ",
              "startDate": "2027-02-15",
              "endDate": "2027-04-12",
              "excludedDates": [],
              "note": ""
            }
          ]
        }
        """.data(using: .utf8)!
        let parsed = try JSONDecoder().decode(ScheduleParseResponse.self, from: raw)
        XCTAssertTrue(parsed.ok)
        XCTAssertEqual(parsed.count, 1)
        XCTAssertEqual(parsed.morningStart, "07:00")
        XCTAssertEqual(parsed.afternoonStart, "13:00")
        XCTAssertEqual(parsed.classes?.first?.room, "A005")
    }
}
