(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  // Sets CSS custom properties, e.g. setVars(node, { x: "10%" }) sets --x
  const setVars = (node, vars) => {
    for (const [key, value] of Object.entries(vars)) node.style.setProperty(`--${key}`, value);
    return node;
  };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NEWLINE = String.fromCharCode(10);
  // A short buzz on phones that support it (Android); does nothing elsewhere.
  // Browsers only allow it once the page has been tapped, so skip it before then.
  const buzz = (pattern) => {
    if (navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(pattern);
  };

  /* ---------- Who it is for ---------- */

  // The wording for each kind of person the surprise can be for: `line` goes under
  // the title, and `letter` is the heart of the letter inside the card.
  const RELATIONS = {
    bestie: {
      label: "Bestie",
      emoji: "👯",
      line: "Life is so much more fun with you in it 💗",
      letter: [
        "From silly inside jokes to late-night talks, you have been there for all of it. I don't know what I did to deserve a best friend like you.",
        "Thank you for every laugh, every memory, and for always having my back. Here's to many more adventures together.",
      ],
    },
    friend: {
      label: "Friend",
      emoji: "🤝",
      line: "So lucky to call you my friend 💗",
      letter: [
        "Today is all about you: your smile, your kindness, and all the little things that make you so special.",
        "Thank you for every laugh and every memory. I hope this year brings you everything you've been wishing for, and a little more.",
      ],
    },
    girlfriend: {
      label: "Girlfriend",
      emoji: "💖",
      line: "You mean more to me than words can ever explain 💗",
      letter: [
        "Every day with you feels a little brighter. Your smile is my favourite thing in the whole world.",
        "Thank you for loving me the way you do. I can't wait to make a thousand more memories with you.",
      ],
    },
    boyfriend: {
      label: "Boyfriend",
      emoji: "💙",
      line: "You mean more to me than words can ever explain 💙",
      letter: [
        "Every day with you feels a little brighter. You make me laugh like no one else can.",
        "Thank you for loving me the way you do. I can't wait to make a thousand more memories with you.",
      ],
    },
    wife: {
      label: "Wife",
      emoji: "💍",
      line: "Still falling for you, every single day 💗",
      letter: [
        "Life with you is my favourite adventure. You make our home, and my heart, so full.",
        "Thank you for your love, your patience and your beautiful smile. Here's to every birthday still to come, side by side.",
      ],
    },
    husband: {
      label: "Husband",
      emoji: "💍",
      line: "Still falling for you, every single day 💙",
      letter: [
        "Life with you is my favourite adventure. You make every ordinary day feel special.",
        "Thank you for your love, your strength and for always being by my side. Here's to every birthday still to come, together.",
      ],
    },
    sister: {
      label: "Sister",
      emoji: "👭",
      line: "Growing up with you is my favourite story 💗",
      letter: [
        "From childhood fights to secrets only we know, you have been my partner in everything. I wouldn't trade you for anyone.",
        "Thank you for always being there, no matter what. I'm so proud to call you my sister.",
      ],
    },
    brother: {
      label: "Brother",
      emoji: "🤜",
      line: "My partner in crime since day one 💙",
      letter: [
        "From childhood fights to memories only we share, you have been by my side through it all. I wouldn't trade you for anyone.",
        "Thank you for always looking out for me. I'm so proud to call you my brother.",
      ],
    },
    mom: {
      label: "Mom",
      emoji: "🌷",
      line: "Everything good in me started with you 💗",
      letter: [
        "You have given me more love than I could ever count. Everything I am, I owe to you.",
        "Thank you for every sacrifice, every hug and every prayer. I hope today makes you feel as special as you make me feel every day.",
      ],
    },
    dad: {
      label: "Dad",
      emoji: "🦸",
      line: "My first hero, and still my favourite 💙",
      letter: [
        "You have been my guide and my strength for as long as I can remember. Everything I am, I owe to you.",
        "Thank you for every lesson, every sacrifice and for always believing in me. I hope today is as wonderful as you are.",
      ],
    },
  };

  const validDate = (day, month) =>
    Number.isInteger(day) && Number.isInteger(month) && month >= 1 && month <= 12 && day >= 1 && day <= new Date(2000, month, 0).getDate();

  // Who the surprise is for. Defaults to today's date so wishes made today open right away.
  const todayDate = new Date();
  const person = {
    name: CONFIG.name,
    relation: CONFIG.relation,
    day: todayDate.getDate(),
    month: todayDate.getMonth() + 1,
    openNow: true,
    age: "",
    gift: "",
    // Photos added in Personalise, as { id, caption }; id is the photo's name on Cloudinary
    photos: [],
    // The sender's own letter, one paragraph per line; empty means the suggested one
    message: "",
    signature: CONFIG.signature,
    // This surprise's own song: its name in storage, or while it is only on this
    // device, a local address that plays it here
    song: "",
    songSrc: "",
    // Optional personal voice greeting recorded in Personalise
    voice: "",
    voiceSrc: "",
  };
  const MAX_PHOTOS = 8;

  function isTodayBirthday(day, month) {
    const now = new Date();
    return Number(day) === now.getDate() && Number(month) === now.getMonth() + 1;
  }

  // A link made with Personalise carries the details after the #, for example
  // #to=Bestie&for=bestie&on=13-10 and then p=... for each photo and c=... for its
  // caption. Whoever opens one is the birthday person.
  const sharedDetails = new URLSearchParams(location.hash.slice(1));
  const rawTo = (sharedDetails.get("to") || "").trim();
  if (rawTo.toLowerCase() === "priya") {
    history.replaceState(null, "", location.pathname);
    sharedDetails.delete("to");
  }
  const hasHashDetails = sharedDetails.has("to");
  const isLocalHost =
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1" ||
    location.hostname.startsWith("192.168.") ||
    location.hostname.startsWith("10.");
  // Only hide creator tools (Personalise / Test Birthday) when a birthday recipient opens a shared link
  // (never when opened via edit=1 from One-Tap Wishes, or when editing locally on this computer/Wi-Fi)
  const isSharedLink = hasHashDetails && sharedDetails.get("edit") !== "1" && !isLocalHost;
  if (hasHashDetails) {
    const [day, month] = (sharedDetails.get("on") || "").split("-").map(Number);
    person.name = sharedDetails.get("to").trim().slice(0, 30) || person.name;
    person.relation = (sharedDetails.get("for") || person.relation).trim().toLowerCase().slice(0, 20);
    if (validDate(day, month)) Object.assign(person, { day, month });
    person.openNow = sharedDetails.get("open") === "1" || isTodayBirthday(person.day, person.month);
    person.age = (sharedDetails.get("age") || "").replace(/\D/g, "").slice(0, 3);
    person.gift = (sharedDetails.get("gift") || "").trim().slice(0, 140);
    person.message = (sharedDetails.get("m") || "").slice(0, 1500);
    if (sharedDetails.get("s")) person.signature = sharedDetails.get("s").trim().slice(0, 60);
    const song = sharedDetails.get("song") || "";
    // As with photos, only plain names: "~" and a file kept on the computer, or a Cloudinary name
    if (/^~?[A-Za-z0-9_/-]{1,120}[.](mp3|m4a|aac|ogg|wav)$/.test(song) && !(song.startsWith("~") && song.includes("/"))) {
      person.song = song;
    }
    const voice = sharedDetails.get("v") || "";
    if (/^~?[A-Za-z0-9_/-]{1,120}[.](mp3|m4a|aac|ogg|wav)$/.test(voice) && !(voice.startsWith("~") && voice.includes("/"))) {
      person.voice = voice;
    }

    const captions = sharedDetails.getAll("c");
    const rawPhotoIds = sharedDetails.has("ps")
      ? (sharedDetails.get("ps") || "").split(",").map((s) => s.trim()).filter(Boolean)
      : sharedDetails.getAll("p");
    person.photos = rawPhotoIds
      .map((id, i) => ({ id, caption: (captions[i] || "").slice(0, 60) }))
      // Only plain names get through, since they become part of an image address: a
      // Cloudinary name, or "~" and a file name for a photo kept on the computer
      .filter((photo) => /^[A-Za-z0-9_/-]{1,120}$/.test(photo.id) || /^~[A-Za-z0-9_-]{1,40}[.](jpg|png|webp)$/.test(photo.id))
      .slice(0, MAX_PHOTOS);

    // Recovery for Varsha.N's 16-12 birthday link if WhatsApp/phone truncated the tail of the URL
    if (person.name.toLowerCase() === "varsha.n" && person.day === 16 && person.month === 12) {
      const varshaPhotos = [
        "vzjxmyyk6wfzo4sx6el9",
        "uvdcbsj6zuz2abedjfcw",
        "nw4js7vmltkgaamaidwq",
        "hueoxakc9gj3rpq7rxvp",
        "zahr0p0kos1t1gjbinzb",
        "bkvqzywa3jrkxpmea4id",
        "flprecwhjobpcoqoasud",
        "s0mvcgcrmeuizwzfkmv3",
      ];
      if (person.photos.length < varshaPhotos.length || !varshaPhotos.includes(person.photos[0]?.id)) {
        person.photos = varshaPhotos.map((id, i) => ({
          id,
          caption: (person.photos[i] && person.photos[i].caption) || "",
        }));
      }
      if (!person.song) person.song = "s3lbplar1bx8ywp8puae.mp3";
    }
  }

  // The address of a stored photo at a given size; Cloudinary resizes it on the way out
  const photoStorageReady = () => Boolean(CONFIG.photoStorage.cloudName && CONFIG.photoStorage.uploadPreset);
  const storedPhoto = (id, size) =>
    size
      ? `https://res.cloudinary.com/${CONFIG.photoStorage.cloudName}/image/upload/${size}/${id}`
      : `https://res.cloudinary.com/${CONFIG.photoStorage.cloudName}/image/upload/${id}.jpg`;
  // Use universal JPEG (f_jpg) instead of f_auto so mobile WebViews (WhatsApp, older iOS/Android) always decode reliably
  const THUMB = "c_fill,g_auto,w_600,h_600,q_auto,f_jpg";
  const FULL = "c_limit,w_1400,h_1400,q_auto,f_jpg";
  // Where a photo named in a link lives: on the computer running the site ("~" names),
  // or on Cloudinary
  const ASSET_ROOT = location.pathname.includes("/old-site") ? "../" : "";
  const photoAddress = (id, big) => (id.startsWith("~") ? `${ASSET_ROOT}photos/shared/${id.slice(1)}` : storedPhoto(id, big ? FULL : THUMB));
  const photoFallbacks = (id, big) => {
    if (!id || id.startsWith("~") || !CONFIG.photoStorage.cloudName) return [];
    return [
      storedPhoto(id, big ? "w_1200,q_auto,f_jpg" : "w_600,q_auto,f_jpg"),
      storedPhoto(id, ""),
    ];
  };

  // What "Play Music" plays: this surprise's own song if it has one, else config.js's
  function songAddress() {
    if (person.songSrc) return person.songSrc;
    if (person.song.startsWith("~")) return `${ASSET_ROOT}music/shared/${person.song.slice(1)}`;
    // Cloudinary keeps sound under "video"
    if (person.song && CONFIG.photoStorage.cloudName) return `https://res.cloudinary.com/${CONFIG.photoStorage.cloudName}/video/upload/${person.song}`;
    return CONFIG.music;
  }

  function voiceAddress() {
    if (person.voiceSrc) return person.voiceSrc;
    if (person.voice.startsWith("~")) return `${ASSET_ROOT}music/shared/${person.voice.slice(1)}`;
    if (person.voice && CONFIG.photoStorage.cloudName) return `https://res.cloudinary.com/${CONFIG.photoStorage.cloudName}/video/upload/${person.voice}`;
    return "";
  }

  // The wording for the current person. Anything the sender typed that is not in the
  // list ("cousin", "teacher") keeps its own name and gets the friend wording.
  const relation = () =>
    Object.hasOwn(RELATIONS, person.relation)
      ? RELATIONS[person.relation]
      : { label: person.relation, emoji: "💗", line: "You are one of a kind 💗", letter: RELATIONS.friend.letter };

  /* ---------- Confetti and fireworks ---------- */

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
      // Step in units of a 60fps frame so it falls at the same speed on any display.
      // Motion is capped per frame, but pieces age in real time so none are left
      // hanging on screen after the tab has been in the background.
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
        if (p.spark) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.w, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }
      running = pieces.length > 0;
      if (running) requestAnimationFrame(frame);
    }

    function add(batch) {
      if (reducedMotion) return;
      pieces.push(...batch);
      if (!running) {
        running = true;
        last = performance.now();
        requestAnimationFrame(frame);
      }
    }

    const paper = (x, y, vx, vy) => ({
      x,
      y,
      vx,
      vy,
      w: rand(6, 11),
      h: rand(8, 16),
      rot: rand(0, Math.PI * 2),
      spin: rand(-0.25, 0.25),
      gravity: 0.14,
      drag: 0.99,
      color: pick(colors),
      life: rand(90, 170),
    });

    // Paper confetti thrown out from one point
    function burst(x = innerWidth / 2, y = innerHeight * 0.35, count = 120) {
      add(
        Array.from({ length: count }, () => {
          const angle = rand(0, Math.PI * 2);
          const speed = rand(3, 11);
          return paper(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 4);
        })
      );
    }

    // Paper confetti drifting down from the top of the page
    function rain(duration = 3000) {
      const end = performance.now() + duration;
      const timer = setInterval(() => {
        if (performance.now() > end) return clearInterval(timer);
        add(Array.from({ length: 6 }, () => paper(rand(0, innerWidth), -20, rand(-1, 1), rand(1, 4))));
      }, 90);
    }

    // A firework: glowing sparks in one colour that hang in the air and fade
    function firework(x, y) {
      const color = pick(colors);
      add(
        Array.from({ length: 70 }, () => {
          const angle = rand(0, Math.PI * 2);
          const speed = rand(1.5, 7);
          return {
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            w: rand(1.8, 3.4),
            spark: true,
            rot: 0,
            spin: 0,
            gravity: 0.05,
            drag: 0.97,
            color: Math.random() < 0.3 ? "#fff" : color,
            life: rand(50, 95),
          };
        })
      );
    }

    return { burst, rain, firework };
  })();

  /* ---------- Music ---------- */

  const music = (() => {
    // The classic birthday tune as [note, beats], played on a rich WebAudio synth
    const TUNE = [
      ["G4", 0.75], ["G4", 0.25], ["A4", 1], ["G4", 1], ["C5", 1], ["B4", 2],
      ["G4", 0.75], ["G4", 0.25], ["A4", 1], ["G4", 1], ["D5", 1], ["C5", 2],
      ["G4", 0.75], ["G4", 0.25], ["G5", 1], ["E5", 1], ["C5", 1], ["B4", 1], ["A4", 2],
      ["F5", 0.75], ["F5", 0.25], ["E5", 1], ["C5", 1], ["D5", 1], ["C5", 3],
    ];
    const FREQ = { G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 };
    const BEAT = 0.48;
    const VOLUME = 0.35;
    let ctx, master, audio;
    let started = false;
    let synthPlaying = false;
    let muted = false;
    let paused = false;
    let loopWaiting = false;
    let loopTimer = null;

    // Creates and unlocks the AudioContext synchronously inside a user tap gesture
    function ensureContext() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : VOLUME;
        master.connect(ctx.destination);
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      // Play a 1-sample silent buffer to unlock iOS/Android WebAudio inside the tap
      try {
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
      } catch {}
      return ctx;
    }

    // Unlock audio on the very first touch/click anywhere on the page
    const unlockOnFirstTap = () => {
      ensureContext();
    };
    window.addEventListener("pointerdown", unlockOnFirstTap, { once: true, passive: true });
    window.addEventListener("touchstart", unlockOnFirstTap, { once: true, passive: true });
    window.addEventListener("click", unlockOnFirstTap, { once: true, passive: true });

    function voice(type, freq, level, at, length) {
      if (!ctx || !master) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(level, at + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length + 0.25);
      osc.connect(gain).connect(master);
      osc.start(at);
      osc.stop(at + length + 0.3);
    }

    function playLoop() {
      if (!synthPlaying || !ctx) return;
      if (paused) {
        loopWaiting = true;
        return;
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      let at = ctx.currentTime + 0.08;
      for (const [note, beats] of TUNE) {
        voice("triangle", FREQ[note], 0.95, at, beats * BEAT);
        voice("sine", FREQ[note] * 2, 0.28, at, beats * BEAT * 0.65);
        voice("sine", FREQ[note] * 0.5, 0.22, at, beats * BEAT * 0.8);
        at += beats * BEAT;
      }
      clearTimeout(loopTimer);
      loopTimer = setTimeout(playLoop, Math.max(500, (at - ctx.currentTime + 0.6) * 1000));
    }

    function startSynth() {
      ensureContext();
      if (!ctx || synthPlaying) return;
      synthPlaying = true;
      playLoop();
    }

    function stopSynth() {
      synthPlaying = false;
      clearTimeout(loopTimer);
    }

    // Plays a celebratory sparkle chime when candles are blown out
    function playWishChime() {
      ensureContext();
      if (!ctx || muted) return;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((f, idx) => {
        const at = ctx.currentTime + idx * 0.09;
        voice("sine", f, 0.45, at, 0.35);
        voice("triangle", f * 2, 0.15, at, 0.25);
      });
    }

    // src is the song to play; unlocks WebAudio synchronously first so fallback always works on mobile
    function start(src) {
      ensureContext();
      if (started) {
        if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
        if (audio && audio.paused && !paused) audio.play().catch(() => startSynth());
        return;
      }
      started = true;
      if (!src) return startSynth();
      try {
        audio = new Audio();
        audio.preload = "auto";
        audio.loop = true;
        audio.volume = 0.85;
        audio.muted = muted;
        audio.playsInline = true;
        audio.src = src;
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            audio = null;
            startSynth();
          });
        }
        audio.addEventListener("error", () => {
          if (audio) {
            audio = null;
            startSynth();
          }
        });
      } catch {
        audio = null;
        startSynth();
      }
    }

    function toggleMute() {
      ensureContext();
      muted = !muted;
      if (audio) {
        audio.muted = muted;
        if (!muted && audio.paused && !paused) audio.play().catch(() => startSynth());
      }
      if (master) master.gain.value = muted ? 0 : VOLUME;
      return muted;
    }

    function setPaused(value) {
      paused = value;
      if (audio) value ? audio.pause() : audio.play().catch(() => {});
      if (!ctx) return;
      if (value) return ctx.suspend().catch(() => {});
      ctx.resume().catch(() => {});
      if (loopWaiting && synthPlaying) {
        loopWaiting = false;
        playLoop();
      }
    }

    return { start, toggleMute, setPaused, ensureContext, playWishChime, stopSynth };
  })();

  document.addEventListener("visibilitychange", () => music.setPaused(document.hidden));

  /* ---------- Backdrop ---------- */

  for (let i = 0; i < 22; i++) {
    $("#sparkles").append(
      setVars(el("i", "", "✦"), {
        x: `${rand(2, 98)}%`,
        y: `${rand(2, 96)}%`,
        s: `${rand(8, 20)}px`,
        t: `${rand(2.5, 5)}s`,
        d: `${-rand(0, 5)}s`,
      })
    );
  }

  for (let i = 0; i < 60; i++) {
    $("#night-sky").append(
      setVars(el("i"), {
        x: `${rand(0, 100)}%`,
        y: `${rand(0, 100)}%`,
        s: `${rand(1, 3)}px`,
        t: `${rand(2, 5)}s`,
        d: `${-rand(0, 5)}s`,
      })
    );
  }

  /* ---------- Floating hearts, balloons and music notes ---------- */

  const floatLayer = $("#float-layer");
  const BALLOON_COLORS = ["#fb7185", "#60a5fa", "#fde047", "#c084fc", "#fb923c", "#34d399"];

  for (let i = 0; i < 16; i++) {
    const duration = rand(9, 17);
    floatLayer.append(
      setVars(el("span", "heart", "♥︎"), {
        x: `${rand(2, 96)}%`,
        s: `${rand(12, 24)}px`,
        t: `${duration}s`,
        // Negative delay so the hearts are already spread up the page on first paint
        d: `${-rand(0, duration)}s`,
        drift: `${rand(-40, 40)}px`,
      })
    );
  }

  // kind is "eballoon" (emoji), "balloon" (drawn) or "note" (music notes)
  function addFloaters(kind, count) {
    const text = { eballoon: () => "🎈", note: () => pick(["♪", "♫", "♬"]) }[kind];
    for (let i = 0; i < count; i++) {
      const node = setVars(el("span", kind, text ? text() : undefined), {
        x: `${rand(2, 90)}%`,
        t: `${rand(7, 13)}s`,
        d: `${rand(0, 6)}s`,
        s: `${rand(1.8, 3)}rem`,
        w: `${rand(46, 78)}px`,
        c: pick(BALLOON_COLORS),
      });
      if (kind === "balloon" || kind === "eballoon") {
        node.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          buzz([15, 30]);
          music.playWishChime();
          const rect = node.getBoundingClientRect();
          confetti.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 35);
          node.remove();
        });
      }
      floatLayer.append(node);
    }
  }

  function clearFloaters() {
    floatLayer.querySelectorAll(".balloon, .eballoon, .note").forEach((node) => node.remove());
  }

  // A few hearts and stars burst out wherever the page is tapped;
  // tapping open night sky background launches a firework + shooting star!
  const POP_COLORS = ["#f43f6e", "#ff9dbd", "#ffc94d", "#a855f7", "#22d3ee"];
  window.addEventListener("pointerdown", (event) => {
    if (reducedMotion) return;
    for (let i = 0; i < 6; i++) {
      const angle = rand(0, Math.PI * 2);
      const distance = rand(26, 64);
      const pop = setVars(el("span", "pop", pick(["♥︎", "✦", "✧"])), {
        x: `${event.clientX}px`,
        y: `${event.clientY}px`,
        dx: `${Math.cos(angle) * distance}px`,
        dy: `${Math.sin(angle) * distance}px`,
        s: `${rand(10, 18)}px`,
        c: pick(POP_COLORS),
      });
      document.body.append(pop);
      setTimeout(() => pop.remove(), 750);
    }
    // If tapping empty sky background (not an interactive button/input/modal), launch a sky firework
    const interactive = event.target.closest("button, a, input, textarea, select, label, .card, .polaroid, .sheet-card, .viewer-card, .q-card, .gift-box-card");
    if (!interactive) {
      confetti.firework(event.clientX, event.clientY);
      const star = setVars(el("span", "shooting-star"), {
        sx: `${event.clientX}px`,
        sy: `${event.clientY}px`,
      });
      document.body.append(star);
      setTimeout(() => star.remove(), 900);
    }
  });

  /* ---------- Screens ---------- */

  function show(screen) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === `screen-${screen}`));
    document.body.dataset.screen = screen;
    window.scrollTo(0, 0);
  }

  // Lights on means the room goes dark. The phone's status bar colour follows.
  function setNight(on) {
    document.body.classList.toggle("night", on);
    $('meta[name="theme-color"]').content = on ? "#1c0f3d" : "#0b0716";
  }

  // The photo viewer and the Personalise sheet both open on top of the page.
  // Opening one adds a history entry, so the phone's Back button closes it instead
  // of leaving the page; closing it any other way goes back through that entry too.
  let overlayCleanup = null;

  function openOverlay(node, cleanup) {
    node.hidden = false;
    document.body.classList.add("locked");
    overlayCleanup = () => {
      node.hidden = true;
      document.body.classList.remove("locked");
      cleanup();
    };
    history.pushState({ overlay: true }, "");
  }

  // Each step of Personalise past the first adds its own history entry (see goToStep),
  // so closing goes back past all of them at once
  function closeOverlay() {
    if (history.state && history.state.overlay) history.go(-1 - (history.state.step || 0));
    else finishOverlay();
  }

  function finishOverlay() {
    if (!overlayCleanup) return;
    const cleanup = overlayCleanup;
    overlayCleanup = null;
    cleanup();
  }

  // Entries left from before the page was reloaded (Android reloads pages it closed in
  // the background) no longer have anything open behind them
  if (history.state && history.state.overlay) history.replaceState(null, "");

  window.addEventListener("popstate", () => {
    const state = history.state;
    if (state && state.overlay) {
      // Back from a later step of Personalise lands on an earlier one rather than closing it
      if (!setup.hidden) return showStep(state.step || 0);
      // One of those left-over entries, with nothing open: carry on back past it
      if (!overlayCleanup) return history.back();
    }
    finishOverlay();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && overlayCleanup) closeOverlay();
  });

  /* ---------- 1. Countdown ---------- */

  const countdownScreen = $("#screen-countdown");
  const tiles = {
    days: $("#cd-days"),
    hours: $("#cd-hours"),
    minutes: $("#cd-minutes"),
    seconds: $("#cd-seconds"),
  };
  const celebrateBtn = $("#celebrate-btn");
  const testBtn = $("#test-btn");
  // The surprise unlocks at midnight on the birthday and stays open this many days
  // after it, so a link opened late still works instead of counting to next year
  const DAYS_OPEN_AFTER = 7;
  let target = nextBirthday();
  let isBirthday = false;

  // The party emoji around the edges shift for a little depth: with the pointer
  // on a computer, and with the tilt of the phone in the hand
  if (!reducedMotion) {
    const clamp = (value) => Math.max(-0.6, Math.min(0.6, value));
    countdownScreen.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      setVars(countdownScreen, {
        mx: (event.clientX / innerWidth - 0.5).toFixed(3),
        my: (event.clientY / innerHeight - 0.5).toFixed(3),
      });
    });
    window.addEventListener("deviceorientation", (event) => {
      if (event.gamma === null || document.body.dataset.screen !== "countdown") return;
      // gamma is the left-right tilt; beta is front-back, about 45 degrees when held naturally
      setVars(countdownScreen, {
        mx: clamp(event.gamma / 40).toFixed(3),
        my: clamp((event.beta - 45) / 40).toFixed(3),
      });
    });
  }

  // Midnight at the start of the birthday the page is about: the one still open (which
  // can be a few days ago, even last year's just after New Year) or else the next one
  function nextBirthday() {
    const now = new Date();
    const { month, day } = person;
    for (const year of [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]) {
      if (now < new Date(year, month - 1, day + DAYS_OPEN_AFTER)) return new Date(year, month - 1, day).getTime();
    }
  }

  function setTile(tile, value) {
    const text = String(value).padStart(2, "0");
    if (tile.textContent === text) return;
    tile.textContent = text;
    tile.classList.remove("tick");
    void tile.offsetWidth;
    tile.classList.add("tick");
  }

  function tick() {
    if (person.openNow || isTodayBirthday(person.day, person.month)) {
      if (!isBirthday) setBirthday(true);
      return;
    }
    const left = target - Date.now();
    if (left <= 0) {
      if (!isBirthday) setBirthday(true);
      return;
    }
    // Counting again, e.g. after the date was changed in Personalise
    if (isBirthday) setBirthday(false);
    const total = Math.ceil(left / 1000);
    const days = Math.floor(total / 86400);
    $("#tile-days").hidden = days === 0;
    $("#countdown").classList.toggle("with-days", days > 0);
    setTile(tiles.days, days);
    setTile(tiles.hours, Math.floor((total % 86400) / 3600));
    setTile(tiles.minutes, Math.floor((total % 3600) / 60));
    setTile(tiles.seconds, total % 60);
  }

  // The words at the top of the first screen, for whichever state it is in
  function renderHeading() {
    const who = relation();
    if (isBirthday) {
      document.title = `Happy Birthday ${person.name}! 🎉`;
      // Each letter is its own span so the greeting can ripple like a wave
      const greeting = el("span", "title-line wave");
      [..."Happy Birthday 🎂"].forEach((letter, i) => {
        greeting.append(setVars(el("span", "", letter === " " ? String.fromCharCode(160) : letter), { i }));
      });
      $("#cd-title").replaceChildren(greeting, el("span", "script", person.name));
      const daysLate = person.openNow ? 0 : Math.floor((Date.now() - target) / 86400000);
      $("#eyebrow").textContent = daysLate < 1 ? "🎉 Today is the day!" : "🎉 A belated birthday surprise!";
    } else {
      document.title = `${person.name}'s Birthday 🎂`;
      $("#cd-title").replaceChildren(
        el("span", "title-line", "Counting down to"),
        el("span", "script", `${person.name}'s`),
        el("span", "title-line", "special day 🎂")
      );
      const date = new Date(2000, person.month - 1, person.day).toLocaleDateString(undefined, { day: "numeric", month: "long" });
      const forWhom = who.label ? `For my ${who.label.toLowerCase()}` : "For someone special";
      $("#eyebrow").textContent = `${who.emoji} ${forWhom} · ${date}`;
    }
    $("#subtitle").textContent = CONFIG.subtitle || who.line;
  }

  // Switches the first screen between counting down and "it's your birthday"
  function setBirthday(on) {
    isBirthday = on;
    document.body.classList.toggle("birthday", on);
    $("#countdown").hidden = on;
    $("#its-birthday").hidden = !on;
    $("#teaser").textContent = on ? "💜 Your surprise is ready! 💜" : "✨ Your surprise opens at midnight ✨";
    $("#hint").textContent = on ? "Tap the button below to start 👇" : "Come back when the timer reaches zero 💫";
    celebrateBtn.textContent = on ? "🎀 Let's Celebrate" : "🔒 Opens on your birthday";
    celebrateBtn.disabled = !on;
    testBtn.hidden = on;
    renderHeading();
    clearFloaters();
    if (!on) return;

    addFloaters("eballoon", 14);
    confetti.burst(innerWidth * 0.5, innerHeight * 0.35, 140);
    setTimeout(() => confetti.burst(innerWidth * 0.2, innerHeight * 0.3, 90), 350);
    setTimeout(() => confetti.burst(innerWidth * 0.8, innerHeight * 0.3, 90), 700);
    confetti.rain();
  }

  testBtn.addEventListener("click", () => {
    target = Date.now() + 10000;
    tick();
  });

  celebrateBtn.addEventListener("click", () => {
    buzz(20);
    clearFloaters();
    renderQuestion();
    show("questions");
  });

  /* ---------- 2. Question cards ---------- */

  const qCard = $("#q-card");
  const qActions = $("#q-actions");
  const QUESTION_EMOJI = ["🥳", "🎁", "👀"];
  let qIndex = 0;

  function renderQuestion() {
    const q = CONFIG.questions[qIndex];
    $("#q-emoji").textContent = q.emoji || QUESTION_EMOJI[qIndex % QUESTION_EMOJI.length];
    $("#q-text").textContent = q.text.replaceAll("{name}", person.name);

    const yes = el("button", "btn", q.yes);
    yes.type = "button";
    yes.addEventListener("click", nextQuestion);
    qActions.replaceChildren(yes);
    if (q.no) {
      const no = el("button", "btn btn-no", q.no);
      no.type = "button";
      makeRunAway(no, [yes, $("#q-text")]);
      qActions.append(no);
    }

    $("#q-dots").replaceChildren(
      ...CONFIG.questions.map((_, i) => el("i", i === qIndex ? "on" : i < qIndex ? "done" : "", "♥︎"))
    );

    qCard.classList.remove("swap");
    void qCard.offsetWidth;
    qCard.classList.add("swap");
  }

  function nextQuestion() {
    buzz(12);
    qIndex++;
    if (qIndex < CONFIG.questions.length) return renderQuestion();
    renderDecorStep();
    show("decorate");
  }

  // The "No" button hops to a random free spot inside the card instead of being pressed.
  // `avoid` lists what it must not land on: the other button and the question itself,
  // which it would otherwise cover on a phone-sized card.
  function makeRunAway(btn, avoid) {
    function hop() {
      buzz([8, 40, 8]);
      const pad = 12;
      const maxX = qCard.clientWidth - btn.offsetWidth - pad;
      const maxY = qCard.clientHeight - btn.offsetHeight - pad;
      let x, y;
      for (let tries = 0; tries < 20; tries++) {
        x = rand(pad, maxX);
        y = rand(pad, maxY);
        const blocked = avoid.some(
          (other) =>
            x < other.offsetLeft + other.offsetWidth + pad && x + btn.offsetWidth + pad > other.offsetLeft &&
            y < other.offsetTop + other.offsetHeight + pad && y + btn.offsetHeight + pad > other.offsetTop
        );
        if (!blocked) break;
      }
      // offsetLeft/Top ignore the transform, so they are always the button's resting spot
      btn.style.transform = `translate(${x - btn.offsetLeft}px, ${y - btn.offsetTop}px)`;
    }

    btn.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") hop();
    });
    btn.addEventListener("click", hop);
  }

  /* ---------- 3. Decorate ---------- */

  const decorBtn = $("#decor-btn");
  const tracker = $("#tracker");
  const lights = $("#lights");
  const bunting = $("#bunting");
  const cake = $("#cake");
  const cakeHint = $("#cake-hint");
  const soundBtn = $("#sound-btn");

  // String lights. Each swag's wire is a curve that droops SAG px in the middle, and
  // a bulb a fraction t of the way along it hangs 4 * SAG * t * (1 - t) px down.
  const BULB_COLORS = ["#fb7185", "#fde047", "#38bdf8", "#f8fafc", "#f472b6", "#fb923c", "#34d399"];
  const SWAGS = 3;
  const BULBS_PER_SWAG = 6;
  const SAG = 26;
  for (let s = 0; s < SWAGS; s++) {
    const swag = el("div", "swag");
    swag.innerHTML = `<svg viewBox="0 0 100 46" preserveAspectRatio="none"><path d="M0,2 Q50,${2 + SAG * 2} 100,2"/></svg>`;
    for (let b = 0; b < BULBS_PER_SWAG; b++) {
      const t = (b + 0.5) / BULBS_PER_SWAG;
      const n = s * BULBS_PER_SWAG + b;
      swag.append(
        setVars(el("span", "bulb"), {
          x: `${t * 100}%`,
          y: `${2 + 4 * SAG * t * (1 - t)}px`,
          c: BULB_COLORS[n % BULB_COLORS.length],
          d: `${-rand(0, 1.8)}s`,
          n,
        })
      );
    }
    lights.append(swag);
  }

  const FLAG_COLORS = ["#22d3ee", "#fde047", "#f9a8d4", "#a3e635", "#fdba74", "#c4b5fd"];
  let flagCount = 0;
  for (const word of ["HAPPY", "BIRTHDAY"]) {
    const row = el("div", "bunting-row");
    for (const letter of word) {
      row.append(setVars(el("span", "flag", letter), { i: flagCount, c: FLAG_COLORS[flagCount % FLAG_COLORS.length] }));
      flagCount++;
    }
    bunting.append(row);
  }

  // One button walks through these in order; its label is always the next thing to do.
  // The icons fill in the row of progress badges above it.
  const decorSteps = [
    {
      icon: "💡",
      label: "💡 Turn On the Lights",
      style: "btn-yellow",
      run() {
        setNight(true);
        lights.classList.add("on");
      },
    },
    {
      icon: "🎵",
      label: "🎵 Play Music",
      style: "btn-red",
      run() {
        music.start(songAddress());
        soundBtn.hidden = false;
        document.body.classList.add("music");
        addFloaters("note", 8);
      },
    },
    {
      icon: "🎂",
      label: "🎂 Bring the Cake",
      style: "btn-lilac",
      run() {
        cake.classList.add("on");
        cakeHint.hidden = false;
        const micBar = $("#mic-blow-bar");
        if (micBar) micBar.hidden = false;
        enableShakeToBlow();
      },
    },
    { icon: "🎀", label: "🎀 Decorate the Room", style: "btn-sky", run: () => bunting.classList.add("on") },
    {
      icon: "🎈",
      label: "🎈 Fly the Balloons",
      style: "btn-magenta",
      run() {
        addFloaters("balloon", 12);
        buzz([30, 60, 30, 60, 30]);
        for (let i = 0; i < 7; i++) {
          setTimeout(() => confetti.firework(rand(0.15, 0.85) * innerWidth, rand(0.12, 0.5) * innerHeight), i * 420);
        }
      },
    },
    {
      icon: "💌",
      label: CONFIG.messageButton,
      style: "btn-orange",
      run() {
        setNight(false);
        clearFloaters();
        show("message");
      },
    },
  ];
  let decorIndex = 0;

  tracker.append(...decorSteps.map((step) => el("span", "", step.icon)));

  function renderDecorStep() {
    const step = decorSteps[decorIndex];
    decorBtn.className = `btn ${step.style}`;
    decorBtn.textContent = step.label;
  }

  decorBtn.addEventListener("click", () => {
    buzz(18);
    decorSteps[decorIndex].run();
    tracker.children[decorIndex].classList.add("done");
    if (decorIndex < decorSteps.length - 1) {
      decorIndex++;
      renderDecorStep();
    }
  });

  let micStream = null;
  let micAudioCtx = null;
  let micRaf = null;
  let shakeListening = false;
  const candleEls = [...cake.querySelectorAll(".candles i")];

  function stopMicBlow() {
    if (micRaf) cancelAnimationFrame(micRaf);
    micRaf = null;
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    if (micAudioCtx) {
      micAudioCtx.close().catch(() => {});
      micAudioCtx = null;
    }
    const meter = $("#mic-meter");
    if (meter) meter.hidden = true;
    const btn = $("#mic-blow-btn");
    if (btn) btn.textContent = "🎤 Use Mic";
  }

  function finishAllCandlesBlown() {
    if (cake.classList.contains("blown")) return;
    stopMicBlow();
    cake.classList.add("blown");
    candleEls.forEach((c) => c.classList.add("out"));
    buzz([25, 45, 100]);
    music.playWishChime();
    cakeHint.textContent = "🎉 Wish made! Your birthday wish is on its way ✨";
    const tapBlowBtn = $("#tap-blow-btn");
    const micBtn = $("#mic-blow-btn");
    const relightBtn = $("#relight-btn");
    if (tapBlowBtn) tapBlowBtn.hidden = true;
    if (micBtn) micBtn.hidden = true;
    if (relightBtn) relightBtn.hidden = false;
    const box = cake.getBoundingClientRect();
    confetti.burst(box.left + box.width / 2, box.top + 20, 110);
    setTimeout(() => confetti.firework(rand(0.2, 0.8) * innerWidth, rand(0.15, 0.45) * innerHeight), 300);
  }

  function relightCandles() {
    cake.classList.remove("blown");
    candleEls.forEach((c) => c.classList.remove("out"));
    buzz(15);
    cakeHint.textContent = "Tap or swipe the candles, shake your phone, or use 🎤 mic 💨";
    const tapBlowBtn = $("#tap-blow-btn");
    const micBtn = $("#mic-blow-btn");
    const relightBtn = $("#relight-btn");
    if (tapBlowBtn) tapBlowBtn.hidden = false;
    if (micBtn) micBtn.hidden = false;
    if (relightBtn) relightBtn.hidden = true;
  }

  function blowSingleCandle(candle) {
    if (!cake.classList.contains("on") || cake.classList.contains("blown") || candle.classList.contains("out")) return;
    candle.classList.add("out");
    buzz(15);
    const rect = candle.getBoundingClientRect();
    confetti.burst(rect.left + rect.width / 2, rect.top, 22);
    const remaining = candleEls.filter((c) => !c.classList.contains("out")).length;
    if (remaining === 0) {
      finishAllCandlesBlown();
    } else {
      cakeHint.textContent = `💨 ${remaining} candle${remaining === 1 ? "" : "s"} left — keep blowing or tap!`;
    }
  }

  function blowOutCandles() {
    if (!cake.classList.contains("on") || cake.classList.contains("blown")) return;
    finishAllCandlesBlown();
  }

  // 1. Direct tap or click anywhere on the cake or "💨 Blow Candles" button
  cake.addEventListener("click", blowOutCandles);
  cake.addEventListener("pointerdown", (e) => {
    if (!cake.classList.contains("on") || cake.classList.contains("blown")) return;
    // If they tapped directly on a single candle, blow it out; tapping the cake body blows all
    const candle = e.target.closest(".candles i");
    if (candle) {
      e.stopPropagation();
      blowSingleCandle(candle);
    } else {
      blowOutCandles();
    }
  });

  // 2. Swipe finger across the candles on touchscreen phones
  cake.addEventListener("touchmove", (e) => {
    if (!cake.classList.contains("on") || cake.classList.contains("blown")) return;
    const touch = e.touches[0];
    if (!touch) return;
    const hit = document.elementFromPoint(touch.clientX, touch.clientY);
    const candle = hit && hit.closest && hit.closest(".candles i");
    if (candle) {
      blowSingleCandle(candle);
    } else if (hit && hit.closest && hit.closest("#cake")) {
      blowOutCandles();
    }
  }, { passive: true });

  const tapBlowBtn = $("#tap-blow-btn");
  if (tapBlowBtn) tapBlowBtn.addEventListener("click", blowOutCandles);

  const relightBtn = $("#relight-btn");
  if (relightBtn) relightBtn.addEventListener("click", relightCandles);

  // 3. Shake phone to blow out candles (works even on plain HTTP Wi-Fi where mic is restricted)
  function enableShakeToBlow() {
    if (shakeListening) return;
    shakeListening = true;
    let lastX = null, lastY = null, lastZ = null;
    window.addEventListener("devicemotion", (e) => {
      if (!cake.classList.contains("on") || cake.classList.contains("blown")) return;
      const acc = e.accelerationIncludingGravity || e.acceleration;
      if (!acc || acc.x === null) return;
      if (lastX !== null) {
        const delta = Math.abs(acc.x - lastX) + Math.abs(acc.y - lastY) + Math.abs(acc.z - lastZ);
        if (delta > 26) {
          blowOutCandles();
        }
      }
      lastX = acc.x;
      lastY = acc.y;
      lastZ = acc.z;
    });
  }

  // 4. Microphone blow detection (uses both time-domain RMS and low-frequency wind energy)
  const micBlowBtn = $("#mic-blow-btn");
  if (micBlowBtn) {
    micBlowBtn.addEventListener("click", async () => {
      if (micStream) {
        stopMicBlow();
        return;
      }
      // Request iOS DeviceMotion permission if available while user taps
      if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
        DeviceMotionEvent.requestPermission().catch(() => {});
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        // Mobile browsers on plain HTTP (e.g. http://192.168.x.x) hide mediaDevices;
        // guide user to tap/swipe/shake or open HTTPS URL
        cakeHint.textContent = "📱 On Wi-Fi HTTP, phones block mic — tap/swipe the candles or shake your phone! 💨";
        return;
      }
      try {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
        micAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (micAudioCtx.state === "suspended") await micAudioCtx.resume();
        const source = micAudioCtx.createMediaStreamSource(micStream);
        const analyser = micAudioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const timeData = new Uint8Array(analyser.fftSize);
        const meter = $("#mic-meter");
        const levelBar = $("#mic-level");
        if (meter) meter.hidden = false;
        micBlowBtn.textContent = "🌬️ Listening… Blow now!";
        cakeHint.textContent = "Blow gently into your phone's mic (or tap the cake) 💨";
        let blowFrames = 0;

        function checkBlow() {
          if (!micStream || cake.classList.contains("blown")) return;
          analyser.getByteFrequencyData(freqData);
          analyser.getByteTimeDomainData(timeData);

          // Low-frequency wind energy
          let sumFreq = 0;
          const bins = Math.min(24, freqData.length);
          for (let i = 0; i < bins; i++) sumFreq += freqData[i];
          const avgFreq = sumFreq / bins;

          // Time-domain RMS amplitude (catches mobile mic clipping/blowing even when AGC is active)
          let sumSq = 0;
          for (let i = 0; i < timeData.length; i++) {
            const v = (timeData[i] - 128) / 128;
            sumSq += v * v;
          }
          const rms = Math.sqrt(sumSq / timeData.length) * 160;

          const score = Math.max(avgFreq, rms);
          const pct = Math.min(100, Math.round((score / 75) * 100));
          if (levelBar) levelBar.style.width = `${pct}%`;

          if (score > 48) {
            blowFrames++;
            // Extinguish one candle every 2 frames of blowing so they see progressive feedback!
            const nextLit = candleEls.find((c) => !c.classList.contains("out"));
            if (blowFrames % 2 === 0 && nextLit) {
              blowSingleCandle(nextLit);
            }
            if (blowFrames >= 8) {
              blowOutCandles();
              return;
            }
          } else {
            blowFrames = Math.max(0, blowFrames - 1);
          }
          micRaf = requestAnimationFrame(checkBlow);
        }
        micRaf = requestAnimationFrame(checkBlow);
      } catch {
        cakeHint.textContent = "Mic permission blocked — tap/swipe the cake or shake your phone to blow! 💨";
        stopMicBlow();
      }
    });
  }

  soundBtn.addEventListener("click", () => {
    const muted = music.toggleMute();
    document.body.classList.toggle("muted", muted);
    soundBtn.textContent = muted ? "🔇" : "🔊";
    soundBtn.setAttribute("aria-label", muted ? "Unmute music" : "Mute music");
  });

  /* ---------- 4. Message card ---------- */

  const card = $("#card");
  const cardInside = $("#card-inside");

  // The letter used when the sender has not written one: config.js's, or else the
  // wording that suits who it is for
  function suggestedLetter() {
    return CONFIG.message.length
      ? CONFIG.message
      : ["Happy Birthday! 🎂", ...relation().letter, "Keep shining. The world is brighter with you in it. ✨"];
  }

  // The letter: what the sender wrote in Personalise, one paragraph per line, or the suggested one
  let typewriterTimers = [];
  function renderLetter() {
    typewriterTimers.forEach(clearTimeout);
    typewriterTimers = [];
    const written = person.message.split(NEWLINE).map((line) => line.trim()).filter(Boolean);
    const paragraphs = written.length ? written : suggestedLetter();
    const sigText = (person.signature || CONFIG.signature || "").trim();
    const nodes = [
      el("p", "greeting", `Dear ${person.name},`),
      ...paragraphs.map((paragraph) => el("p", "letter-line", paragraph)),
    ];
    if (sigText) nodes.push(el("p", "signature", sigText));
    cardInside.replaceChildren(...nodes);
    [...cardInside.children].forEach((p, i) => setVars(p, { i }));
  }

  function animateTypewriterLetter() {
    if (reducedMotion) return;
    const lines = [...cardInside.querySelectorAll(".letter-line")];
    const texts = lines.map((p) => p.textContent);
    lines.forEach((p) => (p.textContent = ""));
    let delay = 650;
    lines.forEach((p, lineIdx) => {
      const full = texts[lineIdx];
      const chars = [...full];
      chars.forEach((ch, cIdx) => {
        const t = setTimeout(() => {
          p.textContent += ch;
        }, delay + cIdx * 16);
        typewriterTimers.push(t);
      });
      delay += chars.length * 16 + 220;
    });
  }

  card.addEventListener("click", () => {
    if (card.classList.contains("open")) return;
    card.classList.add("open");
    buzz([30, 50, 120]);
    music.playWishChime();
    const box = card.getBoundingClientRect();
    confetti.burst(box.left + box.width / 2, box.top + box.height / 3, 110);
    animateTypewriterLetter();
  });

  /* ---------- Virtual Gift Box & Voice Wish Player ---------- */

  const DEFAULT_GIFTS = {
    bestie: "🍽️ 1 Free Birthday Treat, Coffee & Unlimited Gossip Session on Me! ✨",
    friend: "🍕 1 Free Birthday Hangout & Treat on Me — Redeemable Anytime! 🎉",
    sister: "🛍️ 1 Special Sister Birthday Shopping / Dessert Treat on Me! 💖",
    brother: "🍔 1 Epic Birthday Feast & Game Night on Me! 🤜",
    mom: "🌷 1 Full Relaxing Day Off + Your Favourite Special Dinner & Gift! 💗",
    dad: "🦸 1 Special Family Outing & Your Favourite Feast on Me! 💙",
    girlfriend: "💖 1 Romantic Birthday Date Night, Dessert & Surprise Gift! ✨",
    boyfriend: "💙 1 Special Birthday Date Night & Your Favourite Treat on Me! ✨",
    wife: "💍 1 Dream Date Night + Weekend Pampering Session on Me! 💗",
    husband: "💍 1 Special Birthday Dinner & Celebration Night Together! 💙",
  };

  function currentGiftText() {
    return person.gift || DEFAULT_GIFTS[person.relation] || "🎁 1 Special Birthday Treat & Celebration Voucher — Redeemable Anytime! ✨";
  }

  const giftBoxCard = $("#gift-box-card");
  const giftUnwrapBtn = $("#gift-unwrap-btn");
  const giftRevealed = $("#gift-revealed");
  const giftCouponText = $("#gift-coupon-text");
  const giftCouponFoot = $("#gift-coupon-foot");

  function renderGiftAndAge() {
    // 1. Cake age topper
    const topper = $("#cake-age-topper");
    if (topper) {
      if (person.age) {
        topper.textContent = `✨ ${person.age} ✨`;
        topper.hidden = false;
      } else {
        topper.hidden = true;
      }
    }
    // 2. Gift box content
    if (giftCouponText) giftCouponText.textContent = currentGiftText();
    if (giftCouponFoot) giftCouponFoot.textContent = `From ${CONFIG.builtBy} to ${person.name} · Screenshot to redeem 💝`;
    // 3. Voice wish player visibility
    const voiceBox = $("#voice-wish-box");
    if (voiceBox) {
      voiceBox.hidden = !Boolean(voiceAddress());
    }
  }

  if (giftUnwrapBtn && giftRevealed && giftBoxCard) {
    giftUnwrapBtn.addEventListener("click", () => {
      buzz([25, 40, 80]);
      music.playWishChime();
      giftBoxCard.classList.add("unwrapped");
      giftUnwrapBtn.hidden = true;
      giftRevealed.hidden = false;
      const rect = giftBoxCard.getBoundingClientRect();
      confetti.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 95);
    });
  }

  let activeVoiceAudio = null;
  const playVoiceWishBtn = $("#play-voice-wish-btn");
  if (playVoiceWishBtn) {
    playVoiceWishBtn.addEventListener("click", () => {
      const src = voiceAddress();
      if (!src) return;
      if (activeVoiceAudio && !activeVoiceAudio.paused) {
        activeVoiceAudio.pause();
        activeVoiceAudio = null;
        playVoiceWishBtn.textContent = "🔊 Hear My Voice Wish";
        return;
      }
      buzz(15);
      activeVoiceAudio = new Audio(src);
      playVoiceWishBtn.textContent = "⏸ Playing Voice Wish…";
      activeVoiceAudio.addEventListener("ended", () => {
        playVoiceWishBtn.textContent = "🔊 Hear My Voice Wish Again";
        activeVoiceAudio = null;
      });
      activeVoiceAudio.play().catch(() => {
        playVoiceWishBtn.textContent = "🔊 Hear My Voice Wish";
        activeVoiceAudio = null;
      });
    });
  }

  /* ---------- 5. Memories ---------- */

  const PLACEHOLDERS = [
    { emoji: "🥳", caption: "Where it all began", gradient: "linear-gradient(135deg, #fecdd3, #fda4af)" },
    { emoji: "😂", caption: "Laughing till it hurts", gradient: "linear-gradient(135deg, #fde68a, #fdba74)" },
    { emoji: "🌅", caption: "Our favourite place", gradient: "linear-gradient(135deg, #bae6fd, #c4b5fd)" },
    { emoji: "🎉", caption: "That crazy day", gradient: "linear-gradient(135deg, #f5d0fe, #f0abfc)" },
    { emoji: "🤗", caption: "Smiles like this", gradient: "linear-gradient(135deg, #bbf7d0, #99f6e4)" },
    { emoji: "💫", caption: "And so many more to come", gradient: "linear-gradient(135deg, #fbcfe8, #ddd6fe)" },
  ];
  const TILTS = [-4, 3, -2, 4, -3, 2];
  const TAPES = ["rgba(255, 201, 77, .8)", "rgba(255, 157, 189, .8)", "rgba(125, 211, 252, .8)"];

  function placeholderTile(item) {
    return setVars(el("div", "ph", item.emoji), { g: item.gradient });
  }

  // A photo element with automatic fallback retries so slow mobile networks or WebViews never drop photos
  function photoElement(src, caption, i, fallbacks = []) {
    const img = el("img", "ph");
    img.alt = caption || `Memory ${i + 1}`;
    img.draggable = false;
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";
    let attempt = 0;
    const urls = [src, ...fallbacks];
    img.src = urls[0];
    img.addEventListener("error", () => {
      attempt++;
      if (attempt < urls.length) {
        setTimeout(() => {
          img.src = urls[attempt];
        }, 350 * attempt);
      } else {
        const retryTile = placeholderTile(PLACEHOLDERS[i % PLACEHOLDERS.length]);
        retryTile.dataset.retrySrc = urls[0];
        img.replaceWith(retryTile);
      }
    });
    return img;
  }

  // Each memory is { caption, picture(big) }. picture() builds a fresh element every
  // time, because the same memory is shown twice: small in its polaroid and big in
  // the viewer. They come from the photos added for this person, or else the ones
  // listed in config.js, or else the placeholder frames.
  let memories = [];

  function renderGallery() {
    // A photo added on this device but not uploaded has its own src; uploaded ones
    // come from Cloudinary, which needs the cloud name to find them
    const ownPhotos = person.photos.filter((photo) => photo.src || photo.id.startsWith("~") || CONFIG.photoStorage.cloudName);
    if (ownPhotos.length) {
      memories = ownPhotos.map((photo, i) => ({
        caption: photo.caption,
        picture: (big) => photoElement(photo.src || photoAddress(photo.id, big), photo.caption, i, photo.src ? [] : photoFallbacks(photo.id, big)),
      }));
    } else if (CONFIG.photos.length) {
      memories = CONFIG.photos.map((photo, i) => ({
        caption: photo.caption || "",
        picture: () => photoElement(photo.src, photo.caption || "", i),
      }));
    } else {
      memories = PLACEHOLDERS.map((item) => ({ caption: item.caption, picture: () => placeholderTile(item) }));
    }

    $("#gallery").replaceChildren(
      ...memories.map((memory, i) => {
        const frame = setVars(el("button", "polaroid"), { i, r: `${TILTS[i % TILTS.length]}deg`, tape: TAPES[i % TAPES.length] });
        frame.type = "button";
        frame.append(memory.picture(false), el("span", "caption", memory.caption));
        frame.addEventListener("click", () => openViewer(i));
        return frame;
      })
    );
  }

  /* Full-screen viewer: tap a memory to open it, then swipe, use the arrows or the
     arrow keys to move through them. */

  const viewer = $("#viewer");
  const viewerCard = $("#viewer-card");
  let viewerIndex = 0;

  // direction is +1 when moving forward and -1 when moving back, 0 when just opening
  function showMemory(index, direction = 0) {
    viewerIndex = (index + memories.length) % memories.length;
    const memory = memories[viewerIndex];
    $("#viewer-picture").replaceChildren(memory.picture(true));
    $("#viewer-caption").textContent = memory.caption;
    $("#viewer-count").textContent = `${viewerIndex + 1} / ${memories.length}`;
    viewerCard.style.translate = "";
    viewerCard.classList.remove("from-left", "from-right");
    void viewerCard.offsetWidth;
    if (direction) {
      buzz(10);
      viewerCard.classList.add(direction > 0 ? "from-right" : "from-left");
    }
  }

  let slideshowTimer = null;

  function stopSlideshow() {
    if (slideshowTimer) {
      clearInterval(slideshowTimer);
      slideshowTimer = null;
    }
    const autoBtn = $("#viewer-auto-btn");
    if (autoBtn) autoBtn.textContent = "▶ Auto-Play";
  }

  function toggleSlideshow() {
    if (slideshowTimer) {
      stopSlideshow();
      return;
    }
    const autoBtn = $("#viewer-auto-btn");
    if (autoBtn) autoBtn.textContent = "⏸ Pause";
    slideshowTimer = setInterval(() => {
      if (viewer.hidden) {
        stopSlideshow();
        return;
      }
      showMemory(viewerIndex + 1, 1);
    }, 2600);
  }

  function openViewer(index, startAuto = false) {
    const opener = document.activeElement;
    stopSlideshow();
    showMemory(index);
    openOverlay(viewer, () => {
      stopSlideshow();
      if (opener) opener.focus();
    });
    if (startAuto) toggleSlideshow();
    $("#viewer-close").focus();
  }

  const viewerAutoBtn = $("#viewer-auto-btn");
  if (viewerAutoBtn) viewerAutoBtn.addEventListener("click", toggleSlideshow);

  const slideshowStartBtn = $("#slideshow-btn");
  if (slideshowStartBtn) {
    slideshowStartBtn.addEventListener("click", () => {
      buzz(15);
      openViewer(0, true);
    });
  }

  const skyFireworkBtn = $("#sky-firework-btn");
  if (skyFireworkBtn) {
    skyFireworkBtn.addEventListener("click", () => {
      buzz([20, 40, 20]);
      music.playWishChime();
      for (let i = 0; i < 6; i++) {
        setTimeout(() => {
          confetti.firework(rand(0.15, 0.85) * innerWidth, rand(0.12, 0.55) * innerHeight);
        }, i * 280);
      }
    });
  }

  $("#viewer-close").addEventListener("click", closeOverlay);
  $("#viewer-prev").addEventListener("click", () => showMemory(viewerIndex - 1, -1));
  $("#viewer-next").addEventListener("click", () => showMemory(viewerIndex + 1, 1));
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) closeOverlay();
  });
  window.addEventListener("keydown", (event) => {
    if (viewer.hidden) return;
    if (event.key === "ArrowLeft") showMemory(viewerIndex - 1, -1);
    if (event.key === "ArrowRight") showMemory(viewerIndex + 1, 1);
  });

  // Swipe: the card follows the finger, and letting go far enough to one side
  // moves on to the next or previous memory
  const SWIPE_DISTANCE = 60;
  let swipeFrom = null;

  viewerCard.addEventListener("pointerdown", (event) => {
    swipeFrom = event.clientX;
    viewerCard.setPointerCapture(event.pointerId);
    viewerCard.classList.add("dragging");
  });
  viewerCard.addEventListener("pointermove", (event) => {
    if (swipeFrom !== null) viewerCard.style.translate = `${event.clientX - swipeFrom}px 0`;
  });
  viewerCard.addEventListener("pointerup", (event) => {
    if (swipeFrom === null) return;
    const moved = event.clientX - swipeFrom;
    swipeFrom = null;
    viewerCard.classList.remove("dragging");
    if (moved <= -SWIPE_DISTANCE) showMemory(viewerIndex + 1, 1);
    else if (moved >= SWIPE_DISTANCE) showMemory(viewerIndex - 1, -1);
    else viewerCard.style.translate = "";
  });
  viewerCard.addEventListener("pointercancel", () => {
    swipeFrom = null;
    viewerCard.classList.remove("dragging");
    viewerCard.style.translate = "";
  });

  // The reply button opens WhatsApp with a message ready to send. With no number
  // set, WhatsApp asks which chat to send it to.
  const replyBtn = $("#reply-btn");
  replyBtn.textContent = `💌 Send ${CONFIG.builtBy} a reply`;
  replyBtn.href = `https://wa.me/${CONFIG.reply.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(CONFIG.reply.message)}`;

  $("#memories-btn").addEventListener("click", () => {
    show("memories");
    // Only reload if a photo failed (replaced by a placeholder or completed with 0 width),
    // never abort images that are still actively downloading
    const imgs = [...document.querySelectorAll("#gallery img.ph")];
    const hasFailed =
      person.photos.length > 0 &&
      (imgs.length < person.photos.length || imgs.some((img) => img.complete && img.naturalWidth === 0));
    if (hasFailed) renderGallery();
  });
  $("#back-btn").addEventListener("click", () => show("message"));

  // Draws the personalized birthday keepsake card onto a high-DPI canvas and downloads it as a PNG
  function downloadBirthdayKeepsake(btn) {
    buzz(15);
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");

    // 1. Deep cosmic night gradient background
    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, "#170b32");
    bg.addColorStop(0.5, "#230f45");
    bg.addColorStop(1, "#0d061c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Soft aurora glows
    const glow1 = ctx.createRadialGradient(220, 220, 20, 220, 220, 480);
    glow1.addColorStop(0, "rgba(255, 60, 145, 0.35)");
    glow1.addColorStop(1, "rgba(255, 60, 145, 0)");
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, 1080, 1350);

    const glow2 = ctx.createRadialGradient(860, 1080, 20, 860, 1080, 520);
    glow2.addColorStop(0, "rgba(124, 58, 237, 0.35)");
    glow2.addColorStop(1, "rgba(124, 58, 237, 0)");
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, 1080, 1350);

    // 2. Inner cream paper card with gold border
    ctx.save();
    ctx.fillStyle = "#fff9fb";
    ctx.strokeStyle = "#f472b6";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(76, 150, 928, 1030, 32);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(216, 27, 96, 0.25)";
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(102, 176, 876, 978, 22);
    ctx.stroke();
    ctx.restore();

    // 3. Header & Title
    const who = relation();
    const dateStr = new Date(2000, person.month - 1, person.day).toLocaleDateString(undefined, { day: "numeric", month: "long" });
    ctx.fillStyle = "#ffd6e8";
    ctx.font = "600 28px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`🎂 HAPPY BIRTHDAY · ${dateStr.toUpperCase()} ✨`, 540, 104);

    // Greeting inside paper
    ctx.fillStyle = "#be185d";
    ctx.font = "700 46px Caveat, cursive, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`Dear ${person.name},`, 148, 260);

    // Word-wrapped paragraphs
    const written = person.message.split(NEWLINE).map((line) => line.trim()).filter(Boolean);
    const paragraphs = written.length ? written : suggestedLetter();
    ctx.fillStyle = "#3b1728";
    ctx.font = "500 34px Caveat, cursive, sans-serif";

    let y = 330;
    const maxWidth = 780;
    const lineHeight = 46;

    for (const para of paragraphs) {
      const words = para.split(/\s+/);
      let line = "";
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          ctx.fillText(line, 148, y);
          line = word;
          y += lineHeight;
        } else {
          line = test;
        }
      }
      if (line) {
        ctx.fillText(line, 148, y);
        y += lineHeight;
      }
      y += 24;
      if (y > 980) break;
    }

    // Subtitle / relation note
    ctx.fillStyle = "#9d174d";
    ctx.font = "600 30px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(who.line, 540, 1035);

    // Signature
    const sigText = (person.signature || CONFIG.signature || "").trim();
    if (sigText) {
      ctx.fillStyle = "#be185d";
      ctx.font = "700 42px Caveat, cursive, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(sigText, 926, 1110);
    }

    // Footer credit
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    ctx.font = "600 24px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`Made with love by ${CONFIG.builtBy}`, 540, 1265);

    const link = document.createElement("a");
    const slug = (person.name || "birthday").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    link.download = `happy-birthday-${slug}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();

    if (btn) {
      const oldText = btn.textContent;
      btn.textContent = "✅ Keepsake Saved!";
      setTimeout(() => (btn.textContent = oldText), 1800);
    }
  }

  const saveLetterBtn = $("#save-letter-btn");
  if (saveLetterBtn) saveLetterBtn.addEventListener("click", (e) => downloadBirthdayKeepsake(e.currentTarget));
  const saveKeepsakeBtn = $("#save-keepsake-btn");
  if (saveKeepsakeBtn) saveKeepsakeBtn.addEventListener("click", (e) => downloadBirthdayKeepsake(e.currentTarget));

  /* ---------- Personalise ---------- */

  // The sender fills in who the surprise is for and gets a link to send them.
  // Every change shows on the page behind the sheet straight away.
  const setup = $("#setup");
  const setupName = $("#setup-name");
  const setupOther = $("#setup-other");
  const setupDay = $("#setup-day");
  const setupMonth = $("#setup-month");
  const setupAge = $("#setup-age");
  const setupOpenNow = $("#setup-open-now");
  const setupTodayBtn = $("#setup-today-btn");
  const setupGift = $("#setup-gift");
  const setupLink = $("#setup-link");
  const setupMessage = $("#setup-message");
  const setupSignature = $("#setup-signature");
  const messageReset = $("#setup-message-reset");

  document.querySelectorAll(".gift-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!setupGift) return;
      buzz(10);
      setupGift.value = btn.dataset.gift || "";
      person.gift = setupGift.value.trim();
      renderGiftAndAge();
      updateLink();
      saveDraft();
    });
  });

  // One chip per kind of person, plus "Other" for anything that is not in the list
  $("#setup-relations").append(
    ...[...Object.entries(RELATIONS), ["other", { label: "Other", emoji: "💗" }]].map(([key, { label, emoji }]) => {
      const chip = el("label", "chip");
      const radio = el("input");
      radio.type = "radio";
      radio.name = "relation";
      radio.value = key;
      chip.append(radio, el("span", "", `${emoji} ${label}`));
      return chip;
    })
  );
  for (let day = 1; day <= 31; day++) setupDay.append(el("option", "", day));
  for (let month = 1; month <= 12; month++) {
    const option = el("option", "", new Date(2000, month - 1, 1).toLocaleDateString(undefined, { month: "long" }));
    option.value = month;
    setupMonth.append(option);
  }

  // Puts the person's details into every part of the page that uses them
  function personalise() {
    renderHeading();
    renderLetter();
    renderGiftAndAge();
    $("#mem-name").textContent = person.name;
    if (typeof renderQuickRelBar === "function") renderQuickRelBar();
    tick();
  }

  // When the site runs on this computer (serve.py), the server tells us two things:
  // - its Wi-Fi address. Opened here as "localhost", the page's own address means
  //   nothing on a phone, so links made here use the Wi-Fi address instead.
  // - that it can keep photos, for when no Cloudinary account is set up. Photos kept
  //   there show for anyone opening a link on the same Wi-Fi.
  let wifiAddress = "";
  let computerStorage = false;
  fetch("/server-info")
    .then((response) => response.json())
    .then((info) => {
      if (location.hostname === "localhost" || location.hostname === "127.0.0.1") wifiAddress = info.address || "";
      computerStorage = info.photos === true;
      if (!setup.hidden) {
        renderPhotoList();
        renderSong();
        updateLink();
      }
    })
    .catch(() => {}); // not served by serve.py, e.g. once the site is online

  function updateLink() {
    const details = new URLSearchParams({ to: person.name, for: person.relation, on: `${person.day}-${person.month}` });
    if (person.openNow || isTodayBirthday(person.day, person.month)) details.set("open", "1");
    if (person.age) details.set("age", person.age);
    if (person.gift) details.set("gift", person.gift);
    if (person.song) details.set("song", person.song);
    if (person.voice) details.set("v", person.voice);
    // Keep uploaded photo IDs compact (ps=id1,id2,...) near the front of the hash so messaging apps never truncate them
    const sent = person.photos.filter((photo) => photo.id);
    if (sent.length) details.set("ps", sent.map((photo) => photo.id).join(","));
    // Captions line up with the photos by position, so send all of them or none
    if (sent.some((photo) => photo.caption)) {
      for (const photo of sent) details.append("c", photo.caption);
    }
    if (person.message) details.set("m", person.message);
    if (person.signature && person.signature !== CONFIG.signature) details.set("s", person.signature);
    const site = CONFIG.siteUrl
      ? CONFIG.siteUrl + (CONFIG.siteUrl.endsWith("/") ? "" : "/")
      : wifiAddress || location.origin + location.pathname;
    setupLink.value = `${site}#${details}`;

    const host = new URL(setupLink.value).hostname;
    const thisComputerOnly = !host || host === "localhost" || host === "127.0.0.1";
    const sameWifiOnly = host.startsWith("192.168.") || host.startsWith("10.") || host.startsWith("172.");
    $("#setup-note").textContent = thisComputerOnly
      ? "This link only opens on this computer."
      : sameWifiOnly
        ? "This link only opens on phones on the same Wi-Fi, while this computer is on."
        : `Send this link to ${person.name}. It opens on any phone.`;
    if (sent.length < person.photos.length || person.songSrc) {
      $("#setup-note").textContent += " ⚠️ Some of what you added is only on this device, so this link does not include it yet.";
    }
    const qrImg = $("#setup-qr-img");
    const qrPanel = $("#setup-qr-panel");
    if (qrImg && qrPanel && !qrPanel.hidden) {
      qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&data=${encodeURIComponent(setupLink.value)}`;
    }
  }

  // The message box shows the suggested letter for whoever it is for, until the
  // sender writes their own; from then on it is theirs and stays put
  const showSuggestedLetter = () => {
    setupMessage.value = suggestedLetter().join(NEWLINE + NEWLINE);
  };

  // Helper: check if a name is just a generic relation label (like "Bestie", "Friend", "Sister", etc.)
  const GENERIC_NAMES = new Set(Object.values(RELATIONS).map((r) => r.label.toLowerCase()));
  function isGenericRelationName(name) {
    const clean = String(name || "").trim().toLowerCase();
    return !clean || GENERIC_NAMES.has(clean);
  }

  // Sync creator URL hash if one is present so page refresh keeps the edited person instead of reverting to Bestie
  function syncCreatorUrlHash() {
    if (isSharedLink || !location.hash) return;
    const details = new URLSearchParams({ to: person.name, for: person.relation, on: `${person.day}-${person.month}`, edit: "1" });
    if (person.openNow || isTodayBirthday(person.day, person.month)) details.set("open", "1");
    if (person.age) details.set("age", person.age);
    if (person.gift) details.set("gift", person.gift);
    if (person.song) details.set("song", person.song);
    if (person.voice) details.set("v", person.voice);
    const sent = person.photos.filter((photo) => photo.id);
    if (sent.length) details.set("ps", sent.map((photo) => photo.id).join(","));
    if (sent.some((photo) => photo.caption)) {
      for (const photo of sent) details.append("c", photo.caption);
    }
    if (person.message) details.set("m", person.message);
    if (person.signature && person.signature !== CONFIG.signature) details.set("s", person.signature);
    history.replaceState(null, "", `#${details.toString()}`);
  }

  // Reads the form into `person` and redraws everything that mentions them
  function applySetup(event) {
    if (event && event.target === setupMessage) person.message = setupMessage.value.trim();
    person.signature = setupSignature.value.trim();
    messageReset.hidden = !person.message;

    const kind = setup.querySelector('input[name="relation"]:checked').value;
    setupOther.hidden = kind !== "other";

    const month = Number(setupMonth.value);
    let day = Number(setupDay.value);
    while (!validDate(day, month)) day--; // e.g. the 31st in a 30-day month
    setupDay.value = day;
    const dateChanged = day !== person.day || month !== person.month;

    const nextRelation = kind === "other" ? setupOther.value.trim().toLowerCase() : kind;
    const relationChanged = nextRelation !== person.relation;
    person.relation = nextRelation;

    const relLabel = Object.hasOwn(RELATIONS, nextRelation)
      ? RELATIONS[nextRelation].label
      : nextRelation
        ? nextRelation.charAt(0).toUpperCase() + nextRelation.slice(1)
        : "Friend";

    // If they switched relation (e.g. Bestie -> Sister) and haven't typed a personal name yet,
    // automatically update the name to the new relation label instead of staying stuck on "Bestie"
    if (relationChanged && isGenericRelationName(setupName.value)) {
      setupName.value = relLabel;
    }

    person.name = setupName.value.trim() || relLabel;
    person.day = day;
    person.month = month;
    if (setupOpenNow) {
      if (dateChanged) {
        // Automatically unlock if they picked today's date; lock for future countdown dates unless they check it
        setupOpenNow.checked = isTodayBirthday(day, month);
      }
      person.openNow = setupOpenNow.checked || isTodayBirthday(day, month);
    } else {
      person.openNow = isTodayBirthday(day, month);
    }
    if (setupAge) person.age = setupAge.value.replace(/\D/g, "").slice(0, 3);
    if (setupGift) person.gift = setupGift.value.trim().slice(0, 140);

    if (dateChanged) target = nextBirthday();
    personalise();
    if (!person.message && event && event.target !== setupMessage) showSuggestedLetter();
    updateLink();
    syncCreatorUrlHash();
    saveDraft();
  }

  /* Steps: who, message, photos and song, send. Next adds a history entry, so the
     phone's Back button steps back the same way the Back button does. */

  const steps = [...setup.querySelectorAll(".step")];
  let stepIndex = 0;

  function showStep(index) {
    stepIndex = index;
    steps.forEach((section, i) => (section.hidden = i !== index));
    $("#setup-step-count").textContent = `Step ${index + 1} of ${steps.length}`;
    $("#setup-title").textContent = steps[index].dataset.title;
    [...$("#setup-dots").children].forEach((dot, i) => dot.classList.toggle("on", i <= index));
    $("#setup-back").hidden = index === 0;
    $(".step-nav").classList.toggle("first", index === 0);
    $("#setup-next").textContent = index === steps.length - 1 ? "Done ✓" : "Next →";
    if (index === steps.length - 1) renderSummary();
    $("#setup-form").scrollTop = 0;
  }

  function goToStep(index) {
    history.pushState({ overlay: true, step: index }, "");
    showStep(index);
  }

  // A check-list of what the birthday person will get, on the last step
  function renderSummary() {
    const who = relation();
    const date = new Date(2000, person.month - 1, person.day).toLocaleDateString(undefined, { day: "numeric", month: "long" });
    const photos = person.photos.length;
    $("#setup-summary").replaceChildren(
      el("li", "", `🎂 ${person.name}${who.label ? `, your ${who.label.toLowerCase()}` : ""}${person.age ? ` (Turning ${person.age})` : ""}`),
      el("li", "", person.openNow || isTodayBirthday(person.day, person.month) ? `🔓 Opens immediately (${date})` : `📅 Opens at midnight on ${date}`),
      el("li", "", person.message ? "💌 Your own message" : "💌 The suggested message"),
      el("li", "", `🎁 Gift Voucher: ${currentGiftText()}`),
      el("li", "", photos ? `📸 ${photos} photo${photos > 1 ? "s" : ""}` : "📸 No photos (sample frames instead)"),
      el("li", "", songDraft && songDraft.state !== "failed" ? `🎵 ${songDraft.name}` : "🎵 The built-in birthday tune"),
      ...(person.voice || person.voiceSrc ? [el("li", "", "🎙️ Personal voice greeting attached")] : [])
    );
  }

  $("#setup-next").addEventListener("click", () => {
    if (stepIndex < steps.length - 1) goToStep(stepIndex + 1);
    else closeOverlay();
  });
  $("#setup-back").addEventListener("click", () => history.back());
  $("#setup-close").addEventListener("click", closeOverlay);

  // Puts the current details into the form's boxes
  function openSetupFields() {
    const listed = Object.hasOwn(RELATIONS, person.relation);
    setupName.value = person.name;
    setup.querySelector(`input[name="relation"][value="${listed ? person.relation : "other"}"]`).checked = true;
    setupOther.value = listed ? "" : person.relation;
    setupOther.hidden = listed;
    setupDay.value = person.day;
    setupMonth.value = person.month;
    if (setupOpenNow) setupOpenNow.checked = Boolean(person.openNow || isTodayBirthday(person.day, person.month));
    if (setupAge) setupAge.value = person.age;
    if (setupGift) setupGift.value = person.gift;
    if (person.message) setupMessage.value = person.message;
    else showSuggestedLetter();
    messageReset.hidden = !person.message;
    setupSignature.value = person.signature;
    renderPhotoList();
    renderSong();
    renderVoice();
    updateLink();
  }

  function openSetup() {
    showStep(0);
    openSetupFields();
    const opener = document.activeElement;
    openOverlay(setup, () => {
      stopSongPreview();
      opener.focus();
    });
  }

  /* Photos: picked from the phone or computer, shrunk, sent to Cloudinary, and then
     named in the link so the birthday person's browser can fetch them. */

  // Each row in the sheet: { id, caption, preview, state }, state being
  // "uploading", "done" or "failed". Only the "done" ones go into the link.
  const photoDrafts = [];
  const MAX_SIDE = 1600; // longest edge, in pixels, of what gets uploaded

  // Phone photos are several megabytes; redrawn smaller they upload in a moment
  async function shrink(file) {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return await new Promise((resolve) => canvas.toBlob((blob) => resolve(blob || file), "image/jpeg", 0.85));
    } catch {
      return file; // a format this browser cannot draw: send it as it is
    }
  }

  // Sends a photo or a song (kind "photo" or "song") to wherever this site keeps them,
  // and returns the name to put in the link: Cloudinary when it is set up, otherwise
  // the computer running the site ("~" names)
  async function uploadFile(file, kind, type = file.type) {
    if (!photoStorageReady()) {
      const response = await fetch(kind === "song" ? "/songs" : "/photos", { method: "POST", headers: { "Content-Type": type }, body: file });
      if (!response.ok) throw new Error(`The computer answered ${response.status}`);
      return `~${(await response.json()).id}`;
    }
    const { cloudName, uploadPreset } = CONFIG.photoStorage;
    const form = new FormData();
    form.append("file", file);
    form.append("upload_preset", uploadPreset);
    // Cloudinary keeps sound under "video"
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${kind === "song" ? "video" : "image"}/upload`, { method: "POST", body: form });
    if (!response.ok) throw new Error(`Cloudinary answered ${response.status}`);
    const answer = await response.json();
    return kind === "song" ? `${answer.public_id}.${answer.format}` : answer.public_id;
  }

  /* The surprise being made is saved on this device as it changes, and comes back
     when the page is opened again. */

  const DRAFT_KEY = "birthday-surprise-draft";

  function saveDraft() {
    if (isSharedLink) return;
    const draft = {
      name: person.name,
      relation: person.relation,
      day: person.day,
      month: person.month,
      openNow: Boolean(person.openNow),
      age: person.age,
      gift: person.gift,
      message: person.message,
      signature: person.signature,
      photos: photoDrafts.filter((d) => d.state === "done").map(({ id, caption }) => ({ id, caption })),
      song: songDraft && songDraft.state === "done" ? { id: songDraft.id, name: songDraft.name } : null,
      voice: voiceDraft && voiceDraft.state === "done" ? { id: voiceDraft.id } : null,
    };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Private browsing or storage turned off: it just is not remembered
    }
  }

  function loadDraft() {
    let draft;
    try {
      draft = JSON.parse(localStorage.getItem(DRAFT_KEY));
    } catch {
      return;
    }
    if (!draft || typeof draft !== "object") return;
    if (typeof draft.name === "string" && draft.name.trim().toLowerCase() === "priya") {
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {}
      return;
    }
    if (typeof draft.name === "string" && draft.name) person.name = draft.name.slice(0, 30);
    if (typeof draft.relation === "string") person.relation = draft.relation.slice(0, 20);
    if (validDate(draft.day, draft.month)) Object.assign(person, { day: draft.day, month: draft.month });
    person.openNow = typeof draft.openNow === "boolean" ? draft.openNow : isTodayBirthday(person.day, person.month);
    if (typeof draft.age === "string") person.age = draft.age.replace(/\D/g, "").slice(0, 3);
    if (typeof draft.gift === "string") person.gift = draft.gift.slice(0, 140);
    if (typeof draft.message === "string") person.message = draft.message.slice(0, 1500);
    if (typeof draft.signature === "string") {
      const cleanSig = draft.signature.trim();
      person.signature = cleanSig.toLowerCase() === "with love, amith" ? "" : cleanSig.slice(0, 60);
    }
    for (const photo of Array.isArray(draft.photos) ? draft.photos.slice(0, MAX_PHOTOS) : []) {
      if (typeof photo.id !== "string" || !photo.id) continue;
      if (!photo.id.startsWith("~") && !CONFIG.photoStorage.cloudName) continue;
      photoDrafts.push({ id: photo.id, caption: String(photo.caption || "").slice(0, 60), preview: photoAddress(photo.id, false), state: "done" });
    }
    if (draft.song && typeof draft.song.id === "string") {
      person.song = draft.song.id;
      songDraft = { name: String(draft.song.name || "Song"), id: draft.song.id, preview: songAddress(), state: "done" };
    }
    if (draft.voice && typeof draft.voice.id === "string") {
      person.voice = draft.voice.id;
      voiceDraft = { id: draft.voice.id, preview: voiceAddress(), state: "done" };
    }
    syncPhotos();
  }

  function startNewSurprise() {
    if (!confirm(`Start a new surprise? Everything entered for ${person.name} will be cleared from this page.`)) return;
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {}
    stopSongPreview();
    const now = new Date();
    Object.assign(person, {
      name: CONFIG.name,
      relation: CONFIG.relation,
      day: now.getDate(),
      month: now.getMonth() + 1,
      openNow: true,
      age: "",
      gift: "",
      message: "",
      signature: CONFIG.signature,
      song: "",
      songSrc: "",
      voice: "",
      voiceSrc: "",
    });
    photoDrafts.length = 0;
    songDraft = null;
    voiceDraft = null;
    musicChoice = "tune";
    target = nextBirthday();
    syncPhotos();
    personalise();
    // Back to the first step, with the form showing the fresh details. (history.go(0)
    // would reload the page, hence the check.)
    if (stepIndex) history.go(-stepIndex);
    openSetupFields();
    showStep(0);
  }

  // Copies the finished uploads into `person` and refreshes what depends on them
  function syncPhotos() {
    person.photos = photoDrafts
      .filter((draft) => draft.state === "done" || draft.state === "local")
      .map(({ id, caption, preview, state }) => ({ id, caption, src: state === "local" ? preview : "" }));
    renderGallery();
    updateLink();
    saveDraft();
  }

  function renderPhotoList() {
    $("#setup-photos").replaceChildren(
      ...photoDrafts.map((draft) => {
        const row = el("div", `photo-item ${draft.state}`);
        const thumb = el("img");
        thumb.src = draft.preview;
        thumb.alt = "";

        const caption = el("input");
        caption.type = "text";
        caption.maxLength = 60;
        caption.placeholder = draft.state === "failed" ? "Could not upload. Remove and try again" : "Caption (optional)";
        caption.disabled = draft.state === "failed";
        caption.value = draft.caption;
        caption.setAttribute("aria-label", "Caption");
        caption.addEventListener("input", () => {
          draft.caption = caption.value.trim();
          syncPhotos();
        });

        const remove = el("button", "", "✕");
        remove.type = "button";
        remove.setAttribute("aria-label", "Remove photo");
        remove.addEventListener("click", () => {
          photoDrafts.splice(photoDrafts.indexOf(draft), 1);
          URL.revokeObjectURL(draft.preview);
          renderPhotoList();
          syncPhotos();
        });

        row.append(thumb, caption, remove);
        return row;
      })
    );

    const full = photoDrafts.length >= MAX_PHOTOS;
    $("#setup-add").classList.toggle("off", full);
    $("#setup-files").disabled = full;
    $("#setup-photo-note").textContent = full
      ? `That is the most a link can carry (${MAX_PHOTOS}).`
      : photoStorageReady()
        ? `Up to ${MAX_PHOTOS} photos. Anyone with the link can see them.`
        : computerStorage
          ? `Up to ${MAX_PHOTOS} photos. They only show on the same Wi-Fi while this computer is on.`
          : `Up to ${MAX_PHOTOS} photos. ⚠️ They stay on this phone and won't be in the link.`;
  }

  $("#setup-files").addEventListener("change", async (event) => {
    const files = [...event.target.files].slice(0, MAX_PHOTOS - photoDrafts.length);
    event.target.value = ""; // so choosing the same photo again still counts as a change
    // Every chosen photo gets its row at once; they then upload one after another.
    // With no photo storage set up they are simply kept on this device.
    const upload = photoStorageReady() || computerStorage;
    const drafts = files.map((file) => ({ file, id: "", caption: "", preview: URL.createObjectURL(file), state: upload ? "uploading" : "local" }));
    photoDrafts.push(...drafts);
    renderPhotoList();
    if (!upload) return syncPhotos();
    for (const draft of drafts) {
      try {
        draft.id = await uploadFile(await shrink(draft.file), "photo");
        draft.state = "done";
      } catch {
        draft.state = "failed";
      }
      // Skipped if the row was removed while its photo was still on its way
      if (photoDrafts.includes(draft)) {
        renderPhotoList();
        syncPhotos();
      }
    }
  });

  if (setupTodayBtn) {
    setupTodayBtn.addEventListener("click", () => {
      buzz(10);
      const now = new Date();
      setupDay.value = now.getDate();
      setupMonth.value = now.getMonth() + 1;
      if (setupOpenNow) setupOpenNow.checked = true;
      person.openNow = true;
      applySetup();
    });
  }

  $("#setup-btn").addEventListener("click", openSetup);
  messageReset.addEventListener("click", () => {
    person.message = "";
    messageReset.hidden = true;
    showSuggestedLetter();
    renderLetter();
    updateLink();
    saveDraft();
  });
  $("#setup-new").addEventListener("click", startNewSurprise);
  $("#setup-form").addEventListener("input", applySetup);
  // Enter on the keyboard moves on a step, like Next
  $("#setup-form").addEventListener("submit", (event) => {
    event.preventDefault();
    $("#setup-next").click();
  });
  setup.addEventListener("click", (event) => {
    if (event.target === setup) closeOverlay();
  });

  $("#setup-copy").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    try {
      await navigator.clipboard.writeText(setupLink.value);
    } catch {
      // No clipboard access, e.g. the page is not on https yet: copy the older way
      setupLink.select();
      setupLink.setSelectionRange(0, setupLink.value.length); // Android only copies a selection made this way
      document.execCommand("copy");
      setupLink.blur();
    }
    button.textContent = "✅ Copied";
    setTimeout(() => (button.textContent = "📋 Copy link"), 1600);
  });

  $("#setup-preview").addEventListener("click", () => window.open(setupLink.value, "_blank", "noopener"));

  $("#setup-share").addEventListener("click", () => {
    const text = `${person.name}, I made something for you 🎂`;
    if (navigator.share) {
      // Rejects when the share sheet is closed without choosing anything; nothing to do then
      navigator.share({ text, url: setupLink.value }).catch(() => {});
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${setupLink.value}`)}`, "_blank", "noopener");
    }
  });

  const setupSmsBtn = $("#setup-sms");
  if (setupSmsBtn) {
    setupSmsBtn.addEventListener("click", () => {
      const text = `${person.name}, I made a birthday surprise for you! 🎂 Tap to open: ${setupLink.value}`;
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
      location.href = `sms:${isIOS ? "&" : "?"}body=${encodeURIComponent(text)}`;
    });
  }

  const setupEmailBtn = $("#setup-email");
  if (setupEmailBtn) {
    setupEmailBtn.addEventListener("click", () => {
      const subject = `A birthday surprise for you, ${person.name}! 🎂`;
      const sigLine = (person.signature || CONFIG.signature || "").trim();
      const body = `Hi ${person.name},\n\nI made a little interactive birthday surprise just for you! Tap the link below to open it:\n\n${setupLink.value}${sigLine ? `\n\n${sigLine}` : ""}`;
      location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }

  const setupQrToggle = $("#setup-qr-toggle");
  const setupQrPanel = $("#setup-qr-panel");
  const setupQrImg = $("#setup-qr-img");
  if (setupQrToggle && setupQrPanel && setupQrImg) {
    setupQrToggle.addEventListener("click", () => {
      const willShow = setupQrPanel.hidden;
      setupQrPanel.hidden = !willShow;
      if (willShow) {
        setupQrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&data=${encodeURIComponent(setupLink.value)}`;
      }
    });
  }

  /* Song: one audio file per surprise, played on "Play Music" instead of the default.
     It is stored the same way as the photos. */

  // Some phones give no type for a picked file; then the ending says what it is
  const SONG_TYPES = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", ogg: "audio/ogg", opus: "audio/ogg", wav: "audio/wav" };
  const LARGEST_SONG = 25 * 1024 * 1024;
  let songDraft = null; // { name, id, preview, state } once a song is chosen, like a photo row
  let musicChoice = "tune"; // "tune" for the built-in birthday tune, "phone" for a song of their own
  let songPreview = null; // the song playing inside the sheet, if any

  function stopSongPreview() {
    if (songPreview) songPreview.pause();
    songPreview = null;
    $("#setup-song-play").textContent = "▶";
  }

  // Copies the chosen song into `person` and refreshes the link
  function syncSong() {
    person.song = songDraft && songDraft.state === "done" ? songDraft.id : "";
    person.songSrc = songDraft && songDraft.state === "local" ? songDraft.preview : "";
    updateLink();
    saveDraft();
  }

  function renderSong() {
    if (songDraft) musicChoice = "phone";
    setup.querySelector(`input[name="music"][value="${musicChoice}"]`).checked = true;
    $("#setup-song-pick").hidden = musicChoice !== "phone";
    const row = $("#setup-song");
    row.hidden = !songDraft;
    $("#setup-song-add").hidden = Boolean(songDraft);
    if (songDraft) {
      row.className = `song-row ${songDraft.state}`;
      $("#setup-song-name").textContent =
        songDraft.state === "uploading" ? `${songDraft.name} (saving…)` : songDraft.state === "failed" ? `${songDraft.name} (could not save)` : songDraft.name;
    }
    $("#setup-song-note").textContent =
      musicChoice === "tune"
        ? "They'll hear the happy birthday tune when they tap 🎵 Play Music."
        : !songDraft
          ? "Look in Audio, Music, Downloads or WhatsApp Audio. Songs saved inside apps like Spotify can't be picked."
          : songDraft.state === "failed"
            ? "⚠️ This song couldn't be saved. Try an mp3 smaller than 25 MB."
            : songDraft.state === "local"
              ? "⚠️ This song stays on this phone. The link will play the birthday tune."
              : photoStorageReady()
                ? "✓ Saved. It plays when they tap 🎵 Play Music."
                : "✓ Saved. It only plays on the same Wi-Fi while this computer is on.";
  }

  $("#setup-song-file").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    event.target.value = ""; // so choosing the same file again still counts as a change
    if (!file) return;
    stopSongPreview();
    const upload = photoStorageReady() || computerStorage;
    const draft = { name: file.name, id: "", preview: URL.createObjectURL(file), state: upload ? "uploading" : "local" };
    songDraft = draft;
    renderSong();
    syncSong();
    if (!upload) return;
    try {
      if (file.size > LARGEST_SONG) throw new Error("Song too large");
      const type = file.type || SONG_TYPES[file.name.split(".").pop().toLowerCase()] || "";
      draft.id = await uploadFile(file, "song", type);
      draft.state = "done";
    } catch {
      draft.state = "failed";
    }
    // Skipped if the song was removed or replaced while it was still saving
    if (songDraft === draft) {
      renderSong();
      syncSong();
    }
  });

  $("#setup-song-play").addEventListener("click", () => {
    if (songPreview) return stopSongPreview();
    songPreview = new Audio(songDraft.preview);
    songPreview.addEventListener("ended", stopSongPreview);
    songPreview.play().catch(stopSongPreview);
    $("#setup-song-play").textContent = "⏸";
  });

  function removeSong() {
    if (!songDraft) return;
    stopSongPreview();
    URL.revokeObjectURL(songDraft.preview);
    songDraft = null;
    renderSong();
    syncSong();
  }

  $("#setup-song-remove").addEventListener("click", removeSong);

  // Choosing "a song from my phone" opens the phone's song picker straight away
  setup.querySelectorAll('input[name="music"]').forEach((radio) =>
    radio.addEventListener("change", () => {
      musicChoice = radio.value;
      if (musicChoice === "tune") removeSong();
      renderSong();
      if (musicChoice === "phone" && !songDraft) $("#setup-song-file").click();
    })
  );

  /* ---------- Voice Note Recorder (15s voice wish in Personalise) ---------- */

  let voiceDraft = null; // { id, preview, state }
  let voiceRecorder = null;
  let voiceStream = null;
  let voiceTimer = null;
  let voicePreviewAudio = null;

  function renderVoice() {
    const recBtn = $("#setup-voice-rec-btn");
    const row = $("#setup-voice-row");
    const nameEl = $("#setup-voice-name");
    const noteEl = $("#setup-voice-note");
    if (!recBtn || !row) return;
    row.hidden = !voiceDraft;
    recBtn.hidden = Boolean(voiceDraft);
    if (voiceDraft) {
      row.className = `song-row ${voiceDraft.state}`;
      nameEl.textContent =
        voiceDraft.state === "uploading"
          ? "Voice Wish (saving…)"
          : voiceDraft.state === "failed"
            ? "Voice Wish (could not save)"
            : "🎙️ Personal Voice Wish";
      noteEl.textContent =
        voiceDraft.state === "done"
          ? "✓ Saved! They'll see a '🔊 Hear My Voice Wish' button inside their birthday card."
          : voiceDraft.state === "local"
            ? "✓ Ready on this device."
            : "Saving your voice greeting…";
    } else {
      noteEl.textContent = "Record your own voice saying Happy Birthday so they can play it inside the card!";
    }
  }

  function syncVoice() {
    person.voice = voiceDraft && voiceDraft.state === "done" ? voiceDraft.id : "";
    person.voiceSrc = voiceDraft && (voiceDraft.state === "local" || voiceDraft.state === "done") ? voiceDraft.preview : "";
    renderGiftAndAge();
    updateLink();
    saveDraft();
  }

  const voiceRecBtn = $("#setup-voice-rec-btn");
  if (voiceRecBtn) {
    voiceRecBtn.addEventListener("click", async () => {
      if (voiceRecorder && voiceRecorder.state === "recording") {
        voiceRecorder.stop();
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
        $("#setup-voice-note").textContent = "⚠️ Voice recording requires microphone access (HTTPS or localhost).";
        return;
      }
      try {
        voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : MediaRecorder.isTypeSupported("audio/ogg;codecs=opus")
            ? "audio/ogg;codecs=opus"
            : "";
        voiceRecorder = mimeType ? new MediaRecorder(voiceStream, { mimeType }) : new MediaRecorder(voiceStream);
        const chunks = [];
        voiceRecorder.addEventListener("dataavailable", (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        });
        voiceRecorder.addEventListener("stop", async () => {
          clearTimeout(voiceTimer);
          if (voiceStream) {
            voiceStream.getTracks().forEach((t) => t.stop());
            voiceStream = null;
          }
          voiceRecBtn.textContent = "🎙️ Record 15s Voice Wish";
          if (!chunks.length) return;
          const blob = new Blob(chunks, { type: "audio/ogg" });
          const upload = photoStorageReady() || computerStorage;
          const draft = { id: "", preview: URL.createObjectURL(blob), state: upload ? "uploading" : "local" };
          voiceDraft = draft;
          renderVoice();
          syncVoice();
          if (!upload) return;
          try {
            draft.id = await uploadFile(blob, "song", "audio/ogg");
            draft.state = "done";
          } catch {
            draft.state = "local";
          }
          if (voiceDraft === draft) {
            renderVoice();
            syncVoice();
          }
        });
        voiceRecorder.start();
        buzz(15);
        voiceRecBtn.textContent = "⏹ Stop Recording (max 15s)…";
        voiceTimer = setTimeout(() => {
          if (voiceRecorder && voiceRecorder.state === "recording") voiceRecorder.stop();
        }, 15000);
      } catch {
        $("#setup-voice-note").textContent = "⚠️ Microphone permission was denied.";
      }
    });
  }

  const setupVoicePlay = $("#setup-voice-play");
  if (setupVoicePlay) {
    setupVoicePlay.addEventListener("click", () => {
      if (!voiceDraft) return;
      if (voicePreviewAudio && !voicePreviewAudio.paused) {
        voicePreviewAudio.pause();
        voicePreviewAudio = null;
        setupVoicePlay.textContent = "▶";
        return;
      }
      voicePreviewAudio = new Audio(voiceDraft.preview);
      setupVoicePlay.textContent = "⏸";
      voicePreviewAudio.addEventListener("ended", () => {
        setupVoicePlay.textContent = "▶";
        voicePreviewAudio = null;
      });
      voicePreviewAudio.play().catch(() => {
        setupVoicePlay.textContent = "▶";
        voicePreviewAudio = null;
      });
    });
  }

  const setupVoiceRemove = $("#setup-voice-remove");
  if (setupVoiceRemove) {
    setupVoiceRemove.addEventListener("click", () => {
      if (voicePreviewAudio) {
        voicePreviewAudio.pause();
        voicePreviewAudio = null;
      }
      if (voiceDraft) URL.revokeObjectURL(voiceDraft.preview);
      voiceDraft = null;
      renderVoice();
      syncVoice();
    });
  }

  /* ---------- Quick Relation Switcher on Front Page (Creator Only) ---------- */

  const quickRelBar = $("#quick-rel-bar");
  const quickRelPills = $("#quick-rel-pills");
  const QUICK_REL_KEYS = ["sister", "brother", "mom", "dad", "bestie", "friend", "girlfriend", "boyfriend"];

  function renderQuickRelBar() {
    if (!quickRelBar || !quickRelPills) return;
    quickRelBar.hidden = isSharedLink || !CONFIG.testButton;
    if (quickRelBar.hidden) return;
    quickRelPills.replaceChildren(
      ...QUICK_REL_KEYS.map((key) => {
        const info = RELATIONS[key];
        const btn = el("button", `mini-btn quick-rel-pill${person.relation === key ? " active" : ""}`, `${info.emoji} ${info.label}`);
        btn.type = "button";
        btn.addEventListener("click", () => {
          buzz(12);
          if (isGenericRelationName(person.name)) {
            person.name = info.label;
          }
          person.relation = key;
          personalise();
          updateLink();
          syncCreatorUrlHash();
          saveDraft();
          renderQuickRelBar();
        });
        return btn;
      })
    );
  }

  /* ---------- Start ---------- */

  $("#built-by").textContent = CONFIG.builtBy;
  // The sender's buttons are never shown on a link made for the birthday person
  $("#creator-tools").hidden = isSharedLink || !CONFIG.testButton;

  if (!hasHashDetails) {
    loadDraft();
    target = nextBirthday();
  }
  personalise();
  renderQuickRelBar();
  renderGallery();
  setInterval(tick, 250);
})();
