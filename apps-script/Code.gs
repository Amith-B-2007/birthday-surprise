/**
 * Code.gs
 * One-Tap Birthday Wish Automation for Google Sheets + Apps Script.
 *
 * How to set up in 2 minutes:
 * 1. Open your Google Sheet -> Extensions -> Apps Script.
 * 2. Paste Message.gs, Code.gs (and optionally Reminder.html).
 * 3. Run setupSheet() once to create the Contacts, Quotes, and Log tabs.
 * 4. Run testRun() to send yourself a sample reminder email immediately.
 * 5. Run setupTriggers() once to turn on the daily automatic check.
 */

const SETTINGS = {
  // Your live One-Tap Send Page on Vercel
  SITE_URL: "https://amith-birthday-surprise.vercel.app",

  // Your name and signature
  SENDER_NAME: "Amith",
  SIGNATURE: "– Amith",

  // Leave empty to send the reminder to the Google account that owns this Sheet,
  // or put your email address here, e.g. "amith@gmail.com"
  REMINDER_EMAIL: "",

  // Hour of the day (0 to 23, in Asia/Kolkata IST) when the daily trigger runs.
  // 0 = between 12:00 AM and 1:00 AM midnight; 7 = between 7:00 AM and 8:00 AM.
  REMINDER_HOUR_IST: 0,

  // How many past days to catch up if Google ever missed a trigger (LastSent prevents duplicates)
  CATCHUP_DAYS: 2,

  // Also include a "Tomorrow's Birthdays" heads-up section when someone's birthday is tomorrow
  SEND_DAY_BEFORE_HEADSUP: true,

  // Default country code added to 10-digit mobile numbers
  DEFAULT_COUNTRY_CODE: "91",

  // Optional: free push notification to your phone via https://ntfy.sh
  // Put a secret topic name here (e.g. "amith-bday-alerts-98412") and subscribe to it in the ntfy app.
  NTFY_TOPIC: "",

  // Optional: free Gemini API key from https://aistudio.google.com/apikey
  // Leave empty to use the curated Quotes tab (100% offline/free).
  GEMINI_API_KEY: "",
};

const TAB_CONTACTS = "Contacts";
const TAB_QUOTES = "Quotes";
const TAB_LOG = "Log";

/**
 * Adds a "🎂 Birthday Automation" menu to the Google Sheet toolbar.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("🎂 Birthday Automation")
    .addItem("🛠️ 1. Setup Tabs & Sample Data", "setupSheet")
    .addItem("⏰ 2. Enable Daily Automatic Trigger", "setupTriggers")
    .addSeparator()
    .addItem("🧪 3. Send Test Reminder Now", "testRun")
    .addItem("▶️ 4. Run Today's Birthday Check Now", "dailyRun")
    .addToUi();
}

/**
 * 1. Creates and formats the Contacts, Quotes, and Log tabs if they don't exist yet.
 */
function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // --- 1. Contacts Tab ---
  let contactsSheet = ss.getSheetByName(TAB_CONTACTS);
  if (!contactsSheet) {
    contactsSheet = ss.insertSheet(TAB_CONTACTS);
  }
  if (contactsSheet.getLastRow() === 0) {
    const headers = [
      "Name",
      "Relation",
      "Day",
      "Month",
      "Year",
      "Phone",
      "Email",
      "Channels",
      "Note",
      "Active",
      "LastSent",
      "UsedQuotes",
    ];
    contactsSheet.appendRow(headers);
    contactsSheet.getRange(1, 1, 1, headers.length)
      .setFontWeight("bold")
      .setBackground("#f3e8ff")
      .setFontColor("#3b0764");
    contactsSheet.setFrozenRows(1);

    // Add 2 sample rows (one set to today's date so you can test immediately!)
    const now = getIstDateParts(new Date());
    contactsSheet.appendRow([
      "Bestie (Sample)",
      "bestie",
      now.day,
      now.month,
      2001,
      "919876543210",
      "friend.sample@example.com",
      "wa,sms,email",
      "Can't wait to celebrate together!",
      true,
      "",
      "",
    ]);
    contactsSheet.appendRow([
      "Rahul (Sample)",
      "bestie",
      13,
      10,
      2000,
      "919876500000",
      "rahul.sample@example.com",
      "wa,sms,email",
      "",
      true,
      "",
      "",
    ]);

    // Format Active column as checkboxes
    contactsSheet.getRange(2, 10, 50, 1).insertCheckboxes();
  }

  // --- 2. Quotes Tab ---
  let quotesSheet = ss.getSheetByName(TAB_QUOTES);
  if (!quotesSheet) {
    quotesSheet = ss.insertSheet(TAB_QUOTES);
  }
  if (quotesSheet.getLastRow() === 0) {
    const qHeaders = ["ID", "Quote", "Author", "Relations"];
    quotesSheet.appendRow(qHeaders);
    quotesSheet.getRange(1, 1, 1, qHeaders.length)
      .setFontWeight("bold")
      .setBackground("#fce7f3")
      .setFontColor("#831843");
    quotesSheet.setFrozenRows(1);

    if (typeof DEFAULT_QUOTES !== "undefined" && DEFAULT_QUOTES.length > 0) {
      quotesSheet.getRange(2, 1, DEFAULT_QUOTES.length, 4).setValues(DEFAULT_QUOTES);
    }
  }

  // --- 3. Log Tab ---
  let logSheet = ss.getSheetByName(TAB_LOG);
  if (!logSheet) {
    logSheet = ss.insertSheet(TAB_LOG);
  }
  if (logSheet.getLastRow() === 0) {
    const lHeaders = ["Timestamp (IST)", "Name", "Type", "QuoteID", "SendPageLink"];
    logSheet.appendRow(lHeaders);
    logSheet.getRange(1, 1, 1, lHeaders.length)
      .setFontWeight("bold")
      .setBackground("#e0f2fe")
      .setFontColor("#0c4a6e");
    logSheet.setFrozenRows(1);
  }

  Logger.log("✅ setupSheet complete: Contacts, Quotes, and Log tabs are ready.");
}

/**
 * 2. Installs the daily time-driven trigger (and optional Form Submit trigger).
 */
function setupTriggers() {
  const existing = ScriptApp.getProjectTriggers();
  for (let i = 0; i < existing.length; i++) {
    const fn = existing[i].getHandlerFunction();
    if (fn === "dailyRun" || fn === "onFormSubmit") {
      ScriptApp.deleteTrigger(existing[i]);
    }
  }

  ScriptApp.newTrigger("dailyRun")
    .timeBased()
    .inTimezone("Asia/Kolkata")
    .everyDays(1)
    .atHour(SETTINGS.REMINDER_HOUR_IST || 0)
    .create();

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss.getFormUrl()) {
    ScriptApp.newTrigger("onFormSubmit")
      .forSpreadsheet(ss)
      .onFormSubmit()
      .create();
  }

  Logger.log("✅ Triggers installed: dailyRun will run every day at hour " + (SETTINGS.REMINDER_HOUR_IST || 0) + " IST.");
}

/**
 * 3. Sends a test reminder email right now without modifying LastSent in the Sheet.
 */
function testRun() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const quotesList = loadQuotes(ss);
  const now = getIstDateParts(new Date());

  const sampleContact = {
    name: "Bestie",
    relation: "bestie",
    day: now.day,
    month: now.month,
    birthYear: 2001,
    phone: "919876543210",
    email: "friend@example.com",
    channels: ["wa", "sms", "email"],
    note: "Hope this year brings you everything you've wished for!",
    usedQuotes: [],
  };

  const pkg = buildBirthdayPackage(sampleContact, quotesList, now.year);
  sendReminderEmail(
    [pkg],
    [],
    "🧪 [TEST] 🎂 1 birthday today: " + pkg.name,
    "Test Birthday Reminder"
  );
  sendNtfyPush([pkg]);
  Logger.log("✅ Test reminder sent to " + getReminderEmailAddress() + ". Open your inbox and tap 'Send Wishes'!");
}

/**
 * 4. Main daily job run by the time trigger.
 */
function dailyRun() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  try {
    const contactsSheet = ss.getSheetByName(TAB_CONTACTS);
    if (!contactsSheet) {
      throw new Error("Contacts tab not found. Run setupSheet() first.");
    }

    const quotesList = loadQuotes(ss);
    const contacts = loadContacts(contactsSheet);
    const todayDate = new Date();
    const today = getIstDateParts(todayDate);

    // Build list of dates to check for today + catchup window
    const checkDates = [];
    const maxCatchup = Math.max(0, Number(SETTINGS.CATCHUP_DAYS) || 0);
    for (let offset = 0; offset <= maxCatchup; offset++) {
      const d = new Date(todayDate.getTime() - offset * 86400000);
      checkDates.push(getIstDateParts(d));
    }

    const duePackages = [];
    const matchedContacts = [];

    for (let i = 0; i < contacts.length; i++) {
      const c = contacts[i];
      if (!c.active) continue;
      if (String(c.lastSent) === String(today.year)) continue;

      const isDue = checkDates.some(function (dt) {
        return isBirthdayOnDate(c.day, c.month, dt.day, dt.month, dt.year);
      });

      if (isDue) {
        const pkg = buildBirthdayPackage(c, quotesList, today.year);
        duePackages.push(pkg);
        matchedContacts.push({ contact: c, pkg: pkg });
      }
    }

    // Check tomorrow's birthdays for optional heads-up
    const tomorrowPackages = [];
    if (SETTINGS.SEND_DAY_BEFORE_HEADSUP) {
      const tmrw = getIstDateParts(new Date(todayDate.getTime() + 86400000));
      for (let i = 0; i < contacts.length; i++) {
        const c = contacts[i];
        if (!c.active) continue;
        if (isBirthdayOnDate(c.day, c.month, tmrw.day, tmrw.month, tmrw.year)) {
          tomorrowPackages.push(buildBirthdayPackage(c, quotesList, tmrw.year));
        }
      }
    }

    if (duePackages.length === 0 && tomorrowPackages.length === 0) {
      Logger.log("No birthdays today or tomorrow.");
      return;
    }

    // Send reminder email if there are today's birthdays (or a standalone heads-up for tomorrow)
    if (duePackages.length > 0) {
      const names = duePackages.map(function (p) { return p.name; }).join(", ");
      const subject = "🎂 " + duePackages.length + " birthday" + (duePackages.length > 1 ? "s" : "") + " today: " + names;
      sendReminderEmail(duePackages, tomorrowPackages, subject, "Today's Birthday Wishes");
      sendNtfyPush(duePackages);

      // Update LastSent, UsedQuotes, and Log
      for (let j = 0; j < matchedContacts.length; j++) {
        const entry = matchedContacts[j];
        const rowNum = entry.contact.rowNumber;
        const newUsed = entry.pkg.resetUsedQuotes
          ? [entry.pkg.quoteId]
          : entry.contact.usedQuotes.concat([entry.pkg.quoteId]);

        contactsSheet.getRange(rowNum, 11).setValue(today.year); // Col 11: LastSent
        contactsSheet.getRange(rowNum, 12).setValue(newUsed.join(",")); // Col 12: UsedQuotes
        appendLog(ss, entry.pkg.name, "SENT_REMINDER", entry.pkg.quoteId, entry.pkg.sendPageUrl);
      }
    } else if (tomorrowPackages.length > 0) {
      const tNames = tomorrowPackages.map(function (p) { return p.name; }).join(", ");
      const tSubject = "⏰ Heads-up: " + tNames + "'s birthday is tomorrow!";
      sendReminderEmail(tomorrowPackages, [], tSubject, "Tomorrow's Birthday Heads-Up");
    }
  } catch (err) {
    Logger.log("Error in dailyRun: " + err.message);
    try {
      MailApp.sendEmail(
        getReminderEmailAddress(),
        "⚠️ Birthday Automation Error",
        "Something went wrong in dailyRun():\n\n" + err.stack
      );
    } catch (_) {}
    throw err;
  }
}

/**
 * Optional Google Form handler: cleans a form submission and appends it to Contacts.
 * Expected Form fields (in order after Timestamp):
 * Name | Relation | Birthday (Date) | Phone | Email | Note
 */
function onFormSubmit(e) {
  if (!e || !e.values) return;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const contactsSheet = ss.getSheetByName(TAB_CONTACTS);
  if (!contactsSheet) return;

  const vals = e.values; // [Timestamp, Name, Relation, BirthdayDate, Phone, Email, Note]
  const name = String(vals[1] || "").trim().slice(0, 40);
  if (!name) return;

  const relation = String(vals[2] || "friend").trim().toLowerCase() || "friend";
  const dateRaw = vals[3] ? new Date(vals[3]) : null;
  let day = "";
  let month = "";
  let year = "";
  if (dateRaw && !isNaN(dateRaw.getTime())) {
    const parts = getIstDateParts(dateRaw);
    day = parts.day;
    month = parts.month;
    if (parts.year > 1920 && parts.year <= new Date().getFullYear()) {
      year = parts.year;
    }
  }
  const phone = normalisePhone(vals[4] || "", SETTINGS.DEFAULT_COUNTRY_CODE);
  const email = String(vals[5] || "").trim();
  const note = String(vals[6] || "").trim();

  contactsSheet.appendRow([
    name,
    relation,
    day,
    month,
    year,
    phone,
    email,
    "wa,sms,email",
    note,
    true,
    "",
    "",
  ]);
}

/* ---------- Helper Functions ---------- */

function getIstDateParts(dateObj) {
  const formatted = Utilities.formatDate(dateObj, "Asia/Kolkata", "yyyy-M-d");
  const parts = formatted.split("-").map(Number);
  return { year: parts[0], month: parts[1], day: parts[2] };
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Matches a contact's (bDay, bMonth) against (checkDay, checkMonth, checkYear).
 * Handles Feb 29 birthdays on Feb 28 in non-leap years.
 */
function isBirthdayOnDate(bDay, bMonth, checkDay, checkMonth, checkYear) {
  if (bDay === checkDay && bMonth === checkMonth) return true;
  if (!isLeapYear(checkYear) && bMonth === 2 && bDay === 29 && checkMonth === 2 && checkDay === 28) {
    return true;
  }
  return false;
}

function getReminderEmailAddress() {
  if (SETTINGS.REMINDER_EMAIL && SETTINGS.REMINDER_EMAIL.trim()) {
    return SETTINGS.REMINDER_EMAIL.trim();
  }
  return Session.getEffectiveUser().getEmail();
}

function loadContacts(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, 12).getValues();
  const list = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const name = String(r[0] || "").trim();
    const day = Number(r[2]);
    const month = Number(r[3]);
    if (!name || !day || !month) continue;

    const channelsRaw = String(r[7] || "wa,sms,email")
      .split(",")
      .map(function (c) { return c.trim().toLowerCase(); })
      .filter(function (c) {
        return c === "wa" || c === "whatsapp" || c === "sms" || c === "email";
      })
      .map(function (c) { return c === "whatsapp" ? "wa" : c; });

    const activeCell = r[9];
    const isActive = activeCell === true ||
      String(activeCell).toLowerCase() === "true" ||
      String(activeCell).toLowerCase() === "yes" ||
      activeCell === "✅" ||
      activeCell === "";

    const usedQuotes = String(r[11] || "")
      .split(",")
      .map(function (s) { return s.trim(); })
      .filter(Boolean);

    list.push({
      rowNumber: i + 2,
      name: name,
      relation: String(r[1] || "friend").trim().toLowerCase(),
      day: day,
      month: month,
      birthYear: r[4] ? Number(r[4]) : null,
      phone: normalisePhone(r[5], SETTINGS.DEFAULT_COUNTRY_CODE),
      email: String(r[6] || "").trim(),
      channels: channelsRaw.length ? channelsRaw : ["wa", "sms", "email"],
      note: String(r[8] || "").trim(),
      active: isActive,
      lastSent: r[10] ? String(r[10]).trim() : "",
      usedQuotes: usedQuotes,
    });
  }
  return list;
}

function loadQuotes(ss) {
  const sheet = ss.getSheetByName(TAB_QUOTES);
  const rawRows = (sheet && sheet.getLastRow() >= 2)
    ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues()
    : DEFAULT_QUOTES;

  const list = [];
  for (let i = 0; i < rawRows.length; i++) {
    const r = rawRows[i];
    const id = String(r[0] || ("q" + (i + 1))).trim();
    const text = String(r[1] || "").trim();
    if (!text) continue;
    const author = String(r[2] || "").trim();
    const tags = String(r[3] || "all")
      .split(",")
      .map(function (t) { return t.trim().toLowerCase(); })
      .filter(Boolean);
    list.push({ id: id, text: text, author: author, tags: tags.length ? tags : ["all"] });
  }
  return list;
}

function appendLog(ss, name, status, quoteId, link) {
  const logSheet = ss.getSheetByName(TAB_LOG);
  if (!logSheet) return;
  const stamp = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss");
  logSheet.appendRow([stamp, name, status, quoteId, link]);
}

function sendReminderEmail(items, tomorrowItems, subject, headerBadge) {
  const recipient = getReminderEmailAddress();
  const titleText = items.length === 1
    ? "It's " + items[0].name + "'s Birthday! 🎉"
    : items.length + " Birthdays to Celebrate! 🎉";

  let htmlBody = "";
  try {
    const tpl = HtmlService.createTemplateFromFile("Reminder");
    tpl.items = items;
    tpl.tomorrowItems = tomorrowItems || [];
    tpl.headerBadge = headerBadge || "Birthday Reminder";
    tpl.titleText = titleText;
    tpl.senderName = SETTINGS.SENDER_NAME || "Amith";
    htmlBody = tpl.evaluate().getContent();
  } catch (_) {
    // Fallback inline HTML if Reminder.html was not added as a separate file
    htmlBody = renderInlineReminderHtml(items, tomorrowItems || [], headerBadge, titleText);
  }

  const plainLines = items.map(function (item) {
    return [
      "🎂 " + item.name + " (" + item.relationLabel + (item.age ? ", turning " + item.age : "") + ")",
      "Quote: \"" + item.quoteText + "\"" + (item.quoteAuthor ? " — " + item.quoteAuthor : ""),
      "One-Tap Send Page (WhatsApp, SMS & Email): " + item.sendPageUrl,
      "",
    ].join("\n");
  });

  if (tomorrowItems && tomorrowItems.length > 0) {
    plainLines.push("⏰ Heads-up for tomorrow: " + tomorrowItems.map(function (t) { return t.name; }).join(", "));
  }

  MailApp.sendEmail({
    to: recipient,
    subject: subject,
    body: plainLines.join("\n"),
    htmlBody: htmlBody,
  });
}

function renderInlineReminderHtml(items, tomorrowItems, headerBadge, titleText) {
  const cards = items.map(function (item) {
    const ageStr = item.age ? " · Turning " + item.age : "";
    return (
      '<div style="margin-bottom:18px;padding:18px;border:1px solid #3b2a5e;border-radius:18px;background:#1e1438;color:#ffffff;">' +
      '<div style="font-size:13px;color:#ffb3d2;font-weight:600;margin-bottom:4px;">' +
      escapeHtml(item.relationEmoji + " " + item.relationLabel + ageStr) +
      "</div>" +
      '<h2 style="margin:0 0 10px;font-size:22px;color:#ffffff;">' + escapeHtml(item.name) + "</h2>" +
      '<div style="margin-bottom:14px;padding:12px;border-radius:10px;background:#120b24;font-size:13px;line-height:1.5;color:#e9d8fd;white-space:pre-line;">' +
      escapeHtml(item.message) +
      "</div>" +
      '<div style="text-align:center;margin-bottom:10px;">' +
      '<a href="' + item.sendPageUrl + '" target="_blank" style="display:block;padding:14px 20px;border-radius:999px;background:#ff4d8d;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;">' +
      "🎂 Send Wishes (WhatsApp, SMS &amp; Email) →" +
      "</a></div>" +
      '<div style="text-align:center;font-size:12px;color:#c4a8ff;">Quick links: ' +
      '<a href="' + item.waDirectUrl + '" target="_blank" style="color:#4ade80;margin:0 6px;">💬 WhatsApp Direct</a> · ' +
      '<a href="' + item.mailtoDirectUrl + '" target="_blank" style="color:#ff9ccb;margin:0 6px;">✉️ Email Direct</a>' +
      "</div></div>"
    );
  }).join("");

  const tomorrowHtml = tomorrowItems.length
    ? '<div style="margin-top:14px;padding:12px 16px;border-radius:12px;background:#271a47;color:#ffd6e8;font-size:13px;">' +
      "⏰ <strong>Tomorrow's birthdays:</strong> " +
      escapeHtml(tomorrowItems.map(function (t) { return t.name + " (" + t.relationLabel + ")"; }).join(", ")) +
      "</div>"
    : "";

  return (
    '<div style="padding:24px 12px;background:#0b0716;font-family:sans-serif;color:#f7f2ff;">' +
    '<div style="max-width:560px;margin:0 auto;padding:24px;background:#160e2c;border-radius:24px;border:1px solid #3b2a5e;">' +
    '<div style="text-align:center;margin-bottom:20px;">' +
    '<span style="padding:5px 14px;border-radius:999px;background:#2d1b4e;color:#ffd6e8;font-size:12px;font-weight:600;">🎂 ' +
    escapeHtml(headerBadge || "Birthday Reminder") +
    "</span>" +
    '<h1 style="margin:12px 0 4px;font-size:24px;color:#ffffff;">' + escapeHtml(titleText) + "</h1>" +
    '<p style="margin:0;font-size:14px;color:#d8c8f8;">Tap Send Wishes to open WhatsApp, SMS &amp; Email with the message pre-filled.</p>' +
    "</div>" +
    cards +
    tomorrowHtml +
    "</div></div>"
  );
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Optional: sends a push notification via ntfy.sh if SETTINGS.NTFY_TOPIC is set.
 * Privacy-safe: sends only the person's first name and the Send-page link (never raw phone numbers).
 */
function sendNtfyPush(items) {
  const topic = String(SETTINGS.NTFY_TOPIC || "").trim();
  if (!topic || !items.length) return;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    try {
      UrlFetchApp.fetch("https://ntfy.sh/" + encodeURIComponent(topic), {
        method: "post",
        headers: {
          "Title": "Birthday today: " + item.name,
          "Priority": "high",
          "Tags": "birthday,tada",
          "Click": item.sendPageUrl,
        },
        payload: "Tap to send WhatsApp, SMS & Email wishes to " + item.name + " (" + item.relationLabel + ")",
        muteHttpExceptions: true,
      });
    } catch (_) {}
  }
}
