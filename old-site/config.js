// The starting details for the site. The name, who it is for and the birthday can
// also be changed on the page itself with the Personalise button, which makes a
// link for that person; everything else is set here.
const CONFIG = {
  // Who the wishes are for
  name: "Sister",

  // What they are to you. It picks the wording under the title and in the letter.
  // One of: bestie, friend, girlfriend, boyfriend, wife, husband, sister, brother,
  // mom, dad. Anything else (e.g. "cousin") also works and gets a general wording.
  relation: "sister",

  // Their birthday. The countdown runs to midnight on this date (in the viewer's
  // local time), and the celebration then stays open for a week, for late openers.
  birthday: { month: 10, day: 13 },

  // Shown in the "Built by" badge at the bottom of every page
  builtBy: "Amith",

  // The site's full address once it is online, e.g. "https://my-surprise.vercel.app".
  // WhatsApp needs it to show the preview picture when the link is shared.
  // After changing this or builtBy, run:  python make_preview.py
  siteUrl: "https://amith-birthday-surprise.vercel.app/old-site",

  // The line under the title. Leave empty to use the one that suits who it is for.
  subtitle: "",

  // The little cards after "Let's Celebrate". {name} is replaced with their name.
  // Give a card a `no` label to add a second button (it runs away when they go for it).
  questions: [
    { emoji: "🥳", text: "It's Your Special Day Yeyey!", yes: "Next" },
    { emoji: "🎁", text: "Do you wanna see what I made??", yes: "Yes! 👆", no: "No" },
    { emoji: "👀", text: "Have a look at it, {name}!", yes: "Let's Go! 🚀" },
  ],

  // Last button on the decorating page
  messageButton: "💌 I Have a Message for You",

  // The letter inside the card. Leave empty to use the letter that suits who it is
  // for. You can also write a different one for each person in Personalise.
  // To set your own default here, one string per paragraph:
  //   message: ["Happy Birthday! 🎂", "You are the best...", "See you soon!"],
  message: [],
  signature: "With love, Amith",

  // Where photos and songs added in Personalise are kept, so the birthday person gets them.
  // Both come from your free Cloudinary account: cloudName is shown on its dashboard,
  // and uploadPreset is the name of an "unsigned" upload preset (Settings > Upload).
  // While either is empty, photos are kept on the computer running the site
  // (serve.py) instead, which only works for links opened on the same Wi-Fi.
  photoStorage: { cloudName: "hjaq3cuo", uploadPreset: "birthday" },

  // Photos shown when a link has none of its own. Put the files in the photos folder
  // and list them:   { src: "photos/1.jpg", caption: "Our first trip" },
  // Leave empty to show placeholder frames.
  photos: [],

  // The song for "Play Music" when a surprise has no song of its own (each one can
  // get its own in Personalise). Save an mp3 as music/song.mp3 to use it; until that
  // file exists, or if this is left empty, the built-in birthday tune plays.
  music: "../music/song.mp3",

  // "Send a reply" button at the end. It opens WhatsApp with this message ready to send.
  // whatsapp: your number with country code, digits only (e.g. "919876543210"), so it
  // opens straight in your chat. Left empty, they choose the chat themselves.
  reply: {
    whatsapp: "",
    message: "Thank you so much, Amith! 🥹💖 I loved my birthday surprise!",
  },

  // Your own buttons in the top corner: "Test Birthday" (a 10-second countdown to
  // preview everything) and "Personalise". Links made with Personalise never show
  // them; set this to false to hide them on the plain address too.
  testButton: true,
};
