/**
 * Message.gs
 * Quote selection, relation wording, phone/email normalisation,
 * optional Gemini free-tier generation, and Send-page link builder.
 */

const RELATION_TEMPLATES = {
  bestie: {
    label: "Bestie",
    emoji: "👯",
    line: "Life is so much more fun with you in it. Thank you for every laugh, every late-night talk, and for always having my back! 💗",
  },
  friend: {
    label: "Friend",
    emoji: "🤝",
    line: "So lucky to call you my friend. Wishing you a year full of laughter, good health, and everything you've been hoping for! ✨",
  },
  sister: {
    label: "Sister",
    emoji: "👭",
    line: "Growing up with you is my favourite story. Thank you for always being in my corner, no matter what! 💖",
  },
  brother: {
    label: "Brother",
    emoji: "🤜",
    line: "My partner in crime since day one. So proud to call you my brother—here's to your best year yet! 💙",
  },
  mom: {
    label: "Mom",
    emoji: "🌷",
    line: "Everything good in me started with you. Thank you for your endless love, warmth, and strength every single day! 💗",
  },
  dad: {
    label: "Dad",
    emoji: "🦸",
    line: "My first hero and still my favourite. Thank you for always guiding me and believing in me! 💙",
  },
  girlfriend: {
    label: "Girlfriend",
    emoji: "💖",
    line: "Every day with you feels brighter. Thank you for your smile, your warmth, and for making life so special! 💗",
  },
  boyfriend: {
    label: "Boyfriend",
    emoji: "💙",
    line: "Every day with you feels brighter. Thank you for making me laugh and for making life so special! 💙",
  },
  wife: {
    label: "Wife",
    emoji: "💍",
    line: "Life with you is my favourite adventure. Thank you for your love, your patience, and your beautiful smile! 💗",
  },
  husband: {
    label: "Husband",
    emoji: "💍",
    line: "Life with you is my favourite adventure. Thank you for your love, your strength, and for always being by my side! 💙",
  },
  family: {
    label: "Family",
    emoji: "🏡",
    line: "So grateful to have you in the family. Wishing you happiness, good health, and wonderful memories ahead! 💛",
  },
  colleague: {
    label: "Colleague",
    emoji: "🌟",
    line: "Wishing you a wonderful birthday and a fantastic year of success and happiness ahead! 🎉",
  },
};

/**
 * Default quotes seeded into the "Quotes" tab when setupSheet() is run.
 */
const DEFAULT_QUOTES = [
  ["q1", "Count your life by smiles, not tears. Count your age by friends, not years.", "John Lennon", "all,friend,bestie"],
  ["q2", "Today you are you! That is truer than true! There is no one alive who is you-er than you!", "Dr. Seuss", "all,bestie,sister,brother"],
  ["q3", "The more you praise and celebrate your life, the more there is in life to celebrate.", "Oprah Winfrey", "all,friend,colleague"],
  ["q4", "A true friend remembers your birthday, not your age.", "Unknown", "bestie,friend"],
  ["q5", "Side by side or miles apart, close friends are always close to the heart.", "Unknown", "bestie,friend,sister,brother"],
  ["q6", "A friend is someone who knows all about you and still loves you.", "Elbert Hubbard", "bestie,friend"],
  ["q7", "A sister is both your mirror—and your opposite.", "Elizabeth Fishel", "sister"],
  ["q8", "Because I have a sister, I will always have a friend.", "Unknown", "sister"],
  ["q9", "Sisters function as safety nets in a chaotic world simply by being there for each other.", "Carol Saline", "sister"],
  ["q10", "There is no buddy like a brother.", "Unknown", "brother"],
  ["q11", "Brothers aren't simply close; brothers are knit together.", "Robert Rivers", "brother"],
  ["q12", "A brother shares childhood memories and grown-up dreams.", "Unknown", "brother"],
  ["q13", "A mother's love is the fuel that enables a normal human being to do the impossible.", "Marion C. Garretty", "mom"],
  ["q14", "To the world you are a mother, but to our family you are the world.", "Unknown", "mom"],
  ["q15", "Life began with waking up and loving my mother's face.", "George Eliot", "mom"],
  ["q16", "A father is someone you look up to no matter how tall you grow.", "Unknown", "dad"],
  ["q17", "One father is more than a hundred schoolmasters.", "George Herbert", "dad"],
  ["q18", "The power of a dad in a child's life is unmatched.", "Justin Ricklefs", "dad"],
  ["q19", "In all the world, there is no heart for me like yours.", "Maya Angelou", "girlfriend,boyfriend,wife,husband"],
  ["q20", "Grow old along with me! The best is yet to be.", "Robert Browning", "wife,husband,girlfriend,boyfriend"],
  ["q21", "You are my today and all of my tomorrows.", "Leo Christopher", "wife,husband,girlfriend,boyfriend"],
  ["q22", "With mirth and laughter let old wrinkles come.", "William Shakespeare", "all,friend,family"],
  ["q23", "Every year on your birthday, you get a chance to start new.", "Sammy Hagar", "all,colleague,friend"],
  ["q24", "May you live all the days of your life.", "Jonathan Swift", "all"],
  ["q25", "Turn your face to the sun and the shadows fall behind you.", "Maori Proverb", "all,friend,family"],
  ["q26", "The great thing about getting older is that you don't lose all the other ages you've been.", "Madeleine L'Engle", "all,family"],
  ["q27", "We turn not older with years, but newer every day.", "Emily Dickinson", "all,family,friend"],
  ["q28", "Let us celebrate the occasion with wine and sweet words.", "Plautus", "all,friend,bestie"],
  ["q29", "Happiness is the spiritual experience of living every minute with love, grace, and gratitude.", "Denis Waitley", "all,family,colleague"],
  ["q30", "Whatever with the past has gone, the best is always yet to come.", "Lucy Larcom", "all,friend,colleague"],
];

/**
 * Normalises a phone number to international digits (e.g. "919876543210").
 */
function normalisePhone(raw, defaultCountryCode) {
  const code = defaultCountryCode || "91";
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return code + digits;
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return code + digits.slice(1);
  }
  return digits;
}

/**
 * Returns ordinal string for an integer age, e.g. 25 -> "25th".
 */
function toOrdinal(n) {
  const num = Number(n);
  if (!Number.isInteger(num) || num <= 0) return "";
  const mod100 = num % 100;
  if (mod100 >= 11 && mod100 <= 13) return num + "th";
  switch (num % 10) {
    case 1: return num + "st";
    case 2: return num + "nd";
    case 3: return num + "rd";
    default: return num + "th";
  }
}

/**
 * Returns relation metadata for any relation string.
 */
function getRelationMeta(relationRaw) {
  const key = String(relationRaw || "friend").trim().toLowerCase();
  if (RELATION_TEMPLATES[key]) {
    return Object.assign({ key: key }, RELATION_TEMPLATES[key]);
  }
  return {
    key: key || "friend",
    label: key ? key.charAt(0).toUpperCase() + key.slice(1) : "Friend",
    emoji: "🎂",
    line: "Wishing you a year full of laughter, good health, and wonderful memories ahead! ✨",
  };
}

/**
 * Picks a quote for a contact that they haven't received yet.
 * Returns { id, text, author, resetUsed }.
 */
function selectQuoteForContact(quotesList, relationKey, usedQuoteIds) {
  const rel = String(relationKey || "friend").trim().toLowerCase();
  const matching = quotesList.filter(function (q) {
    return q.tags.indexOf(rel) !== -1 || q.tags.indexOf("all") !== -1;
  });
  const pool = matching.length > 0 ? matching : quotesList;

  const unused = pool.filter(function (q) {
    return usedQuoteIds.indexOf(q.id) === -1;
  });

  const ResetOccurred = unused.length === 0;
  const candidates = ResetOccurred ? pool : unused;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)] || {
    id: "q1",
    text: "Count your life by smiles, not tears. Count your age by friends, not years.",
    author: "John Lennon",
  };

  return {
    id: chosen.id,
    text: chosen.text,
    author: chosen.author,
    resetUsed: ResetOccurred,
  };
}

/**
 * Optional: Generates a custom quote & wish via Gemini Flash free tier if GEMINI_API_KEY is configured.
 * Automatically returns null on any error so the caller falls back to the built-in Quotes tab.
 */
function tryGenerateWithGemini(contact, age, apiKey) {
  if (!apiKey) return null;
  try {
    const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(apiKey);
    const prompt = [
      "Write a warm, genuine birthday quote and short personal wish.",
      "Recipient Name: " + contact.name,
      "Relation to sender (" + SETTINGS.SENDER_NAME + "): " + contact.relation,
      age ? "Turning age: " + age : "",
      contact.note ? "Personal context to include naturally: " + contact.note : "",
      "Return ONLY valid JSON with keys: {\"quoteText\": \"...\", \"quoteAuthor\": \"...\", \"closingLine\": \"...\"}",
    ].filter(Boolean).join("\n");

    const response = UrlFetchApp.fetch(url, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.8 },
      }),
      muteHttpExceptions: true,
    });

    if (response.getResponseCode() !== 200) return null;
    const data = JSON.parse(response.getContentText());
    const rawText = data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts &&
      data.candidates[0].content.parts[0].text;
    if (!rawText) return null;
    const parsed = JSON.parse(rawText);
    if (parsed.quoteText && parsed.closingLine) return parsed;
  } catch (err) {
    // Fall back silently to the curated Quotes sheet
  }
  return null;
}

/**
 * Builds the complete birthday wish package (subject, message, quote, and links) for a contact.
 */
function buildBirthdayPackage(contact, quotesList, currentYear) {
  const rel = getRelationMeta(contact.relation);
  const age = contact.birthYear && currentYear > contact.birthYear
    ? currentYear - contact.birthYear
    : null;
  const ageWord = age ? " " + toOrdinal(age) : "";

  // Pick quote (or optional Gemini override)
  const pickedQuote = selectQuoteForContact(quotesList, rel.key, contact.usedQuotes);
  const aiResult = tryGenerateWithGemini(contact, age, SETTINGS.GEMINI_API_KEY);

  const quoteText = (aiResult && aiResult.quoteText) || pickedQuote.text;
  const quoteAuthor = (aiResult && aiResult.quoteAuthor) || pickedQuote.author;
  const closingLine = (aiResult && aiResult.closingLine)
    ? aiResult.closingLine
    : (contact.note ? rel.line + "\n\n" + contact.note : rel.line);

  const greeting = "🎂 Happy" + ageWord + " Birthday, " + contact.name + "! 🎉";
  const quoteFormatted = quoteAuthor
    ? "\"" + quoteText + "\"\n— " + quoteAuthor
    : "\"" + quoteText + "\"";
  const signature = SETTINGS.SIGNATURE || ("– " + SETTINGS.SENDER_NAME);

  const message = [greeting, quoteFormatted, closingLine + "\n" + signature].join("\n\n");
  const subject = "Happy" + ageWord + " Birthday, " + contact.name + "! 🎂";

  // Build hash parameters for the Vercel One-Tap Send Page
  const hashPairs = [
    ["n", contact.name],
    ["r", rel.key],
    ["p", contact.phone],
    ["e", contact.email],
    ["c", contact.channels.join(",")],
    ["q", quoteText],
    ["qa", quoteAuthor],
    ["s", subject],
    ["m", message],
  ];
  if (age) hashPairs.push(["a", String(age)]);
  if (contact.note) hashPairs.push(["note", contact.note]);

  const hashString = hashPairs
    .filter(function (pair) { return pair[1] !== undefined && pair[1] !== ""; })
    .map(function (pair) {
      return encodeURIComponent(pair[0]) + "=" + encodeURIComponent(String(pair[1]));
    })
    .join("&");

  const baseUrl = String(SETTINGS.SITE_URL || "https://amith-birthday-surprise.vercel.app").replace(/\/+$/, "");
  const sendPageUrl = baseUrl + "/#" + hashString;

  // Direct fallback links for inside the email
  const waDirectUrl = contact.phone
    ? "https://wa.me/" + contact.phone + "?text=" + encodeURIComponent(message)
    : "https://wa.me/?text=" + encodeURIComponent(message);
  const mailtoDirectUrl = "mailto:" + encodeURIComponent(contact.email || "") +
    "?subject=" + encodeURIComponent(subject) +
    "&body=" + encodeURIComponent(message);

  return {
    name: contact.name,
    relationLabel: rel.label,
    relationEmoji: rel.emoji,
    age: age,
    phone: contact.phone,
    email: contact.email,
    channels: contact.channels,
    quoteId: pickedQuote.id,
    resetUsedQuotes: pickedQuote.resetUsed,
    quoteText: quoteText,
    quoteAuthor: quoteAuthor,
    subject: subject,
    message: message,
    sendPageUrl: sendPageUrl,
    waDirectUrl: waDirectUrl,
    mailtoDirectUrl: mailtoDirectUrl,
  };
}
