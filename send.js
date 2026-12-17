(() => {
  "use strict";

  // If someone opens an old interactive surprise link (#to=Bestie&on=13-10),
  // forward them to the archived surprise site so old links keep working.
  const initialHash = new URLSearchParams(location.hash.slice(1));
  if (initialHash.has("to") && initialHash.has("on")) {
    location.replace(`old-site/${location.hash}`);
    return;
  }

  const $ = (sel) => document.querySelector(sel);
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const setVars = (node, vars) => {
    for (const [key, value] of Object.entries(vars)) node.style.setProperty(`--${key}`, value);
    return node;
  };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const buzz = (pattern) => {
    if (navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(pattern);
  };

  /* ---------- Backdrop sparkles, stars, and confetti ---------- */

  for (let i = 0; i < 18; i++) {
    $("#sparkles").append(
      setVars(el("i", "", "✦"), {
        x: `${rand(2, 98)}%`,
        y: `${rand(2, 96)}%`,
        s: `${rand(8, 18)}px`,
        t: `${rand(2.5, 5)}s`,
        d: `${-rand(0, 5)}s`,
      })
    );
  }
  for (let i = 0; i < 45; i++) {
    $("#night-sky").append(
      setVars(el("i"), {
        x: `${rand(0, 100)}%`,
        y: `${rand(0, 100)}%`,
        s: `${rand(1, 2.6)}px`,
        t: `${rand(2, 5)}s`,
        d: `${-rand(0, 5)}s`,
      })
    );
  }

  const confetti = (() => {
    const canvas = $("#confetti");
    const ctx = canvas.getContext("2d");
    const colors = ["#f43f6e", "#ec4899", "#f97316", "#fde047", "#22d3ee", "#a855f7", "#4ade80"];
    let pieces = [];
    let running = false;
    let last = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener("resize", resize);
    resize();

    function frame(now) {
      const elapsed = (now - last) / 16.67;
      const dt = Math.min(elapsed, 3);
      last = now;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      pieces = pieces.filter((p) => p.life > 0 && p.y < innerHeight + 40);
      for (const p of pieces) {
        const drag = Math.pow(p.drag, dt);
        p.vy += p.gravity * dt;
        p.vx *= drag;
        p.vy *= drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
        p.life -= elapsed;
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 40));
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      running = pieces.length > 0;
      if (running) requestAnimationFrame(frame);
    }

    function burst(x = innerWidth / 2, y = innerHeight * 0.4, count = 75) {
      if (reducedMotion) return;
      for (let i = 0; i < count; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(3, 10);
        pieces.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 3.5,
          w: rand(6, 10),
          h: rand(8, 15),
          rot: rand(0, Math.PI * 2),
          spin: rand(-0.25, 0.25),
          gravity: 0.14,
          drag: 0.99,
          color: pick(colors),
          life: rand(70, 140),
        });
      }
      if (!running) {
        running = true;
        last = performance.now();
        requestAnimationFrame(frame);
      }
    }

    return { burst };
  })();

  /* ---------- Normalisation & Quote Helpers ---------- */

  function cleanPhone(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (!digits) return "";
    // 10-digit Indian mobile number -> prepend default country code (91)
    if (digits.length === 10 && /^[6-9]/.test(digits)) {
      return `${CONFIG.defaultCountryCode || "91"}${digits}`;
    }
    // Strip leading 0 on 11-digit local format (e.g. 09876543210)
    if (digits.length === 11 && digits.startsWith("0")) {
      return `${CONFIG.defaultCountryCode || "91"}${digits.slice(1)}`;
    }
    return digits;
  }

  function formatPhoneDisplay(clean) {
    if (!clean) return "";
    if (clean.length === 12 && clean.startsWith("91")) {
      return `+91 ${clean.slice(2, 7)} ${clean.slice(7)}`;
    }
    return `+${clean}`;
  }

  function getRelationInfo(relKey) {
    const key = String(relKey || "friend").trim().toLowerCase();
    if (CONFIG.relations && CONFIG.relations[key]) {
      return { key, ...CONFIG.relations[key] };
    }
    return {
      key: key || "friend",
      label: key ? key.charAt(0).toUpperCase() + key.slice(1) : "Friend",
      emoji: "🎂",
      line: "Wishing you a year full of laughter, good health, and wonderful memories ahead! ✨",
    };
  }

  function pickQuoteForRelation(relKey, excludeText) {
    const key = String(relKey || "friend").trim().toLowerCase();
    const allQuotes = CONFIG.quotes || [];
    const matching = allQuotes.filter((q) => q.tags.includes(key) || q.tags.includes("all"));
    const pool = matching.length ? matching : allQuotes;
    const withoutCurrent = pool.filter((q) => q.text !== excludeText);
    return pick(withoutCurrent.length ? withoutCurrent : pool) || {
      text: "Count your life by smiles, not tears. Count your age by friends, not years.",
      author: "John Lennon",
    };
  }

  function ordinal(n) {
    const num = Number(n);
    if (!Number.isInteger(num) || num <= 0) return "";
    const mod100 = num % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
    switch (num % 10) {
      case 1: return `${num}st`;
      case 2: return `${num}nd`;
      case 3: return `${num}rd`;
      default: return `${num}th`;
    }
  }

  /* ---------- State ---------- */

  const state = {
    name: "Bestie",
    relation: "bestie",
    age: "",
    day: "",
    month: "",
    phone: "",
    email: "",
    note: "",
    tone: "heartfelt",
    includeSurprise: false,
    channels: ["wa", "sms", "email"],
    quoteText: "",
    quoteAuthor: "",
    subject: "",
    message: "",
  };

  function buildSurpriseSiteUrl(customState = state) {
    const now = new Date();
    const d = Number(customState.day) || now.getDate();
    const m = Number(customState.month) || (now.getMonth() + 1);
    const params = new URLSearchParams({
      to: customState.name || "Bestie",
      for: customState.relation || "bestie",
      on: `${d}-${m}`,
    });
    if (d === now.getDate() && m === now.getMonth() + 1) params.set("open", "1");
    if (customState.age) params.set("age", customState.age);
    if (customState.note) params.set("m", customState.note);
    const base = CONFIG.siteUrl ? CONFIG.siteUrl.replace(/\/$/, "") : location.origin;
    return `${base}/old-site/#${params.toString()}`;
  }

  function getToneBodyLine(rel) {
    const name = state.name;
    switch (state.tone) {
      case "funny":
        return `Another year wiser, hotter, and still way cooler than everyone else! 😂 Don't eat *all* the cake without me, ${name}! 🍰🎉`;
      case "short":
        return `Wishing you the happiest of birthdays filled with joy, good health, and great memories! ✨`;
      case "formal":
        return `Wishing you a very Happy Birthday and a wonderful year of continued success, good health, and happiness ahead. 🌟`;
      case "heartfelt":
      default:
        return rel.line;
    }
  }

  function buildFullMessage() {
    const rel = getRelationInfo(state.relation);
    const ageWord = state.age ? ` ${ordinal(state.age)}` : "";
    const greeting =
      state.tone === "formal"
        ? `🌟 Wishing you a very Happy${ageWord} Birthday, ${state.name}!`
        : `🎂 Happy${ageWord} Birthday, ${state.name}! 🎉`;
    const quoteLine = state.quoteAuthor
      ? `"${state.quoteText}"\n— ${state.quoteAuthor}`
      : `"${state.quoteText}"`;
    const toneLine = getToneBodyLine(rel);
    const bodyLine = state.note
      ? `${toneLine}\n\n${state.note}`
      : toneLine;
    const surprisePart = state.includeSurprise
      ? `\n\n🎁 I also made an interactive birthday surprise for you — tap to open:\n${buildSurpriseSiteUrl()}`
      : "";
    const sig = CONFIG.signature || `– ${CONFIG.builtBy || "Amith"}`;
    if (state.tone === "short") {
      return `${greeting}\n\n${bodyLine}${surprisePart}\n${sig}`;
    }
    return `${greeting}\n\n${quoteLine}\n\n${bodyLine}${surprisePart}\n${sig}`;
  }

  function buildConciseSmsMessage() {
    const ageWord = state.age ? ` ${ordinal(state.age)}` : "";
    const quotePart = state.quoteAuthor
      ? `"${state.quoteText}" (${state.quoteAuthor})`
      : `"${state.quoteText}"`;
    const notePart = state.note ? ` ${state.note}` : " Wishing you a wonderful year ahead!";
    const surprisePart = state.includeSurprise ? ` 🎁 Surprise: ${buildSurpriseSiteUrl()}` : "";
    const sig = CONFIG.signature || `-${CONFIG.builtBy || "Amith"}`;
    return `Happy${ageWord} Birthday, ${state.name}! 🎂 ${quotePart}${notePart}${surprisePart} ${sig}`;
  }

  function buildDefaultSubject() {
    const ageWord = state.age ? ` ${ordinal(state.age)}` : "";
    return `Happy${ageWord} Birthday, ${state.name}! 🎂`;
  }

  /* ---------- Sent Tracking (localStorage per person + year) ---------- */

  function sentStorageKey() {
    const year = new Date().getFullYear();
    const slug = (state.name || "default").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return `bday-sent-${year}-${slug}`;
  }

  function getSentMap() {
    try {
      return JSON.parse(localStorage.getItem(sentStorageKey()) || "{}");
    } catch {
      return {};
    }
  }

  function markChannelSent(ch) {
    const map = getSentMap();
    map[ch] = true;
    try {
      localStorage.setItem(sentStorageKey(), JSON.stringify(map));
    } catch {}
    renderSentStatus();
  }

  function clearSentStatus() {
    try {
      localStorage.removeItem(sentStorageKey());
    } catch {}
    renderSentStatus();
  }

  /* ---------- URL Hash Parsing & Serialisation ---------- */

  const LAST_PERSON_KEY = "bday-active-person-v1";
  const GENERIC_REL_NAMES = new Set(
    Object.values(CONFIG.relations || {}).map((r) => r.label.toLowerCase())
  );

  function isGenericName(name) {
    const clean = String(name || "").trim().toLowerCase();
    return !clean || GENERIC_REL_NAMES.has(clean);
  }

  function saveLastActivePerson() {
    try {
      localStorage.setItem(
        LAST_PERSON_KEY,
        JSON.stringify({
          name: state.name,
          relation: state.relation,
          age: state.age,
          day: state.day,
          month: state.month,
          phone: state.phone,
          email: state.email,
          note: state.note,
          tone: state.tone,
          includeSurprise: state.includeSurprise,
        })
      );
    } catch {}
  }

  function loadFromHash() {
    const params = new URLSearchParams(location.hash.slice(1));
    const rawName = (params.get("n") || "").trim();
    if (rawName.toLowerCase() === "priya") {
      history.replaceState(null, "", location.pathname);
      params.delete("n");
    }

    // If no hash is provided, restore the last person you were wishing instead of resetting to Bestie
    let saved = null;
    if (!params.has("n") && !params.has("r")) {
      try {
        saved = JSON.parse(localStorage.getItem(LAST_PERSON_KEY) || "null");
      } catch {
        saved = null;
      }
    }

    state.relation = (params.get("r") || (saved && saved.relation) || "sister").trim().toLowerCase().slice(0, 24) || "sister";
    const defaultLabel = getRelationInfo(state.relation).label;
    state.name = (params.get("n") || (saved && saved.name) || defaultLabel).trim().slice(0, 40) || defaultLabel;
    state.age = (params.get("a") || (saved && saved.age) || "").replace(/\D/g, "").slice(0, 3);
    state.day = (params.get("d") || (saved && saved.day) || "").replace(/\D/g, "").slice(0, 2);
    state.month = (params.get("mo") || (saved && saved.month) || "").replace(/\D/g, "").slice(0, 2);
    state.phone = cleanPhone(params.get("p") || (saved && saved.phone) || "");
    state.email = (params.get("e") || (saved && saved.email) || "").trim().slice(0, 100);
    state.note = (params.get("note") || (saved && saved.note) || "").trim().slice(0, 250);
    state.tone = (params.get("t") || (saved && saved.tone) || "heartfelt").trim().toLowerCase();
    state.includeSurprise = params.has("sur") ? params.get("sur") === "1" : Boolean(saved && saved.includeSurprise);

    const chParam = params.get("c");
    if (chParam) {
      state.channels = chParam
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter((s) => ["wa", "sms", "email"].includes(s));
      if (!state.channels.length) state.channels = ["wa", "sms", "email"];
    } else {
      state.channels = ["wa", "sms", "email"];
    }

    const qParam = (params.get("q") || "").trim();
    const qaParam = (params.get("qa") || "").trim();
    if (qParam) {
      state.quoteText = qParam;
      state.quoteAuthor = qaParam;
    } else {
      const picked = pickQuoteForRelation(state.relation);
      state.quoteText = picked.text;
      state.quoteAuthor = picked.author;
    }

    state.subject = (params.get("s") || "").trim() || buildDefaultSubject();
    state.message = (params.get("m") || "").trim() || buildFullMessage();
  }

  function buildShareUrl(customState = state) {
    const params = new URLSearchParams();
    params.set("n", customState.name);
    params.set("r", customState.relation);
    if (customState.age) params.set("a", customState.age);
    if (customState.day) params.set("d", customState.day);
    if (customState.month) params.set("mo", customState.month);
    if (customState.phone) params.set("p", customState.phone);
    if (customState.email) params.set("e", customState.email);
    if (customState.note) params.set("note", customState.note);
    if (customState.tone && customState.tone !== "heartfelt") params.set("t", customState.tone);
    if (customState.includeSurprise) params.set("sur", "1");
    if (customState.quoteText) params.set("q", customState.quoteText);
    if (customState.quoteAuthor) params.set("qa", customState.quoteAuthor);
    if (customState.subject) params.set("s", customState.subject);
    if (customState.message) params.set("m", customState.message);
    const base = `${location.origin}${location.pathname}`;
    return `${base}#${params.toString()}`;
  }

  /* ---------- UI Rendering ---------- */

  const wishName = $("#wish-name");
  const wishEyebrow = $("#wish-eyebrow");
  const contactPills = $("#contact-pills");
  const quoteTag = $("#quote-tag");
  const quoteText = $("#quote-text");
  const quoteAuthor = $("#quote-author");
  const wishMessage = $("#wish-message");
  const wishSubject = $("#wish-subject");
  const charMeta = $("#char-meta");

  const btnWa = $("#btn-wa");
  const btnSms = $("#btn-sms");
  const btnEmail = $("#btn-email");
  const btnGmail = $("#btn-gmail");
  const metaWa = $("#meta-wa");
  const metaSms = $("#meta-sms");
  const metaEmail = $("#meta-email");
  const statusWa = $("#status-wa");
  const statusSms = $("#status-sms");
  const statusEmail = $("#status-email");
  const channelProgress = $("#channel-progress");
  const clearSentBtn = $("#clear-sent-btn");

  function smsSegmentInfo(text) {
    const len = [...text].length;
    // Any non-GSM character (like emoji) switches SMS encoding to UCS-2 (70 chars single, 67 multipart)
    const hasUnicode = /[^\x00-\x7F]/.test(text);
    const singleLimit = hasUnicode ? 70 : 160;
    const multiLimit = hasUnicode ? 67 : 153;
    const parts = len === 0 ? 0 : len <= singleLimit ? 1 : Math.ceil(len / multiLimit);
    return `${len} chars · ~${parts} SMS part${parts === 1 ? "" : "s"}`;
  }

  function updateChannelLinks() {
    const msg = wishMessage.value;
    const subj = wishSubject.value || buildDefaultSubject();
    state.message = msg;
    state.subject = subj;

    charMeta.textContent = smsSegmentInfo(msg);

    const encMsg = encodeURIComponent(msg);
    const encSubj = encodeURIComponent(subj);

    // 1. WhatsApp link (wa.me)
    const phone = state.phone;
    btnWa.href = phone ? `https://wa.me/${phone}?text=${encMsg}` : `https://wa.me/?text=${encMsg}`;
    metaWa.textContent = phone
      ? `To ${formatPhoneDisplay(phone)} · opens WhatsApp with message ready`
      : "No phone set · opens WhatsApp so you can pick the contact";
    btnWa.hidden = !state.channels.includes("wa");

    // 2. Normal SMS link (sms: URI scheme)
    const smsTarget = phone ? `+${phone}` : "";
    const sep = isIOS ? "&" : "?";
    btnSms.href = `sms:${smsTarget}${sep}body=${encMsg}`;
    metaSms.textContent = phone
      ? `To ${formatPhoneDisplay(phone)} · opens your phone's SMS app`
      : "No phone set · opens your SMS app to pick a recipient";
    btnSms.hidden = !state.channels.includes("sms");

    // 3. Email link (mailto: + Gmail Web fallback)
    const email = state.email;
    btnEmail.href = `mailto:${encodeURIComponent(email)}?subject=${encSubj}&body=${encMsg}`;
    btnGmail.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encSubj}&body=${encMsg}`;
    metaEmail.textContent = email
      ? `To ${email} · opens your default mail app`
      : "No email set · opens your mail app so you can type their address";
    $("#email-group").hidden = !state.channels.includes("email");
    $("#subject-row").hidden = !state.channels.includes("email");
  }

  function renderSentStatus() {
    const sent = getSentMap();
    const items = [
      { key: "wa", btn: btnWa, badge: statusWa },
      { key: "sms", btn: btnSms, badge: statusSms },
      { key: "email", btn: btnEmail, badge: statusEmail },
    ];
    let totalEnabled = 0;
    let totalSent = 0;
    for (const item of items) {
      if (state.channels.includes(item.key)) totalEnabled++;
      const isDone = Boolean(sent[item.key]);
      if (isDone && state.channels.includes(item.key)) totalSent++;
      item.btn.classList.toggle("sent", isDone);
      item.badge.textContent = isDone ? "✓ Opened" : "Send →";
    }
    clearSentBtn.hidden = totalSent === 0;
    if (totalSent === 0) {
      channelProgress.textContent = "Tap each button to open the app with your message pre-filled:";
    } else if (totalSent < totalEnabled) {
      channelProgress.textContent = `✓ ${totalSent} of ${totalEnabled} channels opened — tap the remaining below:`;
    } else {
      channelProgress.textContent = `🎉 All ${totalEnabled} channels opened for ${state.name}!`;
    }
  }

  function renderPage() {
    const rel = getRelationInfo(state.relation);
    document.title = `Wish ${state.name} 🎂 One-Tap Birthday`;
    wishName.textContent = state.name;

    const ageBadge = state.age ? ` · Turning ${state.age}` : "";
    let dateBadge = "";
    if (state.day && state.month) {
      const dStr = new Date(2000, Number(state.month) - 1, Number(state.day)).toLocaleDateString(undefined, { day: "numeric", month: "short" });
      dateBadge = ` · ${dStr}`;
    }
    wishEyebrow.textContent = `${rel.emoji} ${rel.label}${ageBadge}${dateBadge}`;

    // Update top surprise button link so opening Surprise Site carries this person's details
    // and keeps creator tools (Personalise & Test Birthday) visible via edit=1
    const topSurprise = $("#open-surprise-top");
    if (topSurprise) {
      const now = new Date();
      const d = Number(state.day) || now.getDate();
      const m = Number(state.month) || (now.getMonth() + 1);
      const sp = new URLSearchParams({ to: state.name, for: state.relation, on: `${d}-${m}`, edit: "1" });
      if (state.age) sp.set("age", state.age);
      if (state.note) sp.set("m", state.note);
      topSurprise.href = `old-site/#${sp.toString()}`;
    }

    // Tone pills & surprise checkbox state
    document.querySelectorAll(".tone-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tone === state.tone);
    });
    const surpriseChk = $("#include-surprise-chk");
    if (surpriseChk) surpriseChk.checked = Boolean(state.includeSurprise);

    // Contact summary pills
    contactPills.replaceChildren();
    if (state.phone) {
      contactPills.append(el("span", "c-pill", `📞 ${formatPhoneDisplay(state.phone)}`));
    } else {
      contactPills.append(el("span", "c-pill muted", "📞 No phone in link"));
    }
    if (state.email) {
      contactPills.append(el("span", "c-pill", `✉️ ${state.email}`));
    } else {
      contactPills.append(el("span", "c-pill muted", "✉️ No email in link"));
    }

    // Calendar & Next Birthday countdown bar
    renderCalendarBar();

    // Quote display
    quoteTag.textContent = `💬 Quote for ${rel.label}`;
    quoteText.textContent = `"${state.quoteText}"`;
    quoteAuthor.textContent = state.quoteAuthor ? `— ${state.quoteAuthor}` : "";
    quoteAuthor.hidden = !state.quoteAuthor;

    // Message & subject inputs
    wishMessage.value = state.message;
    wishSubject.value = state.subject;

    updateChannelLinks();
    renderSentStatus();
  }

  /* ---------- Interactive Events ---------- */

  wishMessage.addEventListener("input", updateChannelLinks);
  wishSubject.addEventListener("input", updateChannelLinks);

  // Tone switcher pills
  document.querySelectorAll(".tone-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      buzz(10);
      state.tone = pill.dataset.tone || "heartfelt";
      document.querySelectorAll(".tone-pill").forEach((b) => b.classList.toggle("active", b === pill));
      state.message = buildFullMessage();
      wishMessage.value = state.message;
      updateChannelLinks();
    });
  });

  // Toggle attaching personalized Surprise Site link
  const includeSurpriseChk = $("#include-surprise-chk");
  if (includeSurpriseChk) {
    includeSurpriseChk.addEventListener("change", () => {
      buzz(10);
      state.includeSurprise = includeSurpriseChk.checked;
      state.message = buildFullMessage();
      wishMessage.value = state.message;
      updateChannelLinks();
    });
  }

  let selectedCardTheme = "cosmic";
  document.querySelectorAll(".theme-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      buzz(10);
      selectedCardTheme = pill.dataset.theme || "cosmic";
      document.querySelectorAll(".theme-pill").forEach((b) => b.classList.toggle("active", b === pill));
    });
  });

  const CARD_THEMES = {
    cosmic: {
      bgStops: ["#120926", "#1e1040", "#090414"],
      blob1: "rgba(255, 63, 142, 0.42)",
      blob2: "rgba(124, 58, 237, 0.42)",
      cardFill: "rgba(255, 255, 255, 0.07)",
      cardStroke: "rgba(255, 156, 203, 0.38)",
      eyebrow: "#ffb3d2",
      nameColor: "#ffffff",
      quoteFill: "rgba(255, 77, 141, 0.14)",
      quoteStroke: "rgba(255, 143, 196, 0.35)",
      quoteText: "#fff5f9",
      quoteAuthor: "#e2d4ff",
      bodyText: "#f7f2ff",
      footerText: "rgba(255, 255, 255, 0.72)",
    },
    gold: {
      bgStops: ["#1c1108", "#2d180a", "#0f0804"],
      blob1: "rgba(245, 158, 11, 0.40)",
      blob2: "rgba(225, 29, 72, 0.32)",
      cardFill: "rgba(255, 248, 235, 0.08)",
      cardStroke: "rgba(251, 191, 36, 0.55)",
      eyebrow: "#fde68a",
      nameColor: "#fef08a",
      quoteFill: "rgba(245, 158, 11, 0.16)",
      quoteStroke: "rgba(251, 191, 36, 0.45)",
      quoteText: "#fffbeb",
      quoteAuthor: "#fcd34d",
      bodyText: "#fef3c7",
      footerText: "rgba(253, 230, 138, 0.78)",
    },
    pastel: {
      bgStops: ["#fff0f6", "#fce7f3", "#ede9fe"],
      blob1: "rgba(244, 114, 182, 0.32)",
      blob2: "rgba(167, 139, 250, 0.32)",
      cardFill: "rgba(255, 255, 255, 0.85)",
      cardStroke: "rgba(236, 72, 153, 0.35)",
      eyebrow: "#be185d",
      nameColor: "#9d174d",
      quoteFill: "rgba(251, 207, 232, 0.55)",
      quoteStroke: "rgba(244, 114, 182, 0.45)",
      quoteText: "#831843",
      quoteAuthor: "#6d28d9",
      bodyText: "#3b0764",
      footerText: "rgba(131, 24, 67, 0.75)",
    },
  };

  // Generate & download a stylish Birthday Greeting Card PNG in the chosen theme
  function downloadGreetingCardPng(btn) {
    buzz(15);
    const theme = CARD_THEMES[selectedCardTheme] || CARD_THEMES.cosmic;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");

    // 1. Theme background gradient
    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, theme.bgStops[0]);
    bg.addColorStop(0.5, theme.bgStops[1]);
    bg.addColorStop(1, theme.bgStops[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Glowing aura blobs
    const g1 = ctx.createRadialGradient(250, 260, 20, 250, 260, 480);
    g1.addColorStop(0, theme.blob1);
    g1.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, 1080, 1350);

    const g2 = ctx.createRadialGradient(850, 1020, 20, 850, 1020, 520);
    g2.addColorStop(0, theme.blob2);
    g2.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, 1080, 1350);

    // 2. Frosted card container
    ctx.save();
    ctx.fillStyle = theme.cardFill;
    ctx.strokeStyle = theme.cardStroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(72, 110, 936, 1130, 40);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const rel = getRelationInfo(state.relation);
    const ageLabel = state.age ? ` · TURNING ${state.age}` : "";
    ctx.fillStyle = theme.eyebrow;
    ctx.font = "600 28px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${rel.emoji} HAPPY BIRTHDAY · ${rel.label.toUpperCase()}${ageLabel}`, 540, 195);

    // Big recipient name
    ctx.fillStyle = theme.nameColor;
    ctx.font = "700 86px Pacifico, cursive, sans-serif";
    ctx.fillText(state.name, 540, 305);

    // Quote box inside card
    ctx.save();
    ctx.fillStyle = theme.quoteFill;
    ctx.strokeStyle = theme.quoteStroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(128, 360, 824, 240, 26);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = theme.quoteText;
    ctx.font = "500 36px Caveat, cursive, sans-serif";
    const quoteStr = `"${state.quoteText}"`;
    const qWords = quoteStr.split(/\s+/);
    let qLine = "";
    let qY = 430;
    for (const w of qWords) {
      const test = qLine ? `${qLine} ${w}` : w;
      if (ctx.measureText(test).width > 740 && qLine) {
        ctx.fillText(qLine, 540, qY);
        qLine = w;
        qY += 46;
      } else {
        qLine = test;
      }
    }
    if (qLine) ctx.fillText(qLine, 540, qY);

    if (state.quoteAuthor) {
      ctx.fillStyle = theme.quoteAuthor;
      ctx.font = "600 24px Fredoka, sans-serif";
      ctx.fillText(`— ${state.quoteAuthor}`, 540, 565);
    }

    // Main message body
    ctx.fillStyle = theme.bodyText;
    ctx.font = "500 32px Fredoka, sans-serif";
    ctx.textAlign = "left";
    const rawLines = wishMessage.value
      .split("\n")
      .filter((l) => !l.startsWith("http") && !l.includes("tap to open:"));

    let mY = 675;
    const maxW = 810;
    for (const rawLine of rawLines) {
      if (!rawLine.trim()) {
        mY += 20;
        continue;
      }
      const words = rawLine.split(/\s+/);
      let line = "";
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, 136, mY);
          line = word;
          mY += 44;
        } else {
          line = test;
        }
      }
      if (line) {
        ctx.fillText(line, 136, mY);
        mY += 44;
      }
      if (mY > 1130) break;
    }

    // Footer badge
    ctx.fillStyle = theme.footerText;
    ctx.font = "600 24px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`✨ Sent with love by ${CONFIG.builtBy || "Amith"} ✨`, 540, 1295);

    const a = document.createElement("a");
    const slug = (state.name || "friend").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    a.download = `birthday-wish-${slug}-${selectedCardTheme}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();

    if (btn) {
      const prev = btn.textContent;
      btn.textContent = "✅ Card Saved!";
      setTimeout(() => (btn.textContent = prev), 1800);
    }
  }

  const downloadCardBtn = $("#download-card-btn");
  if (downloadCardBtn) {
    downloadCardBtn.addEventListener("click", (e) => downloadGreetingCardPng(e.currentTarget));
  }

  /* ---------- Saved Contacts & Upcoming Birthdays Roster ---------- */

  const CONTACTS_KEY = "bday-saved-contacts-v2";
  const DEFAULT_CONTACTS = [
    { name: "Rahul", relation: "bestie", day: "13", month: "10", age: "26", phone: "919876500000", email: "rahul@example.com", note: "Let's catch up over coffee soon!" },
    { name: "Mom", relation: "mom", day: "15", month: "8", age: "", phone: "919876511111", email: "mom@example.com", note: "Love you always!" },
  ];

  // Clean up any older saved contacts list that had "Priya" from the previous default
  try {
    localStorage.removeItem("bday-saved-contacts-v1");
  } catch {}

  function getSavedContacts() {
    try {
      const raw = localStorage.getItem(CONTACTS_KEY);
      if (!raw) {
        localStorage.setItem(CONTACTS_KEY, JSON.stringify(DEFAULT_CONTACTS));
        return [...DEFAULT_CONTACTS];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [...DEFAULT_CONTACTS];
    } catch {
      return [...DEFAULT_CONTACTS];
    }
  }

  function saveContactsList(list) {
    try {
      localStorage.setItem(CONTACTS_KEY, JSON.stringify(list));
    } catch {}
  }

  function daysUntilBirthday(day, month) {
    const d = Number(day);
    const m = Number(month);
    if (!d || !m) return 999;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let next = new Date(today.getFullYear(), m - 1, d);
    if (next < today) next = new Date(today.getFullYear() + 1, m - 1, d);
    return Math.round((next - today) / 86400000);
  }

  function nextBirthdayYearAndDate(day, month) {
    const now = new Date();
    const d = Number(day) || now.getDate();
    const m = Number(month) || (now.getMonth() + 1);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let year = today.getFullYear();
    if (new Date(year, m - 1, d) < today) year++;
    return { year, month: m, day: d };
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function renderCalendarBar() {
    const pill = $("#next-bday-pill");
    const gcalBtn = $("#gcal-add-btn");
    if (!pill || !gcalBtn) return;

    const d = Number(state.day);
    const m = Number(state.month);
    if (d && m) {
      const daysLeft = daysUntilBirthday(d, m);
      const dateStr = new Date(2000, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short" });
      if (daysLeft === 0) {
        pill.textContent = `🎉 Today is ${state.name}'s Birthday! (${dateStr})`;
      } else if (daysLeft === 1) {
        pill.textContent = `⏳ Tomorrow · ${dateStr}`;
      } else {
        pill.textContent = `⏳ Next birthday in ${daysLeft} days (${dateStr})`;
      }
    } else {
      pill.textContent = "⏳ Set birthday date in ✍️ Edit Person";
    }

    const nextInfo = nextBirthdayYearAndDate(d, m);
    const startYMD = `${nextInfo.year}${pad2(nextInfo.month)}${pad2(nextInfo.day)}`;
    const nextDayDate = new Date(nextInfo.year, nextInfo.month - 1, nextInfo.day + 1);
    const endYMD = `${nextDayDate.getFullYear()}${pad2(nextDayDate.getMonth() + 1)}${pad2(nextDayDate.getDate())}`;
    const title = `🎂 ${state.name}'s Birthday`;
    const details = `Send one-tap birthday wishes to ${state.name}: ${buildShareUrl()}`;
    gcalBtn.href = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${startYMD}/${endYMD}&details=${encodeURIComponent(details)}&recur=${encodeURIComponent("RRULE:FREQ=YEARLY")}`;
  }

  const icsDownloadBtn = $("#ics-download-btn");
  if (icsDownloadBtn) {
    icsDownloadBtn.addEventListener("click", () => {
      buzz(12);
      const nextInfo = nextBirthdayYearAndDate(state.day, state.month);
      const startYMD = `${nextInfo.year}${pad2(nextInfo.month)}${pad2(nextInfo.day)}`;
      const nextDayDate = new Date(nextInfo.year, nextInfo.month - 1, nextInfo.day + 1);
      const endYMD = `${nextDayDate.getFullYear()}${pad2(nextDayDate.getMonth() + 1)}${pad2(nextDayDate.getDate())}`;
      const slug = (state.name || "friend").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const icsLines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//One-Tap Birthday Wishes//EN",
        "BEGIN:VEVENT",
        `UID:bday-${slug}-${startYMD}@birthday-wishes`,
        `DTSTART;VALUE=DATE:${startYMD}`,
        `DTEND;VALUE=DATE:${endYMD}`,
        "RRULE:FREQ=YEARLY",
        `SUMMARY:🎂 ${state.name}'s Birthday`,
        `DESCRIPTION:Send birthday wishes to ${state.name}: ${buildShareUrl()}`,
        "BEGIN:VALARM",
        "TRIGGER:-PT9H",
        "ACTION:DISPLAY",
        `DESCRIPTION:🎂 Today is ${state.name}'s Birthday!`,
        "END:VALARM",
        "END:VEVENT",
        "END:VCALENDAR",
      ];
      const blob = new Blob([icsLines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${slug}-birthday-reminder.ics`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      icsDownloadBtn.textContent = "✅ .ICS Saved!";
      setTimeout(() => (icsDownloadBtn.textContent = "📲 Save .ICS Reminder"), 1800);
    });
  }

  function upsertCurrentContact() {
    const list = getSavedContacts();
    const cleanName = (state.name || "Bestie").trim();
    const entry = {
      name: cleanName,
      relation: state.relation || "friend",
      day: state.day || "",
      month: state.month || "",
      age: state.age || "",
      phone: state.phone || "",
      email: state.email || "",
      note: state.note || "",
    };
    const idx = list.findIndex((c) => c.name.toLowerCase() === cleanName.toLowerCase());
    if (idx >= 0) list[idx] = { ...list[idx], ...entry };
    else list.unshift(entry);
    saveContactsList(list);
    renderRoster();
  }

  function loadContactIntoState(c) {
    buzz(12);
    state.name = c.name || "Bestie";
    state.relation = c.relation || "friend";
    state.day = c.day || "";
    state.month = c.month || "";
    state.age = c.age || "";
    state.phone = cleanPhone(c.phone || "");
    state.email = c.email || "";
    state.note = c.note || "";
    const picked = pickQuoteForRelation(state.relation);
    state.quoteText = picked.text;
    state.quoteAuthor = picked.author;
    state.subject = buildDefaultSubject();
    state.message = buildFullMessage();
    saveLastActivePerson();
    history.replaceState(null, "", `#${new URL(buildShareUrl(state)).hash.slice(1)}`);
    renderPage();
    renderRoster();
    confetti.burst(innerWidth / 2, innerHeight * 0.25, 45);
  }

  const QUICK_SEND_RELATIONS = ["sister", "brother", "mom", "dad", "bestie", "friend", "girlfriend", "boyfriend"];

  function renderQuickSendRelations() {
    const container = $("#quick-send-rels");
    if (!container) return;
    container.replaceChildren(
      el("span", "quick-send-label", "Quick wish for:"),
      ...QUICK_SEND_RELATIONS.map((key) => {
        const info = getRelationInfo(key);
        const btn = el("button", `mini-btn quick-rel-pill${state.relation === key ? " active" : ""}`, `${info.emoji} ${info.label}`);
        btn.type = "button";
        btn.addEventListener("click", () => {
          buzz(10);
          if (isGenericName(state.name)) {
            state.name = info.label;
          }
          state.relation = key;
          const picked = pickQuoteForRelation(key);
          state.quoteText = picked.text;
          state.quoteAuthor = picked.author;
          state.subject = buildDefaultSubject();
          state.message = buildFullMessage();
          saveLastActivePerson();
          history.replaceState(null, "", `#${new URL(buildShareUrl(state)).hash.slice(1)}`);
          renderPage();
          renderQuickSendRelations();
        });
        return btn;
      })
    );
  }

  function renderRoster() {
    const container = $("#roster-chips");
    if (!container) return;
    const list = getSavedContacts().slice().sort((a, b) => daysUntilBirthday(a.day, a.month) - daysUntilBirthday(b.day, b.month));
    container.replaceChildren();

    for (const c of list) {
      const rel = getRelationInfo(c.relation);
      const isCurrent = c.name.toLowerCase() === (state.name || "").toLowerCase();
      const wrap = el("div", `roster-chip${isCurrent ? " active" : ""}`);

      const daysLeft = daysUntilBirthday(c.day, c.month);
      let badge = "";
      if (daysLeft === 0) badge = " · 🎂 Today!";
      else if (daysLeft === 1) badge = " · Tomorrow";
      else if (daysLeft <= 30) badge = ` · in ${daysLeft}d`;
      else if (c.day && c.month) {
        const dStr = new Date(2000, Number(c.month) - 1, Number(c.day)).toLocaleDateString(undefined, { day: "numeric", month: "short" });
        badge = ` · ${dStr}`;
      }

      const selectBtn = el("button", "roster-select", `${rel.emoji} ${c.name}${badge}`);
      selectBtn.type = "button";
      selectBtn.addEventListener("click", () => loadContactIntoState(c));

      const delBtn = el("button", "roster-del", "✕");
      delBtn.type = "button";
      delBtn.title = `Remove ${c.name}`;
      delBtn.setAttribute("aria-label", `Remove ${c.name}`);
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const updated = getSavedContacts().filter((item) => item.name.toLowerCase() !== c.name.toLowerCase());
        saveContactsList(updated);
        renderRoster();
      });

      wrap.append(selectBtn, delBtn);
      container.append(wrap);
    }
  }

  const saveContactBtn = $("#save-contact-btn");
  if (saveContactBtn) {
    saveContactBtn.addEventListener("click", () => {
      buzz(12);
      upsertCurrentContact();
      saveContactBtn.textContent = "✅ Saved!";
      setTimeout(() => (saveContactBtn.textContent = "⭐ Save Contact"), 1600);
    });
  }

  // CSV Importer (matches sheet-template.csv format: Name,Relation,Day,Month,Year,Phone,Email,Channels,Note)
  const csvInput = $("#csv-import-input");
  if (csvInput) {
    csvInput.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) return;
      const list = getSavedContacts();
      const curYear = new Date().getFullYear();
      for (let i = 1; i < lines.length; i++) {
        // Basic CSV split respecting quoted fields
        const cols = lines[i].match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g)?.map((s) => s.replace(/^"|"$/g, "").trim()) || lines[i].split(",");
        const name = (cols[0] || "").trim();
        if (!name) continue;
        const relation = (cols[1] || "friend").trim().toLowerCase();
        const day = (cols[2] || "").replace(/\D/g, "");
        const month = (cols[3] || "").replace(/\D/g, "");
        const birthYear = Number((cols[4] || "").replace(/\D/g, ""));
        const age = birthYear && birthYear > 1900 && birthYear < curYear ? String(curYear - birthYear) : "";
        const phone = cleanPhone(cols[5] || "");
        const email = (cols[6] || "").trim();
        const note = (cols[8] || "").trim();
        const entry = { name, relation, day, month, age, phone, email, note };
        const idx = list.findIndex((c) => c.name.toLowerCase() === name.toLowerCase());
        if (idx >= 0) list[idx] = { ...list[idx], ...entry };
        else list.push(entry);
      }
      saveContactsList(list);
      renderRoster();
    });
  }

  $("#shuffle-quote-btn").addEventListener("click", () => {
    buzz(12);
    const next = pickQuoteForRelation(state.relation, state.quoteText);
    state.quoteText = next.text;
    state.quoteAuthor = next.author;
    quoteText.textContent = `"${state.quoteText}"`;
    quoteAuthor.textContent = state.quoteAuthor ? `— ${state.quoteAuthor}` : "";
    quoteAuthor.hidden = !state.quoteAuthor;
    state.message = buildFullMessage();
    wishMessage.value = state.message;
    updateChannelLinks();
  });

  $("#short-sms-btn").addEventListener("click", () => {
    buzz(10);
    wishMessage.value = buildConciseSmsMessage();
    updateChannelLinks();
  });

  $("#reset-msg-btn").addEventListener("click", () => {
    buzz(10);
    wishMessage.value = buildFullMessage();
    wishSubject.value = buildDefaultSubject();
    updateChannelLinks();
  });

  function onChannelTap(channelKey, event) {
    buzz([18, 40, 25]);
    const rect = event.currentTarget.getBoundingClientRect();
    confetti.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 65);
    markChannelSent(channelKey);
  }

  btnWa.addEventListener("click", (e) => onChannelTap("wa", e));
  btnSms.addEventListener("click", (e) => onChannelTap("sms", e));
  btnEmail.addEventListener("click", (e) => onChannelTap("email", e));
  btnGmail.addEventListener("click", (e) => onChannelTap("email", e));

  clearSentBtn.addEventListener("click", clearSentStatus);

  $("#copy-msg-btn").addEventListener("click", async (event) => {
    const btn = event.currentTarget;
    buzz(12);
    try {
      await navigator.clipboard.writeText(wishMessage.value);
    } catch {
      wishMessage.select();
      document.execCommand("copy");
      wishMessage.blur();
    }
    btn.textContent = "✅ Message Copied";
    setTimeout(() => (btn.textContent = "📋 Copy Message"), 1600);
  });

  $("#share-msg-btn").addEventListener("click", () => {
    buzz(12);
    if (navigator.share) {
      navigator.share({ title: wishSubject.value, text: wishMessage.value }).catch(() => {});
    } else {
      $("#copy-msg-btn").click();
    }
  });

  /* ---------- Quick Compose / Edit Person Sheet ---------- */

  const composeSheet = $("#compose-sheet");
  const compName = $("#comp-name");
  const compPhone = $("#comp-phone");
  const compAge = $("#comp-age");
  const compDay = $("#comp-day");
  const compMonth = $("#comp-month");
  const compEmail = $("#comp-email");
  const compNote = $("#comp-note");
  const compLink = $("#comp-link");
  const compRelations = $("#comp-relations");

  // Populate relation chips
  for (const [key, info] of Object.entries(CONFIG.relations || {})) {
    const label = el("label", "chip");
    const radio = el("input");
    radio.type = "radio";
    radio.name = "comp-rel";
    radio.value = key;
    label.append(radio, el("span", "", `${info.emoji} ${info.label}`));
    compRelations.append(label);
  }

  function updateComposePreviewLink() {
    const relRadio = composeSheet.querySelector('input[name="comp-rel"]:checked');
    const relKey = relRadio ? relRadio.value : "sister";
    const relLabel = getRelationInfo(relKey).label;
    const pickedQuote = pickQuoteForRelation(relKey);
    const draft = {
      name: compName.value.trim() || relLabel,
      relation: relKey,
      age: compAge.value.replace(/\D/g, ""),
      day: compDay ? compDay.value.replace(/\D/g, "") : "",
      month: compMonth ? compMonth.value : "",
      phone: cleanPhone(compPhone.value),
      email: compEmail.value.trim(),
      note: compNote.value.trim(),
      tone: state.tone,
      includeSurprise: state.includeSurprise,
      quoteText: pickedQuote.text,
      quoteAuthor: pickedQuote.author,
      subject: "",
      message: "",
    };
    compLink.value = buildShareUrl(draft);
  }

  function openCompose() {
    compName.value = isGenericName(state.name) ? "" : state.name;
    const relKey = CONFIG.relations[state.relation] ? state.relation : "friend";
    const radio = composeSheet.querySelector(`input[name="comp-rel"][value="${relKey}"]`);
    if (radio) radio.checked = true;
    compPhone.value = state.phone;
    compAge.value = state.age;
    if (compDay) compDay.value = state.day;
    if (compMonth) compMonth.value = state.month;
    compEmail.value = state.email;
    compNote.value = state.note;
    updateComposePreviewLink();
    composeSheet.hidden = false;
    document.body.classList.add("locked");
  }

  function closeCompose() {
    composeSheet.hidden = true;
    document.body.classList.remove("locked");
  }

  $("#compose-btn").addEventListener("click", openCompose);
  $("#compose-close").addEventListener("click", closeCompose);
  composeSheet.addEventListener("click", (event) => {
    if (event.target === composeSheet) closeCompose();
  });
  $("#compose-form").addEventListener("input", updateComposePreviewLink);

  $("#comp-copy-link").addEventListener("click", async (event) => {
    const btn = event.currentTarget;
    updateComposePreviewLink();
    try {
      await navigator.clipboard.writeText(compLink.value);
    } catch {
      compLink.select();
      document.execCommand("copy");
      compLink.blur();
    }
    btn.textContent = "✅ Link Copied";
    setTimeout(() => (btn.textContent = "📋 Copy Link"), 1600);
  });

  $("#compose-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const relRadio = composeSheet.querySelector('input[name="comp-rel"]:checked');
    const relKey = relRadio ? relRadio.value : "sister";
    const relLabel = getRelationInfo(relKey).label;
    state.relation = relKey;
    state.name = compName.value.trim() || relLabel;
    state.age = compAge.value.replace(/\D/g, "");
    state.day = compDay ? compDay.value.replace(/\D/g, "") : "";
    state.month = compMonth ? compMonth.value : "";
    state.phone = cleanPhone(compPhone.value);
    state.email = compEmail.value.trim();
    state.note = compNote.value.trim();
    const picked = pickQuoteForRelation(state.relation);
    state.quoteText = picked.text;
    state.quoteAuthor = picked.author;
    state.subject = buildDefaultSubject();
    state.message = buildFullMessage();

    upsertCurrentContact();
    saveLastActivePerson();
    history.replaceState(null, "", `#${new URL( buildShareUrl(state) ).hash.slice(1)}`);
    renderPage();
    renderQuickSendRelations();
    closeCompose();
    confetti.burst(innerWidth / 2, innerHeight * 0.28, 60);
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !composeSheet.hidden) closeCompose();
  });

  window.addEventListener("hashchange", () => {
    loadFromHash();
    renderPage();
    renderRoster();
    renderQuickSendRelations();
  });

  /* ---------- Start ---------- */

  $("#built-by").textContent = CONFIG.builtBy || "Amith";
  loadFromHash();
  renderPage();
  renderRoster();
  renderQuickSendRelations();
})();
