package vn.hub.news.ui

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccessAlarm
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.UploadFile
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import vn.hub.news.model.ClassScheduleItem
import vn.hub.news.model.ScheduleOccurrence
import vn.hub.news.model.ScheduleReminderEngine
import vn.hub.news.ui.theme.HubNavy
import vn.hub.news.ui.theme.HubNavySoft
import vn.hub.news.ui.theme.HubOnlineGreen
import vn.hub.news.ui.theme.HubRed
import vn.hub.news.ui.theme.HubRedSoft
import vn.hub.news.ui.theme.HubWhite

@Composable
fun ScheduleTab(
    state: HubUiState,
    listState: LazyListState,
    viewModel: HubViewModel,
    onRequestPermission: () -> Unit,
) {
    val haptic = LocalHapticFeedback.current
    var viewMode by rememberSaveable { mutableIntStateOf(0) } // 0 = Sắp diễn ra, 1 = Tất cả môn
    var showAddDialog by rememberSaveable { mutableStateOf(false) }
    var showClearConfirm by rememberSaveable { mutableStateOf(false) }

    val filePickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument(),
    ) { uri ->
        if (uri != null) {
            viewModel.importScheduleFromUri(uri)
        }
    }

    val launchHtmPicker = {
        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
        filePickerLauncher.launch(
            arrayOf("text/html", "application/xhtml+xml", "text/plain", "*/*"),
        )
    }

    LazyColumn(
        state = listState,
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        if (!state.hasNotificationPermission) {
            item(key = "sched_perm_warn", contentType = "banner") {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondaryContainer),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.secondary.copy(alpha = 0.35f)),
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.NotificationsActive,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.secondary,
                        )
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Cần quyền thông báo để nhắc giờ học",
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onSecondaryContainer,
                            )
                            Text(
                                text = "Cho phép HUB News báo thức riêng trước 12 tiếng và 30 phút.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSecondaryContainer.copy(alpha = 0.86f),
                            )
                        }
                        Spacer(Modifier.width(8.dp))
                        Button(
                            onClick = onRequestPermission,
                            colors = ButtonDefaults.buttonColors(containerColor = HubRed, contentColor = HubWhite),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                        ) {
                            Text("Cấp quyền")
                        }
                    }
                }
            }
        }

        // Hero card: Next class OR onboarding import prompt
        item(key = "sched_hero", contentType = "hero") {
            val nextClass = state.upcomingClasses.firstOrNull()
            if (nextClass != null) {
                NextClassHeroCard(
                    occurrence = nextClass,
                    fileName = state.scheduleFileName,
                    armedCount = state.armedAlarmsCount,
                    remindersEnabled = state.scheduleRemindersEnabled,
                )
            } else {
                ScheduleWelcomeHeroCard(
                    hasClassesButEnded = state.scheduleClasses.isNotEmpty(),
                    isImporting = state.isImportingSchedule,
                    onImportFile = launchHtmPicker,
                    onAddManual = {
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        showAddDialog = true
                    },
                )
            }
        }

        // Action toolbar: Import .htm + Manual Add
        item(key = "sched_actions", contentType = "actions") {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Button(
                    onClick = launchHtmPicker,
                    enabled = !state.isImportingSchedule,
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = HubNavy, contentColor = HubWhite),
                ) {
                    if (state.isImportingSchedule) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(16.dp),
                            strokeWidth = 2.dp,
                            color = HubWhite,
                        )
                    } else {
                        Icon(Icons.Rounded.UploadFile, contentDescription = null, modifier = Modifier.size(18.dp))
                    }
                    Spacer(Modifier.width(8.dp))
                    Text(
                        text = if (state.scheduleClasses.isEmpty()) "Nhập file .htm" else "Đổi file .htm",
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }

                OutlinedButton(
                    onClick = {
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        showAddDialog = true
                    },
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(1.dp, HubRed),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = HubRed),
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Thêm môn", maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
            }
        }

        // Reminder settings card (12h & 30m rules + ON/OFF + Test + Clear)
        item(key = "sched_controls", contentType = "controls") {
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(0.75.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.75f)),
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Nhắc lịch riêng trên máy",
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onSurface,
                            )
                            Text(
                                text = "Ca Sáng 07:00 (nhắc 19:00 hôm trước & 06:30) · Ca Chiều 13:00 (nhắc 01:00 & 12:30)",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        Spacer(Modifier.width(10.dp))
                        Switch(
                            checked = state.scheduleRemindersEnabled,
                            onCheckedChange = { enabled ->
                                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                viewModel.setScheduleRemindersEnabled(enabled)
                            },
                            colors = SwitchDefaults.colors(
                                checkedThumbColor = HubWhite,
                                checkedTrackColor = HubNavy,
                            ),
                        )
                    }

                    Spacer(Modifier.height(10.dp))
                    HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.45f))
                    Spacer(Modifier.height(10.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Surface(
                            shape = RoundedCornerShape(8.dp),
                            color = if (state.armedAlarmsCount > 0) {
                                HubOnlineGreen.copy(alpha = 0.14f)
                            } else {
                                MaterialTheme.colorScheme.surfaceVariant
                            },
                            modifier = Modifier.weight(1f),
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.AccessAlarm,
                                    contentDescription = null,
                                    tint = if (state.armedAlarmsCount > 0) HubOnlineGreen else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(16.dp),
                                )
                                Spacer(Modifier.width(6.dp))
                                Text(
                                    text = if (state.armedAlarmsCount > 0) {
                                        "Đã hẹn ${state.armedAlarmsCount} lịch nhắc"
                                    } else {
                                        "Chưa có lịch nhắc nào"
                                    },
                                    style = MaterialTheme.typography.labelMedium,
                                    color = if (state.armedAlarmsCount > 0) HubOnlineGreen else MaterialTheme.colorScheme.onSurfaceVariant,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }

                        TextButton(
                            onClick = {
                                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                viewModel.sendTestClassReminder()
                            },
                        ) {
                            Text("Thử nhắc", color = MaterialTheme.colorScheme.primary)
                        }

                        if (state.scheduleClasses.isNotEmpty()) {
                            TextButton(
                                onClick = {
                                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                    showClearConfirm = true
                                },
                            ) {
                                Text("Xóa lịch", color = HubRed)
                            }
                        }
                    }
                }
            }
        }

        if (state.scheduleClasses.isNotEmpty()) {
            // Mode switch chips: Upcoming vs All Subjects
            item(key = "sched_tabs", contentType = "chips") {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    FilterChip(
                        selected = viewMode == 0,
                        onClick = {
                            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            viewMode = 0
                        },
                        label = { Text("Buổi học sắp tới (${state.upcomingClasses.size})") },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = HubNavy,
                            selectedLabelColor = HubWhite,
                        ),
                    )
                    FilterChip(
                        selected = viewMode == 1,
                        onClick = {
                            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            viewMode = 1
                        },
                        label = { Text("Tất cả môn (${state.scheduleClasses.size})") },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = HubRed,
                            selectedLabelColor = HubWhite,
                        ),
                    )
                }
            }

            if (viewMode == 0) {
                if (state.upcomingClasses.isEmpty()) {
                    item(key = "sched_no_upcoming", contentType = "empty") {
                        Card(
                            shape = RoundedCornerShape(16.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                            border = BorderStroke(0.75.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.65f)),
                        ) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(20.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                            ) {
                                Text(
                                    text = "Chưa có buổi học nào trong 7 tháng tới",
                                    style = MaterialTheme.typography.titleSmall,
                                )
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = "Chuyển sang mục Tất cả môn để kiểm tra ngày bắt đầu / kết thúc hoặc nhập file học kỳ mới.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    }
                } else {
                    items(
                        items = state.upcomingClasses.take(30),
                        key = { it.key },
                        contentType = { "occurrence" },
                    ) { occ ->
                        ScheduleOccurrenceCard(occurrence = occ)
                    }
                }
            } else {
                items(
                    items = state.scheduleClasses,
                    key = { it.id },
                    contentType = { "class_item" },
                ) { cls ->
                    ScheduleClassCard(
                        item = cls,
                        onDelete = {
                            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            viewModel.deleteScheduleClass(cls.id)
                        },
                    )
                }
            }
        }

        item(key = "sched_bottom_space") {
            Spacer(Modifier.height(24.dp))
        }
    }

    if (showAddDialog) {
        AddManualClassDialog(
            onDismiss = { showAddDialog = false },
            onConfirm = { name, code, dow, session, room, campus, note ->
                viewModel.addManualClass(
                    courseName = name,
                    courseCode = code,
                    dayOfWeek = dow,
                    session = session,
                    room = room,
                    campus = campus,
                    note = note,
                )
                showAddDialog = false
            },
        )
    }

    if (showClearConfirm) {
        AlertDialog(
            onDismissRequest = { showClearConfirm = false },
            title = { Text("Xóa toàn bộ lịch học?") },
            text = {
                Text("Thao tác này sẽ xóa danh sách môn học đã lưu trên máy và hủy toàn bộ lịch nhắc trước 12 tiếng / 30 phút.")
            },
            confirmButton = {
                Button(
                    onClick = {
                        viewModel.clearSchedule()
                        showClearConfirm = false
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = HubRed, contentColor = HubWhite),
                ) {
                    Text("Xóa lịch")
                }
            },
            dismissButton = {
                TextButton(onClick = { showClearConfirm = false }) {
                    Text("Hủy")
                }
            },
        )
    }
}

@Composable
private fun ScheduleWelcomeHeroCard(
    hasClassesButEnded: Boolean,
    isImporting: Boolean,
    onImportFile: () -> Unit,
    onAddManual: () -> Unit,
) {
    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = HubNavy),
    ) {
        Column(modifier = Modifier.padding(18.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = HubRed,
                    modifier = Modifier.size(38.dp),
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.Rounded.CalendarMonth,
                            contentDescription = null,
                            tint = HubWhite,
                            modifier = Modifier.size(22.dp),
                        )
                    }
                }
                Spacer(Modifier.width(12.dp))
                Column {
                    Text(
                        text = if (hasClassesButEnded) "Lịch học cá nhân HUB" else "Nhập lịch học .htm của bạn",
                        style = MaterialTheme.typography.titleLarge,
                        color = HubWhite,
                    )
                    Text(
                        text = "Lưu riêng tư trên máy · Nhắc trước 12h & 30p",
                        style = MaterialTheme.typography.bodySmall,
                        color = HubWhite.copy(alpha = 0.85f),
                    )
                }
            }

            Spacer(Modifier.height(12.dp))
            Text(
                text = "Chọn file thời khóa biểu .htm / .html xuất từ cổng sinh viên HUB. Ứng dụng sẽ tự động tách lịch học và tạo báo thức nhắc riêng trước 12 tiếng và 30 phút.",
                style = MaterialTheme.typography.bodyMedium,
                color = HubWhite.copy(alpha = 0.92f),
            )

            Spacer(Modifier.height(12.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                SessionRulePill(
                    title = "Ca Sáng · 07:00",
                    subtitle = "Nhắc 19:00 & 06:30",
                    modifier = Modifier.weight(1f),
                )
                SessionRulePill(
                    title = "Ca Chiều · 13:00",
                    subtitle = "Nhắc 01:00 & 12:30",
                    modifier = Modifier.weight(1f),
                )
            }

            Spacer(Modifier.height(14.dp))
            Button(
                onClick = onImportFile,
                enabled = !isImporting,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(containerColor = HubWhite, contentColor = HubNavy),
            ) {
                Icon(Icons.Rounded.UploadFile, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("Chọn file lịch học .htm / .html", fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun SessionRulePill(
    title: String,
    subtitle: String,
    modifier: Modifier = Modifier,
) {
    Surface(
        shape = RoundedCornerShape(10.dp),
        color = HubWhite.copy(alpha = 0.14f),
        modifier = modifier,
    ) {
        Column(modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp)) {
            Text(
                text = title,
                style = MaterialTheme.typography.labelLarge,
                color = HubWhite,
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.labelSmall,
                color = HubWhite.copy(alpha = 0.85f),
            )
        }
    }
}

@Composable
private fun NextClassHeroCard(
    occurrence: ScheduleOccurrence,
    fileName: String,
    armedCount: Int,
    remindersEnabled: Boolean,
) {
    val countdown = ScheduleReminderEngine.formatCountdown(occurrence.classStartMs)
    val location = buildList {
        if (occurrence.room.isNotBlank()) add("Phòng ${occurrence.room}")
        if (occurrence.campus.isNotBlank()) add("CS ${occurrence.campus}")
    }.joinToString(" · ")

    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = HubNavy),
    ) {
        Column(modifier = Modifier.padding(18.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Surface(
                    shape = RoundedCornerShape(999.dp),
                    color = HubRed,
                ) {
                    Text(
                        text = "BUỔI HỌC KẾ TIẾP · $countdown",
                        style = MaterialTheme.typography.labelSmall,
                        color = HubWhite,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                    )
                }
                Spacer(Modifier.weight(1f))
                Text(
                    text = occurrence.timeLabel,
                    style = MaterialTheme.typography.titleMedium,
                    color = HubWhite,
                )
            }

            Spacer(Modifier.height(10.dp))
            Text(
                text = occurrence.courseName,
                style = MaterialTheme.typography.titleLarge,
                color = HubWhite,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )

            Spacer(Modifier.height(4.dp))
            Text(
                text = buildString {
                    append("${occurrence.dayLabel} · ${occurrence.dateLabel} · ${occurrence.sessionLabel} (${occurrence.timeLabel})")
                    if (location.isNotBlank()) append(" · $location")
                },
                style = MaterialTheme.typography.bodySmall,
                color = HubWhite.copy(alpha = 0.9f),
            )

            if (occurrence.note.isNotBlank()) {
                Spacer(Modifier.height(4.dp))
                Text(
                    text = "Ghi chú: ${occurrence.note}",
                    style = MaterialTheme.typography.labelMedium,
                    color = HubWhite.copy(alpha = 0.82f),
                )
            }

            Spacer(Modifier.height(12.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                SessionRulePill(
                    title = "Nhắc trước 12 tiếng",
                    subtitle = occurrence.remind12hLabel,
                    modifier = Modifier.weight(1f),
                )
                SessionRulePill(
                    title = "Nhắc trước 30 phút",
                    subtitle = occurrence.remind30mLabel,
                    modifier = Modifier.weight(1f),
                )
            }

            if (fileName.isNotBlank()) {
                Spacer(Modifier.height(10.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Rounded.Description,
                        contentDescription = null,
                        tint = HubWhite.copy(alpha = 0.78f),
                        modifier = Modifier.size(14.dp),
                    )
                    Spacer(Modifier.width(6.dp))
                    Text(
                        text = "$fileName · ${if (remindersEnabled) "Đang bật $armedCount lịch nhắc" else "Đang tạm tắt nhắc"}",
                        style = MaterialTheme.typography.labelSmall,
                        color = HubWhite.copy(alpha = 0.8f),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }
    }
}

@Composable
private fun ScheduleOccurrenceCard(occurrence: ScheduleOccurrence) {
    val isAfternoon = occurrence.session == "afternoon"
    val accentColor = if (isAfternoon) HubRed else HubNavy
    val pillBg = if (isAfternoon) HubRedSoft else HubNavySoft

    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(0.75.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.7f)),
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Surface(
                    shape = RoundedCornerShape(8.dp),
                    color = pillBg,
                ) {
                    Text(
                        text = "${occurrence.dayLabel} · ${occurrence.dateLabel}",
                        style = MaterialTheme.typography.labelMedium,
                        color = accentColor,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                    )
                }
                Spacer(Modifier.width(8.dp))
                Surface(
                    shape = RoundedCornerShape(8.dp),
                    color = accentColor,
                ) {
                    Text(
                        text = "${occurrence.sessionLabel} ${occurrence.timeLabel}",
                        style = MaterialTheme.typography.labelSmall,
                        color = HubWhite,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                    )
                }
            }

            Spacer(Modifier.height(8.dp))
            Text(
                text = occurrence.courseName,
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )

            val metaParts = buildList {
                if (occurrence.courseCode.isNotBlank()) add(occurrence.courseCode)
                if (occurrence.room.isNotBlank()) add("Phòng ${occurrence.room}")
                if (occurrence.campus.isNotBlank()) add("CS ${occurrence.campus}")
            }
            if (metaParts.isNotEmpty()) {
                Spacer(Modifier.height(4.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Rounded.LocationOn,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(14.dp),
                    )
                    Spacer(Modifier.width(4.dp))
                    Text(
                        text = metaParts.joinToString(" · "),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            Spacer(Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                ReminderChip(
                    label = "12h: ${occurrence.remind12hLabel}",
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.weight(1f),
                )
                ReminderChip(
                    label = "30p: ${occurrence.remind30mLabel}",
                    tint = MaterialTheme.colorScheme.secondary,
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }
}

@Composable
private fun ReminderChip(
    label: String,
    tint: Color,
    modifier: Modifier = Modifier,
) {
    Surface(
        shape = RoundedCornerShape(8.dp),
        color = MaterialTheme.colorScheme.surfaceVariant,
        modifier = modifier,
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 5.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(
                imageVector = Icons.Rounded.Schedule,
                contentDescription = null,
                tint = tint,
                modifier = Modifier.size(13.dp),
            )
            Spacer(Modifier.width(4.dp))
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
private fun ScheduleClassCard(
    item: ClassScheduleItem,
    onDelete: () -> Unit,
) {
    val isAfternoon = item.session == "afternoon"
    val badgeBg = if (isAfternoon) HubRed else HubNavy
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(0.75.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.7f)),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalAlignment = Alignment.Top,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Surface(
                        shape = RoundedCornerShape(8.dp),
                        color = badgeBg,
                    ) {
                        Text(
                            text = "${item.dayLabel} · ${item.sessionLabel} ${item.timeLabel}",
                            style = MaterialTheme.typography.labelSmall,
                            color = HubWhite,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                        )
                    }
                    if (item.courseCode.isNotBlank()) {
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = item.courseCode,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
                Spacer(Modifier.height(6.dp))
                Text(
                    text = item.courseName,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                )
                val infoParts = buildList {
                    if (item.room.isNotBlank()) add("Phòng ${item.room}")
                    if (item.campus.isNotBlank()) add("CS ${item.campus}")
                    if (item.startDate.isNotBlank() && item.endDate.isNotBlank()) {
                        add(
                            if (item.startDate == item.endDate) "Ngày ${item.startDate}"
                            else "${item.startDate} → ${item.endDate}"
                        )
                    }
                }
                if (infoParts.isNotEmpty()) {
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = infoParts.joinToString(" · "),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                if (item.note.isNotBlank()) {
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = item.note,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary,
                    )
                }
            }
            IconButton(onClick = onDelete) {
                Icon(
                    imageVector = Icons.Rounded.DeleteOutline,
                    contentDescription = "Xóa môn",
                    tint = HubRed,
                )
            }
        }
    }
}

@Composable
private fun AddManualClassDialog(
    onDismiss: () -> Unit,
    onConfirm: (
        name: String,
        code: String,
        dayOfWeek: Int,
        session: String,
        room: String,
        campus: String,
        note: String,
    ) -> Unit,
) {
    var name by rememberSaveable { mutableStateOf("") }
    var code by rememberSaveable { mutableStateOf("") }
    var dayOfWeek by rememberSaveable { mutableIntStateOf(2) }
    var session by rememberSaveable { mutableStateOf("morning") }
    var room by rememberSaveable { mutableStateOf("") }
    var campus by rememberSaveable { mutableStateOf("TĐ") }
    var note by rememberSaveable { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Text(
                text = "Thêm môn học thủ công",
                style = MaterialTheme.typography.titleLarge,
            )
        },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("Tên môn học *") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = code,
                    onValueChange = { code = it },
                    label = { Text("Mã học phần (tùy chọn)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )

                Text("Chọn ngày học", style = MaterialTheme.typography.labelLarge)
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items((2..8).toList()) { dow ->
                        val short = if (dow == 8) "CN" else "T$dow"
                        FilterChip(
                            selected = dayOfWeek == dow,
                            onClick = { dayOfWeek = dow },
                            label = { Text(short) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = HubNavy,
                                selectedLabelColor = HubWhite,
                            ),
                        )
                    }
                }

                Text("Chọn ca học", style = MaterialTheme.typography.labelLarge)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    FilterChip(
                        selected = session == "morning",
                        onClick = { session = "morning" },
                        label = { Text("Sáng 07:00") },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = HubNavy,
                            selectedLabelColor = HubWhite,
                        ),
                        modifier = Modifier.weight(1f),
                    )
                    FilterChip(
                        selected = session == "afternoon",
                        onClick = { session = "afternoon" },
                        label = { Text("Chiều 13:00") },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = HubRed,
                            selectedLabelColor = HubWhite,
                        ),
                        modifier = Modifier.weight(1f),
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    OutlinedTextField(
                        value = room,
                        onValueChange = { room = it },
                        label = { Text("Phòng học") },
                        singleLine = true,
                        modifier = Modifier.weight(1f),
                    )
                    OutlinedTextField(
                        value = campus,
                        onValueChange = { campus = it },
                        label = { Text("Cơ sở") },
                        singleLine = true,
                        modifier = Modifier.weight(1f),
                    )
                }
                OutlinedTextField(
                    value = note,
                    onValueChange = { note = it },
                    label = { Text("Ghi chú (tùy chọn)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        },
        confirmButton = {
            Button(
                onClick = { onConfirm(name, code, dayOfWeek, session, room, campus, note) },
                enabled = name.trim().isNotBlank(),
                colors = ButtonDefaults.buttonColors(containerColor = HubNavy, contentColor = HubWhite),
            ) {
                Text("Lưu & Hẹn nhắc")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Hủy")
            }
        },
    )
}
