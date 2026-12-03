import SwiftUI
import UniformTypeIdentifiers

struct ScheduleTabView: View {
    @ObservedObject var viewModel: HubViewModel
    @State private var viewMode: Int = 0 // 0 = Sắp tới, 1 = Tất cả môn
    @State private var showFileImporter: Bool = false
    @State private var showAddSheet: Bool = false
    @State private var showClearAlert: Bool = false

    var body: some View {
        NavigationStack {
            ScrollView {
                LazyVStack(spacing: 12) {
                    if !viewModel.hasNotificationPermission {
                        schedulePermissionBanner
                    }

                    if let nextOcc = viewModel.upcomingClasses.first {
                        nextClassHeroCard(nextOcc)
                    } else {
                        welcomeHeroCard
                    }

                    actionButtonsRow
                    reminderControlsCard

                    if !viewModel.scheduleClasses.isEmpty {
                        Picker("Chế độ xem", selection: $viewMode) {
                            Text("Buổi sắp tới (\(viewModel.upcomingClasses.count))").tag(0)
                            Text("Tất cả môn (\(viewModel.scheduleClasses.count))").tag(1)
                        }
                        .pickerStyle(.segmented)

                        if viewMode == 0 {
                            if viewModel.upcomingClasses.isEmpty {
                                emptyUpcomingCard
                            } else {
                                ForEach(Array(viewModel.upcomingClasses.prefix(30))) { occ in
                                    occurrenceCard(occ)
                                }
                            }
                        } else {
                            ForEach(viewModel.scheduleClasses) { cls in
                                classItemCard(cls)
                            }
                        }
                    }

                    Spacer(minLength: 24)
                }
                .padding(.horizontal, 16)
                .padding(.top, 12)
            }
            .hubHeader(
                subtitle: "Lịch học cá nhân · Nhắc trước 12h & 30p",
                fetchedAt: viewModel.fetchedAt,
                online: viewModel.errorMessage.isEmpty
            )
            .fileImporter(
                isPresented: $showFileImporter,
                allowedContentTypes: [.html, .plainText, .item],
                allowsMultipleSelection: false
            ) { result in
                switch result {
                case .success(let urls):
                    if let first = urls.first {
                        viewModel.importSchedule(from: first)
                    }
                case .failure(let error):
                    viewModel.showToast("Không mở được file: \(error.localizedDescription)")
                }
            }
            .sheet(isPresented: $showAddSheet) {
                AddManualClassSheet { name, code, dow, session, room, campus, note in
                    viewModel.addManualClass(
                        courseName: name,
                        courseCode: code,
                        dayOfWeek: dow,
                        session: session,
                        room: room,
                        campus: campus,
                        note: note
                    )
                }
            }
            .alert("Xóa toàn bộ lịch học?", isPresented: $showClearAlert) {
                Button("Hủy", role: .cancel) {}
                Button("Xóa lịch", role: .destructive) {
                    viewModel.clearSchedule()
                }
            } message: {
                Text("Thao tác này sẽ xóa danh sách môn học đã lưu trên iPhone và hủy toàn bộ lịch nhắc trước 12 tiếng / 30 phút.")
            }
        }
    }

    private var schedulePermissionBanner: some View {
        HStack(spacing: 12) {
            Image(systemName: "bell.badge.fill")
                .font(.title3)
                .foregroundColor(HubPalette.red)
            VStack(alignment: .leading, spacing: 2) {
                Text("Cần quyền thông báo để nhắc giờ học")
                    .font(.subheadline.weight(.semibold))
                    .foregroundColor(HubPalette.primaryText)
                Text("Cho phép HUB News gửi nhắc lịch trước 12 tiếng và 30 phút.")
                    .font(.caption)
                    .foregroundColor(HubPalette.secondaryText)
            }
            Spacer(minLength: 4)
            Button("Bật") {
                viewModel.requestNotificationPermission()
            }
            .font(.caption.weight(.bold))
            .foregroundColor(HubPalette.white)
            .padding(.horizontal, 12)
            .padding(.vertical, 7)
            .background(HubPalette.red)
            .clipShape(Capsule())
        }
        .padding(14)
        .background(HubPalette.adaptiveRedContainer)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .stroke(HubPalette.red.opacity(0.3), lineWidth: 1)
        )
    }

    private var welcomeHeroCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 12) {
                ZStack {
                    RoundedRectangle(cornerRadius: 10, style: .continuous)
                        .fill(HubPalette.red)
                        .frame(width: 38, height: 38)
                    Image(systemName: "calendar.badge.clock")
                        .font(.system(size: 19, weight: .semibold))
                        .foregroundColor(HubPalette.white)
                }
                VStack(alignment: .leading, spacing: 2) {
                    Text(viewModel.scheduleClasses.isEmpty ? "Nhập lịch học .htm của bạn" : "Lịch học cá nhân HUB")
                        .font(.headline.weight(.bold))
                        .foregroundColor(HubPalette.white)
                    Text("Lưu riêng tư trên máy · Nhắc trước 12h & 30p")
                        .font(.caption)
                        .foregroundColor(HubPalette.white.opacity(0.85))
                }
            }

            Text("Chọn file thời khóa biểu .htm / .html từ ứng dụng Tệp (Files). HUB News sẽ tự tách lịch học và tạo thông báo riêng trước 12 tiếng và 30 phút.")
                .font(.subheadline)
                .foregroundColor(HubPalette.white.opacity(0.92))

            HStack(spacing: 8) {
                rulePill(title: "Ca Sáng · 07:00", subtitle: "Nhắc 19:00 & 06:30")
                rulePill(title: "Ca Chiều · 13:00", subtitle: "Nhắc 01:00 & 12:30")
            }

            Button {
                showFileImporter = true
            } label: {
                HStack(spacing: 8) {
                    if viewModel.isImportingSchedule {
                        ProgressView().tint(HubPalette.navy)
                    } else {
                        Image(systemName: "doc.badge.plus")
                    }
                    Text("Chọn file lịch học .htm / .html")
                        .font(.subheadline.weight(.bold))
                }
                .foregroundColor(HubPalette.navy)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 11)
                .background(HubPalette.white)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            }
            .disabled(viewModel.isImportingSchedule)
        }
        .padding(18)
        .background(HubPalette.navy)
        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
    }

    private func nextClassHeroCard(_ occ: ScheduleOccurrence) -> some View {
        let countdown = ScheduleReminderEngine.formatCountdown(to: occ.classStartDate)
        let loc = [
            occ.room.isEmpty ? nil : "Phòng \(occ.room)",
            occ.campus.isEmpty ? nil : "CS \(occ.campus)",
        ].compactMap { $0 }.joined(separator: " · ")

        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("BUỔI HỌC KẾ TIẾP · \(countdown)")
                    .font(.caption2.weight(.bold))
                    .foregroundColor(HubPalette.white)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 4)
                    .background(HubPalette.red)
                    .clipShape(Capsule())
                Spacer()
                Text(occ.timeLabel)
                    .font(.headline.weight(.bold))
                    .foregroundColor(HubPalette.white)
            }

            Text(occ.courseName)
                .font(.title3.weight(.bold))
                .foregroundColor(HubPalette.white)
                .lineLimit(2)

            Text("\(occ.dayLabel) · \(occ.dateLabel) · \(occ.sessionLabel) (\(occ.timeLabel))" + (loc.isEmpty ? "" : " · \(loc)"))
                .font(.caption)
                .foregroundColor(HubPalette.white.opacity(0.9))

            if !occ.note.isEmpty {
                Text("Ghi chú: \(occ.note)")
                    .font(.caption)
                    .foregroundColor(HubPalette.white.opacity(0.84))
            }

            HStack(spacing: 8) {
                rulePill(title: "Nhắc trước 12 tiếng", subtitle: occ.remind12hLabel)
                rulePill(title: "Nhắc trước 30 phút", subtitle: occ.remind30mLabel)
            }

            if !viewModel.scheduleFileName.isEmpty {
                HStack(spacing: 6) {
                    Image(systemName: "doc.text.fill")
                        .font(.caption2)
                        .foregroundColor(HubPalette.white.opacity(0.8))
                    Text("\(viewModel.scheduleFileName) · \(viewModel.scheduleRemindersEnabled ? "Đang bật \(viewModel.armedRemindersCount) lịch nhắc" : "Đang tạm tắt nhắc")")
                        .font(.caption2)
                        .foregroundColor(HubPalette.white.opacity(0.82))
                        .lineLimit(1)
                }
            }
        }
        .padding(18)
        .background(HubPalette.navy)
        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
    }

    private func rulePill(title: String, subtitle: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title)
                .font(.caption.weight(.semibold))
                .foregroundColor(HubPalette.white)
            Text(subtitle)
                .font(.caption2)
                .foregroundColor(HubPalette.white.opacity(0.85))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 10)
        .padding(.vertical, 8)
        .background(HubPalette.white.opacity(0.14))
        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
    }

    private var actionButtonsRow: some View {
        HStack(spacing: 10) {
            Button {
                showFileImporter = true
            } label: {
                HStack(spacing: 6) {
                    if viewModel.isImportingSchedule {
                        ProgressView().tint(HubPalette.white)
                    } else {
                        Image(systemName: "arrow.up.doc.fill")
                    }
                    Text(viewModel.scheduleClasses.isEmpty ? "Nhập file .htm" : "Đổi file .htm")
                        .font(.subheadline.weight(.semibold))
                        .lineLimit(1)
                }
                .foregroundColor(HubPalette.white)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 11)
                .background(HubPalette.navy)
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .disabled(viewModel.isImportingSchedule)

            Button {
                showAddSheet = true
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: "plus")
                    Text("Thêm môn")
                        .font(.subheadline.weight(.semibold))
                        .lineLimit(1)
                }
                .foregroundColor(HubPalette.adaptiveRed)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 11)
                .background(HubPalette.cardSurface)
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                .overlay(
                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                        .stroke(HubPalette.red, lineWidth: 1)
                )
            }
        }
    }

    private var reminderControlsCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            Toggle(isOn: Binding(
                get: { viewModel.scheduleRemindersEnabled },
                set: { viewModel.setScheduleRemindersEnabled($0) }
            )) {
                VStack(alignment: .leading, spacing: 3) {
                    Text("Nhắc lịch riêng trên iPhone")
                        .font(.subheadline.weight(.semibold))
                        .foregroundColor(HubPalette.primaryText)
                    Text("Ca Sáng 07:00 (19:00 hôm trước & 06:30) · Ca Chiều 13:00 (01:00 & 12:30)")
                        .font(.caption)
                        .foregroundColor(HubPalette.secondaryText)
                }
            }
            .tint(HubPalette.navy)

            Divider()

            HStack(spacing: 8) {
                HStack(spacing: 6) {
                    Image(systemName: "alarm.fill")
                        .font(.caption)
                        .foregroundColor(viewModel.armedRemindersCount > 0 ? HubPalette.onlineGreen : HubPalette.secondaryText)
                    Text(viewModel.armedRemindersCount > 0 ? "Đã hẹn \(viewModel.armedRemindersCount) lịch nhắc" : "Chưa có lịch nhắc")
                        .font(.caption.weight(.semibold))
                        .foregroundColor(viewModel.armedRemindersCount > 0 ? HubPalette.onlineGreen : HubPalette.secondaryText)
                        .lineLimit(1)
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .background(viewModel.armedRemindersCount > 0 ? HubPalette.onlineGreen.opacity(0.14) : HubPalette.subtleSurface)
                .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))

                Spacer()

                Button("Thử nhắc") {
                    viewModel.sendTestClassReminder()
                }
                .font(.caption.weight(.semibold))
                .foregroundColor(HubPalette.adaptivePrimary)

                if !viewModel.scheduleClasses.isEmpty {
                    Button("Xóa lịch") {
                        showClearAlert = true
                    }
                    .font(.caption.weight(.semibold))
                    .foregroundColor(HubPalette.adaptiveRed)
                }
            }
        }
        .padding(14)
        .background(HubPalette.cardSurface)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .stroke(HubPalette.hairline, lineWidth: 0.75)
        )
    }

    private var emptyUpcomingCard: some View {
        VStack(spacing: 6) {
            Text("Chưa có buổi học nào trong 7 tháng tới")
                .font(.subheadline.weight(.semibold))
                .foregroundColor(HubPalette.primaryText)
            Text("Chuyển sang mục Tất cả môn để kiểm tra ngày bắt đầu / kết thúc hoặc nhập file học kỳ mới.")
                .font(.caption)
                .foregroundColor(HubPalette.secondaryText)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .padding(20)
        .background(HubPalette.cardSurface)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .stroke(HubPalette.hairline, lineWidth: 0.75)
        )
    }

    private func occurrenceCard(_ occ: ScheduleOccurrence) -> some View {
        let isAfternoon = occ.session == "afternoon"
        let accent = isAfternoon ? HubPalette.red : HubPalette.navy
        let softBg = isAfternoon ? HubPalette.adaptiveRedContainer : HubPalette.adaptiveNavyContainer
        let meta = [
            occ.courseCode.isEmpty ? nil : occ.courseCode,
            occ.room.isEmpty ? nil : "Phòng \(occ.room)",
            occ.campus.isEmpty ? nil : "CS \(occ.campus)",
        ].compactMap { $0 }.joined(separator: " · ")

        return VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 8) {
                Text("\(occ.dayLabel) · \(occ.dateLabel)")
                    .font(.caption.weight(.semibold))
                    .foregroundColor(isAfternoon ? HubPalette.adaptiveRed : HubPalette.adaptivePrimary)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(softBg)
                    .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))

                Text("\(occ.sessionLabel) \(occ.timeLabel)")
                    .font(.caption2.weight(.bold))
                    .foregroundColor(HubPalette.white)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(accent)
                    .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))

                Spacer()
            }

            Text(occ.courseName)
                .font(.subheadline.weight(.semibold))
                .foregroundColor(HubPalette.primaryText)
                .lineLimit(2)

            if !meta.isEmpty {
                HStack(spacing: 4) {
                    Image(systemName: "mappin.and.ellipse")
                        .font(.caption2)
                        .foregroundColor(HubPalette.secondaryText)
                    Text(meta)
                        .font(.caption)
                        .foregroundColor(HubPalette.secondaryText)
                }
            }

            HStack(spacing: 8) {
                reminderChip(text: "12h: \(occ.remind12hLabel)", tint: HubPalette.adaptivePrimary)
                reminderChip(text: "30p: \(occ.remind30mLabel)", tint: HubPalette.adaptiveRed)
            }
        }
        .padding(14)
        .background(HubPalette.cardSurface)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .stroke(HubPalette.hairline, lineWidth: 0.75)
        )
    }

    private func reminderChip(text: String, tint: Color) -> some View {
        HStack(spacing: 4) {
            Image(systemName: "clock.fill")
                .font(.caption2)
                .foregroundColor(tint)
            Text(text)
                .font(.caption2.weight(.medium))
                .foregroundColor(HubPalette.primaryText)
                .lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 8)
        .padding(.vertical, 5)
        .background(HubPalette.subtleSurface)
        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
    }

    private func classItemCard(_ item: ClassScheduleItem) -> some View {
        let isAfternoon = item.session == "afternoon"
        let info = [
            item.room.isEmpty ? nil : "Phòng \(item.room)",
            item.campus.isEmpty ? nil : "CS \(item.campus)",
            (!item.startDate.isEmpty && !item.endDate.isEmpty)
                ? (item.startDate == item.endDate ? "Ngày \(item.startDate)" : "\(item.startDate) → \(item.endDate)")
                : nil,
        ].compactMap { $0 }.joined(separator: " · ")

        return HStack(alignment: .top, spacing: 10) {
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 8) {
                    Text("\(item.dayLabel) · \(item.sessionLabel) \(item.timeLabel)")
                        .font(.caption2.weight(.bold))
                        .foregroundColor(HubPalette.white)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(isAfternoon ? HubPalette.red : HubPalette.navy)
                        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))

                    if !item.courseCode.isEmpty {
                        Text(item.courseCode)
                            .font(.caption2)
                            .foregroundColor(HubPalette.secondaryText)
                    }
                }

                Text(item.courseName)
                    .font(.subheadline.weight(.semibold))
                    .foregroundColor(HubPalette.primaryText)

                if !info.isEmpty {
                    Text(info)
                        .font(.caption)
                        .foregroundColor(HubPalette.secondaryText)
                }

                if !item.note.isEmpty {
                    Text(item.note)
                        .font(.caption2)
                        .foregroundColor(HubPalette.adaptivePrimary)
                }
            }

            Spacer(minLength: 4)

            Button {
                viewModel.deleteScheduleClass(id: item.id)
            } label: {
                Image(systemName: "trash")
                    .font(.subheadline)
                    .foregroundColor(HubPalette.adaptiveRed)
                    .padding(6)
            }
        }
        .padding(14)
        .background(HubPalette.cardSurface)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .stroke(HubPalette.hairline, lineWidth: 0.75)
        )
    }
}

private struct AddManualClassSheet: View {
    @Environment(\.dismiss) private var dismiss

    @State private var courseName: String = ""
    @State private var courseCode: String = ""
    @State private var dayOfWeek: Int = 2
    @State private var session: String = "morning"
    @State private var room: String = ""
    @State private var campus: String = "TĐ"
    @State private var note: String = ""

    let onSave: (String, String, Int, String, String, String, String) -> Void

    var body: some View {
        NavigationStack {
            Form {
                Section("Thông tin môn học") {
                    TextField("Tên môn học *", text: $courseName)
                    TextField("Mã học phần (tùy chọn)", text: $courseCode)
                }

                Section("Lịch học & Giờ vào lớp") {
                    Picker("Ngày học", selection: $dayOfWeek) {
                        ForEach(2...8, id: \.self) { dow in
                            Text(ScheduleReminderEngine.dayLabel(for: dow)).tag(dow)
                        }
                    }

                    Picker("Ca học", selection: $session) {
                        Text("Ca Sáng · 07:00 (nhắc 19:00 & 06:30)").tag("morning")
                        Text("Ca Chiều · 13:00 (nhắc 01:00 & 12:30)").tag("afternoon")
                    }
                    .pickerStyle(.inline)
                }

                Section("Phòng học & Ghi chú") {
                    TextField("Phòng học (VD: A005)", text: $room)
                    TextField("Cơ sở (VD: TĐ, Q1, Online)", text: $campus)
                    TextField("Ghi chú (tùy chọn)", text: $note)
                }
            }
            .navigationTitle("Thêm môn học")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Hủy") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Lưu") {
                        onSave(courseName, courseCode, dayOfWeek, session, room, campus, note)
                        dismiss()
                    }
                    .fontWeight(.bold)
                    .disabled(courseName.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
            }
        }
    }
}
