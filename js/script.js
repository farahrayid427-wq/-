// إعدادات الدوام الافتراضية (قابلة للتعديل من واجهة الإعدادات)
var defaultConfig = {
  workStart: "08:00",
  workEnd: "15:00",
  breakStart: "11:00",
  breakEnd: "12:00",
  slotMinutes: 20
};

var workStart = defaultConfig.workStart;
var workEnd = defaultConfig.workEnd;
var breakStart = defaultConfig.breakStart;
var breakEnd = defaultConfig.breakEnd;
var slotMinutes = defaultConfig.slotMinutes;

var storageKey = "aqsa_bookings_v1";
var settingsKey = "aqsa_schedule_cfg_v1";

// المساقات وفروعها
var courses = [
  {
    id: "WEB_TH",
    name: "تصميم وإدارة مواقع الإنترنت 1 (نظري)",
    lecturers: ["L_OSAMA"]
  },
  {
    id: "WEB_PR",
    name: "تصميم وإدارة مواقع الإنترنت 1 (عملي)",
    lecturers: ["L_AYA"]
  },
  {
    id: "DB_TH",
    name: "نظم إدارة قواعد بيانات (نظري)",
    lecturers: ["L_BASIL"]
  },
  {
    id: "DB_PR",
    name: "نظم إدارة قواعد بيانات (عملي)",
    lecturers: ["L_ANAS"]
  },
  {
    id: "VIS_TH",
    name: "البرمجة المرئية (نظري)",
    lecturers: ["L_OSAMA"]
  },
  {
    id: "VIS_PR",
    name: "البرمجة المرئية (عملي)",
    lecturers: ["L_SHAMS"]
  }
];

// المحاضرون والأيام المتاحة لكل واحد
var lecturers = [
  { id: "L_OSAMA", name: "أ. أسامة سليمان إنشاصي", days: ["2027-01-10", "2027-01-11"] },
  { id: "L_AYA", name: "أ. آية وليد الغرباوي", days: ["2027-01-10", "2027-01-12"] },
  { id: "L_BASIL", name: "أ. باسل سلامة الزريعي", days: ["2027-01-11", "2027-01-13"] },
  { id: "L_ANAS", name: "أ. أنس حرز الله", days: ["2027-01-12", "2027-01-13"] },
  { id: "L_SHAMS", name: "أ. شمس زهير جبارة", days: ["2027-01-11", "2027-01-14"] }
];

// اختيارات الطالب
var selectedCourseId = "";
var selectedLecturerId = "";
var selectedDay = "";
var selectedStart = "";
var selectedEnd = "";
var editingIndex = -1;

// تحميل الإعدادات المحفوظة إن وجدت
function loadSettings() {
  var raw = localStorage.getItem(settingsKey);
  if (raw == null) return;
  var cfg = JSON.parse(raw);
  if (cfg.workStart) workStart = cfg.workStart;
  if (cfg.workEnd) workEnd = cfg.workEnd;
  if (cfg.breakStart) breakStart = cfg.breakStart;
  if (cfg.breakEnd) breakEnd = cfg.breakEnd;
  if (cfg.slotMinutes) slotMinutes = Number(cfg.slotMinutes);
}

function fillSettingsForm() {
  document.getElementById("cfgWorkStart").value = workStart;
  document.getElementById("cfgWorkEnd").value = workEnd;
  document.getElementById("cfgBreakStart").value = breakStart;
  document.getElementById("cfgBreakEnd").value = breakEnd;
  document.getElementById("cfgSlotMinutes").value = slotMinutes;
}

function saveSettings(event) {
  event.preventDefault();
  hideMsg();

  var ws = document.getElementById("cfgWorkStart").value;
  var we = document.getElementById("cfgWorkEnd").value;
  var bs = document.getElementById("cfgBreakStart").value;
  var be = document.getElementById("cfgBreakEnd").value;
  var mins = Number(document.getElementById("cfgSlotMinutes").value);

  if (toMinutes(we) <= toMinutes(ws)) {
    showMsg("نهاية الدوام يجب أن تكون بعد بداية الدوام.", "bad");
    return;
  }
  if (toMinutes(be) <= toMinutes(bs)) {
    showMsg("نهاية الاستراحة يجب أن تكون بعد بدايتها.", "bad");
    return;
  }
  if (isNaN(mins) || mins < 5 || mins > 120) {
    showMsg("مدة الفترة يجب أن تكون بين 5 و 120 دقيقة.", "bad");
    return;
  }

  workStart = ws;
  workEnd = we;
  breakStart = bs;
  breakEnd = be;
  slotMinutes = mins;

  localStorage.setItem(
    settingsKey,
    JSON.stringify({
      workStart: workStart,
      workEnd: workEnd,
      breakStart: breakStart,
      breakEnd: breakEnd,
      slotMinutes: slotMinutes
    })
  );

  selectedStart = "";
  selectedEnd = "";
  showMsg("تم حفظ الإعدادات وتحديث الفترات بنجاح.", "ok");
}

function resetSettings() {
  localStorage.removeItem(settingsKey);
  workStart = defaultConfig.workStart;
  workEnd = defaultConfig.workEnd;
  breakStart = defaultConfig.breakStart;
  breakEnd = defaultConfig.breakEnd;
  slotMinutes = defaultConfig.slotMinutes;

  fillSettingsForm();
  selectedStart = "";
  selectedEnd = "";
  showMsg("تمت استعادة الإعدادات الافتراضية.", "ok");
}

function toMinutes(timeStr) {
  var parts = timeStr.split(":");
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function toTimeText(totalMins) {
  var h = Math.floor(totalMins / 60);
  var m = totalMins % 60;
  var hh = h < 10 ? "0" + h : "" + h;
  var mm = m < 10 ? "0" + m : "" + m;
  return hh + ":" + mm;
}

function getBookings() {
  var raw = localStorage.getItem(storageKey);
  if (raw == null) return [];
  return JSON.parse(raw);
}

function saveBookings(list) {
  localStorage.setItem(storageKey, JSON.stringify(list));
}

function checkBooked(lecturerId, day, startTime) {
  var list = getBookings();
  for (var i = 0; i < list.length; i++) {
    if (
      list[i].lecturerId == lecturerId &&
      list[i].day == day &&
      list[i].start == startTime
    ) {
      return true;
    }
  }
  return false;
}

function checkBookedExcept(lecturerId, day, startTime, ignoreIndex) {
  var list = getBookings();
  for (var i = 0; i < list.length; i++) {
    if (i == ignoreIndex) continue;
    if (
      list[i].lecturerId == lecturerId &&
      list[i].day == day &&
      list[i].start == startTime
    ) {
      return true;
    }
  }
  return false;
}

function getSlotStringsForDay() {
  var startMin = toMinutes(workStart);
  var endMin = toMinutes(workEnd);
  var bStart = toMinutes(breakStart);
  var bEnd = toMinutes(breakEnd);
  var result = [];

  for (var t = startMin; t + slotMinutes <= endMin; t = t + slotMinutes) {
    var slotEndMin = t + slotMinutes;
    if (t < bEnd && slotEndMin > bStart) continue;
    result.push({
      start: toTimeText(t),
      end: toTimeText(slotEndMin)
    });
  }
  return result;
}

function findCourse(id) {
  for (var i = 0; i < courses.length; i++) {
    if (courses[i].id == id) return courses[i];
  }
  return null;
}

function findLecturer(id) {
  for (var i = 0; i < lecturers.length; i++) {
    if (lecturers[i].id == id) return lecturers[i];
  }
  return null;
}

function showMsg(text, type) {
  var box = document.getElementById("msgBox");
  box.innerText = text;
  box.className = "msg " + type;
}

function hideMsg() {
  var box = document.getElementById("msgBox");
  box.className = "msg hidden";
  box.innerText = "";
}

function goStep(stepNum) {
  if (stepNum == 2 && selectedCourseId == "") return;
  if (stepNum == 3 && selectedLecturerId == "") return;
  if (stepNum == 4 && selectedDay == "") return;

  hideMsg();
  for (var i = 1; i <= 6; i++) {
    var sec = document.getElementById("step" + i);
    var nav = document.getElementById("nav-" + i);

    if (i == stepNum) {
      sec.classList.remove("hidden");
      nav.classList.add("active");
    } else {
      sec.classList.add("hidden");
      nav.classList.remove("active");
    }

    if (i == 1 || i == 5 || i == 6) nav.disabled = false;
    if (i == 2) nav.disabled = selectedCourseId == "";
    if (i == 3) nav.disabled = selectedLecturerId == "";
    if (i == 4) nav.disabled = selectedDay == "";
  }

  if (stepNum == 1) showCourses();
  if (stepNum == 2) showLecturers();
  if (stepNum == 3) showDays();
  if (stepNum == 4) showSlots();
  if (stepNum == 5) showBookings();
  if (stepNum == 6) fillSettingsForm();
}

function showCourses() {
  var div = document.getElementById("coursesDiv");
  div.innerHTML = "";

  for (var i = 0; i < courses.length; i++) {
    var c = courses[i];
    var names = [];
    for (var j = 0; j < c.lecturers.length; j++) {
      var lec = findLecturer(c.lecturers[j]);
      if (lec) names.push(lec.name);
    }

    var card = document.createElement("div");
    card.className = "card";
    card.innerHTML =
      '<div>' +
      '<span class="badge">مساق</span>' +
      '<h3>' + c.name + '</h3>' +
      '<p>' + names.join("، ") + '</p>' +
      '</div>' +
      '<button type="button" class="btn-main" onclick="selectCourse(\'' + c.id + '\')">اختيار المساق</button>';
    div.appendChild(card);
  }
}

function selectCourse(id) {
  selectedCourseId = id;
  selectedLecturerId = "";
  selectedDay = "";
  selectedStart = "";
  selectedEnd = "";
  goStep(2);
}

function showLecturers() {
  var course = findCourse(selectedCourseId);
  document.getElementById("courseText").innerText = "المساق: " + course.name;

  var div = document.getElementById("lecturersDiv");
  div.innerHTML = "";

  for (var i = 0; i < course.lecturers.length; i++) {
    var lec = findLecturer(course.lecturers[i]);
    if (!lec) continue;

    var card = document.createElement("div");
    card.className = "card";
    card.innerHTML =
      '<div>' +
      '<span class="badge">محاضر</span>' +
      '<h3>' + lec.name + '</h3>' +
      '<p>عدد أيام المناقشة: ' + lec.days.length + '</p>' +
      '</div>' +
      '<button type="button" class="btn-main" onclick="selectLecturer(\'' + lec.id + '\')">اختيار المحاضر</button>';
    div.appendChild(card);
  }
}

function selectLecturer(id) {
  selectedLecturerId = id;
  selectedDay = "";
  selectedStart = "";
  selectedEnd = "";
  goStep(3);
}

function showDays() {
  var course = findCourse(selectedCourseId);
  var lec = findLecturer(selectedLecturerId);
  document.getElementById("lecturerText").innerText = course.name + " — " + lec.name;

  var div = document.getElementById("daysDiv");
  div.innerHTML = "";

  for (var i = 0; i < lec.days.length; i++) {
    var d = lec.days[i];
    var card = document.createElement("div");
    card.className = "card";
    card.innerHTML =
      '<div>' +
      '<span class="badge">تاريخ</span>' +
      '<h3>' + d + '</h3>' +
      '<p>يوم مناقشة متاح</p>' +
      '</div>' +
      '<button type="button" class="btn-main" onclick="selectDay(\'' + d + '\')">اختيار اليوم</button>';
    div.appendChild(card);
  }
}

function selectDay(dayStr) {
  selectedDay = dayStr;
  selectedStart = "";
  selectedEnd = "";
  goStep(4);
}

function showSlots() {
  var course = findCourse(selectedCourseId);
  var lec = findLecturer(selectedLecturerId);
  document.getElementById("dayText").innerText =
    course.name + " — " + lec.name + " — " + selectedDay;
  document.getElementById("slotsTitle").innerText =
    "الفترات الزمنية (" + slotMinutes + " دقيقة)";

  var div = document.getElementById("slotsDiv");
  div.innerHTML = "";

  var startMin = toMinutes(workStart);
  var endMin = toMinutes(workEnd);
  var bStart = toMinutes(breakStart);
  var bEnd = toMinutes(breakEnd);
  var breakAdded = false;

  for (var t = startMin; t + slotMinutes <= endMin; t = t + slotMinutes) {
    var slotEndMin = t + slotMinutes;

    if (t < bEnd && slotEndMin > bStart) {
      if (breakAdded == false) {
        var bDiv = document.createElement("div");
        bDiv.className = "break-box";
        bDiv.innerText = "استراحة من " + breakStart + " إلى " + breakEnd;
        div.appendChild(bDiv);
        breakAdded = true;
      }
      continue;
    }

    var sText = toTimeText(t);
    var eText = toTimeText(slotEndMin);
    var isBooked = checkBooked(selectedLecturerId, selectedDay, sText);

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "slot-btn";

    if (isBooked == true) {
      btn.className = "slot-btn booked";
      btn.disabled = true;
      btn.innerHTML = sText + " - " + eText + "<small>محجوز</small>";
    } else if (selectedStart == sText) {
      btn.className = "slot-btn selected";
      btn.innerHTML = sText + " - " + eText + "<small>مختار</small>";
    } else {
      btn.innerHTML = sText + " - " + eText + "<small>متاح</small>";
      btn.setAttribute("onclick", "chooseSlot('" + sText + "', '" + eText + "')");
    }

    div.appendChild(btn);
  }

  if (selectedStart == "") {
    document.getElementById("chooseNote").classList.remove("hidden");
    document.getElementById("bookForm").classList.add("hidden");
  }
}

function chooseSlot(s, e) {
  hideMsg();
  selectedStart = s;
  selectedEnd = e;
  document.getElementById("chooseNote").classList.add("hidden");
  document.getElementById("bookForm").classList.remove("hidden");
  document.getElementById("timeInput").value = s + " إلى " + e;
  showSlots();
}

function showBookings() {
  var div = document.getElementById("bookingsDiv");
  var list = getBookings();

  if (list.length == 0) {
    div.innerHTML = '<p class="note">لا توجد حجوزات محفوظة حتى الآن.</p>';
    document.getElementById("editBox").classList.add("hidden");
    return;
  }

  var html =
    '<table class="bookings-table">' +
    '<thead><tr>' +
    '<th>الطالب</th><th>الرقم الجامعي</th><th>المساق</th><th>المحاضر</th><th>اليوم</th><th>الوقت</th><th>المشروع</th><th>إجراء</th>' +
    '</tr></thead><tbody>';

  for (var i = 0; i < list.length; i++) {
    var b = list[i];
    var c = findCourse(b.courseId);
    var l = findLecturer(b.lecturerId);
    html +=
      '<tr>' +
      '<td>' + b.studentName + '</td>' +
      '<td>' + b.studentId + '</td>' +
      '<td>' + (c ? c.name : b.courseId) + '</td>' +
      '<td>' + (l ? l.name : b.lecturerId) + '</td>' +
      '<td>' + b.day + '</td>' +
      '<td>' + b.start + ' - ' + b.end + '</td>' +
      '<td>' + b.projectTitle + '</td>' +
      '<td class="actions-cell">' +
      '<button type="button" class="edit-btn" onclick="openEditBooking(' + i + ')">تعديل</button>' +
      '<button type="button" class="del-btn" onclick="deleteBooking(' + i + ')">حذف</button>' +
      '</td>' +
      '</tr>';
  }

  html += '</tbody></table>';
  div.innerHTML = html;
}

function openEditBooking(index) {
  var list = getBookings();
  var b = list[index];
  if (!b) return;

  editingIndex = index;
  hideMsg();

  document.getElementById("editErrName").innerText = "";
  document.getElementById("editErrId").innerText = "";
  document.getElementById("editErrEmail").innerText = "";
  document.getElementById("editErrProject").innerText = "";

  document.getElementById("editName").value = b.studentName;
  document.getElementById("editId").value = b.studentId;
  document.getElementById("editEmail").value = b.email;
  document.getElementById("editProject").value = b.projectTitle;

  var courseSel = document.getElementById("editCourse");
  courseSel.innerHTML = "";
  for (var i = 0; i < courses.length; i++) {
    var opt = document.createElement("option");
    opt.value = courses[i].id;
    opt.text = courses[i].name;
    courseSel.appendChild(opt);
  }
  courseSel.value = findCourse(b.courseId) ? b.courseId : courses[0].id;

  fillEditLecturers(b.lecturerId);
  fillEditDays(b.day);
  fillEditSlots(b.start);

  document.getElementById("editBox").classList.remove("hidden");
}

function fillEditLecturers(preferredId) {
  var course = findCourse(document.getElementById("editCourse").value);
  var sel = document.getElementById("editLecturer");
  sel.innerHTML = "";

  if (!course) return;
  for (var i = 0; i < course.lecturers.length; i++) {
    var lec = findLecturer(course.lecturers[i]);
    if (!lec) continue;
    var opt = document.createElement("option");
    opt.value = lec.id;
    opt.text = lec.name;
    sel.appendChild(opt);
  }
  if (preferredId && findLecturer(preferredId) && course.lecturers.indexOf(preferredId) != -1) {
    sel.value = preferredId;
  }
}

function fillEditDays(preferredDay) {
  var lec = findLecturer(document.getElementById("editLecturer").value);
  var sel = document.getElementById("editDay");
  sel.innerHTML = "";

  if (!lec) return;
  for (var i = 0; i < lec.days.length; i++) {
    var opt = document.createElement("option");
    opt.value = lec.days[i];
    opt.text = lec.days[i];
    sel.appendChild(opt);
  }
  if (preferredDay && lec.days.indexOf(preferredDay) != -1) {
    sel.value = preferredDay;
  }
}

function fillEditSlots(preferredStart) {
  var lecId = document.getElementById("editLecturer").value;
  var day = document.getElementById("editDay").value;
  var sel = document.getElementById("editSlot");
  sel.innerHTML = "";

  var slots = getSlotStringsForDay();
  for (var i = 0; i < slots.length; i++) {
    var s = slots[i];
    var busy = checkBookedExcept(lecId, day, s.start, editingIndex);
    if (busy && s.start != preferredStart) continue;

    var opt = document.createElement("option");
    opt.value = s.start + "|" + s.end;
    opt.text = s.start + " - " + s.end + (busy ? " (الحالي)" : "");
    sel.appendChild(opt);
  }

  if (preferredStart) {
    for (var j = 0; j < sel.options.length; j++) {
      if (sel.options[j].value.indexOf(preferredStart + "|") == 0) {
        sel.selectedIndex = j;
        break;
      }
    }
  }
}

function onEditCourseChange() {
  fillEditLecturers("");
  fillEditDays("");
  fillEditSlots("");
}

function onEditLecturerChange() {
  fillEditDays("");
  fillEditSlots("");
}

function onEditDayChange() {
  fillEditSlots("");
}

function cancelEditBooking() {
  editingIndex = -1;
  document.getElementById("editBox").classList.add("hidden");
}

function saveEditedBooking(event) {
  event.preventDefault();
  if (editingIndex < 0) return;

  hideMsg();
  document.getElementById("editErrName").innerText = "";
  document.getElementById("editErrId").innerText = "";
  document.getElementById("editErrEmail").innerText = "";
  document.getElementById("editErrProject").innerText = "";

  var name = document.getElementById("editName").value.trim();
  var stId = document.getElementById("editId").value.trim();
  var email = document.getElementById("editEmail").value.trim();
  var project = document.getElementById("editProject").value.trim();
  var courseId = document.getElementById("editCourse").value;
  var lecturerId = document.getElementById("editLecturer").value;
  var day = document.getElementById("editDay").value;
  var slotVal = document.getElementById("editSlot").value;

  var valid = true;
  var namePattern = /^[A-Za-z\u0600-\u06FF\s]+$/;
  if (name.length < 3 || name.length > 100 || namePattern.test(name) == false) {
    document.getElementById("editErrName").innerText = "اكتب اسماً صحيحاً (3-100 حرف بدون أرقام)";
    valid = false;
  }
  if (/^\d{10}$/.test(stId) == false) {
    document.getElementById("editErrId").innerText = "الرقم الجامعي يجب أن يكون 10 أرقام فقط";
    valid = false;
  }
  if (email.length > 100 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) == false) {
    document.getElementById("editErrEmail").innerText = "البريد الإلكتروني غير صحيح";
    valid = false;
  }
  if (project.length < 5 || project.length > 100) {
    document.getElementById("editErrProject").innerText = "عنوان المشروع يجب أن يكون بين 5 و 100 حرف";
    valid = false;
  }
  if (!slotVal) {
    showMsg("لا توجد فترة متاحة في هذا اليوم.", "bad");
    valid = false;
  }
  if (valid == false) return;

  var parts = slotVal.split("|");
  var start = parts[0];
  var end = parts[1];

  if (checkBookedExcept(lecturerId, day, start, editingIndex)) {
    showMsg("هذه الفترة محجوزة مسبقاً، اختر فترة أخرى.", "bad");
    return;
  }

  var list = getBookings();
  list[editingIndex] = {
    courseId: courseId,
    lecturerId: lecturerId,
    day: day,
    start: start,
    end: end,
    studentName: name,
    studentId: stId,
    email: email,
    projectTitle: project
  };
  saveBookings(list);

  editingIndex = -1;
  document.getElementById("editBox").classList.add("hidden");
  showBookings();
  if (selectedDay != "") showSlots();
  showMsg("تم تعديل الحجز وحفظه بنجاح.", "ok");
}

function deleteBooking(index) {
  var list = getBookings();
  list.splice(index, 1);
  saveBookings(list);
  if (editingIndex == index) cancelEditBooking();
  showBookings();
  if (selectedDay != "") showSlots();
  showMsg("تم حذف الحجز وتحديث توفر الفترة.", "ok");
}

document.getElementById("bookForm").addEventListener("submit", function (event) {
  event.preventDefault();
  hideMsg();

  document.getElementById("errName").innerText = "";
  document.getElementById("errId").innerText = "";
  document.getElementById("errEmail").innerText = "";
  document.getElementById("errProject").innerText = "";

  var name = document.getElementById("nameInput").value.trim();
  var stId = document.getElementById("idInput").value.trim();
  var email = document.getElementById("emailInput").value.trim();
  var project = document.getElementById("projectInput").value.trim();

  var valid = true;

  var namePattern = /^[A-Za-z\u0600-\u06FF\s]+$/;
  if (name.length < 3 || name.length > 100 || namePattern.test(name) == false) {
    document.getElementById("errName").innerText = "اكتب اسماً صحيحاً (3-100 حرف بدون أرقام)";
    valid = false;
  }

  var idPattern = /^\d{10}$/;
  if (idPattern.test(stId) == false) {
    document.getElementById("errId").innerText = "الرقم الجامعي يجب أن يكون 10 أرقام فقط";
    valid = false;
  }

  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (email.length > 100 || emailPattern.test(email) == false) {
    document.getElementById("errEmail").innerText = "البريد الإلكتروني غير صحيح";
    valid = false;
  }

  if (project.length < 5 || project.length > 100) {
    document.getElementById("errProject").innerText = "عنوان المشروع يجب أن يكون بين 5 و 100 حرف";
    valid = false;
  }

  if (valid == false) return;

  if (checkBooked(selectedLecturerId, selectedDay, selectedStart) == true) {
    showMsg("هذه الفترة محجوزة مسبقاً، اختر فترة أخرى.", "bad");
    selectedStart = "";
    selectedEnd = "";
    showSlots();
    return;
  }

  var bookings = getBookings();
  bookings.push({
    courseId: selectedCourseId,
    lecturerId: selectedLecturerId,
    day: selectedDay,
    start: selectedStart,
    end: selectedEnd,
    studentName: name,
    studentId: stId,
    email: email,
    projectTitle: project
  });
  saveBookings(bookings);

  showMsg("تم تأكيد الحجز بنجاح للفترة " + selectedStart + " - " + selectedEnd, "ok");

  document.getElementById("bookForm").reset();
  selectedStart = "";
  selectedEnd = "";
  showSlots();
});

loadSettings();
showCourses();


