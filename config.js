// Settings for the One-Tap Birthday Wish sender (and defaults for the site).
const CONFIG = {
  // Your name, shown in the "Built by" badge and used to sign messages
  builtBy: "Ragii",

  // Default signature at the end of every birthday message
  signature: "– Amith",

  // Live address of the site on Vercel (used by make_preview.py and share links)
  siteUrl: "https://amith-birthday-surprise.vercel.app",

  // Default country calling code added when a 10-digit phone number is entered
  defaultCountryCode: "91",

  // Default channels enabled for a birthday wish: "wa" (WhatsApp), "sms", "email"
  defaultChannels: ["wa", "sms", "email"],

  // Relation labels, emojis, and personal closing lines
  relations: {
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
  },

  // Curated birthday quotes grouped by relation tags ("all" matches everyone)
  quotes: [
    { id: "q1", text: "Count your life by smiles, not tears. Count your age by friends, not years.", author: "John Lennon", tags: ["all", "friend", "bestie"] },
    { id: "q2", text: "Today you are you! That is truer than true! There is no one alive who is you-er than you!", author: "Dr. Seuss", tags: ["all", "bestie", "sister", "brother"] },
    { id: "q3", text: "The more you praise and celebrate your life, the more there is in life to celebrate.", author: "Oprah Winfrey", tags: ["all", "friend", "colleague"] },
    { id: "q4", text: "A true friend remembers your birthday, not your age.", author: "Unknown", tags: ["bestie", "friend"] },
    { id: "q5", text: "Side by side or miles apart, close friends are always close to the heart.", author: "Unknown", tags: ["bestie", "friend", "sister", "brother"] },
    { id: "q6", text: "A sister is both your mirror—and your opposite.", author: "Elizabeth Fishel", tags: ["sister"] },
    { id: "q7", text: "Because I have a sister, I will always have a friend.", author: "Unknown", tags: ["sister"] },
    { id: "q8", text: "There is no buddy like a brother.", author: "Unknown", tags: ["brother"] },
    { id: "q9", text: "Brothers aren't simply close; brothers are knit together.", author: "Robert Rivers", tags: ["brother"] },
    { id: "q10", text: "A mother's love is the fuel that enables a normal human being to do the impossible.", author: "Marion C. Garretty", tags: ["mom"] },
    { id: "q11", text: "To the world you are a mother, but to our family you are the world.", author: "Unknown", tags: ["mom"] },
    { id: "q12", text: "A father is someone you look up to no matter how tall you grow.", author: "Unknown", tags: ["dad"] },
    { id: "q13", text: "One father is more than a hundred schoolmasters.", author: "George Herbert", tags: ["dad"] },
    { id: "q14", text: "In all the world, there is no heart for me like yours.", author: "Maya Angelou", tags: ["girlfriend", "boyfriend", "wife", "husband"] },
    { id: "q15", text: "Grow old along with me! The best is yet to be.", author: "Robert Browning", tags: ["wife", "husband", "girlfriend", "boyfriend"] },
    { id: "q16", text: "With mirth and laughter let old wrinkles come.", author: "William Shakespeare", tags: ["all", "friend", "family"] },
    { id: "q17", text: "Every year on your birthday, you get a chance to start new.", author: "Sammy Hagar", tags: ["all", "colleague", "friend"] },
    { id: "q18", text: "May you live all the days of your life.", author: "Jonathan Swift", tags: ["all"] },
    { id: "q19", text: "Youth has no age.", author: "Pablo Picasso", tags: ["all", "family"] },
    { id: "q20", text: "Turn your face to the sun and the shadows fall behind you.", author: "Maori Proverb", tags: ["all", "friend", "family"] },
  ],
};
