(() => {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const navToggle = document.querySelector("[data-nav-toggle]");
  const navLinks = document.querySelector("[data-nav-links]");

  function closeNav() {
    if (!navToggle || !navLinks) return;
    navToggle.setAttribute("aria-expanded", "false");
    navLinks.setAttribute("data-open", "false");
  }

  function toggleNav() {
    if (!navToggle || !navLinks) return;
    const expanded = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", expanded ? "false" : "true");
    navLinks.setAttribute("data-open", expanded ? "false" : "true");
  }

  navToggle?.addEventListener("click", toggleNav);

  document.addEventListener("click", (e) => {
    if (!navLinks || !navToggle) return;
    const target = e.target;
    if (!(target instanceof Node)) return;

    const clickedInside = navLinks.contains(target) || navToggle.contains(target);
    if (!clickedInside) closeNav();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeNav();
  });

  // Waitlist form: static-site friendly.
  // If a POST endpoint is configured (see waitlist-config.js), we submit via fetch.
  // Otherwise we fall back to mailto so the CTA remains usable.
  const form = document.getElementById("waitlist-form");
  const note = document.getElementById("form-note");

  if (form) {
    // Used for a basic time-to-submit spam check.
    const mountedAt = String(Date.now());
    form.dataset.mosfMountedAt = mountedAt;

    const startedAtInput = form.querySelector("input[name='startedAt']");
    if (startedAtInput instanceof HTMLInputElement) startedAtInput.value = mountedAt;
  }

  const waitlistEndpoint = (() => {
    const cfg = /** @type {any} */ (window).MOSF_WAITLIST;
    const endpoint = cfg && typeof cfg.endpoint === "string" ? cfg.endpoint.trim() : "";
    return endpoint;
  })();

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form) return;

    const formData = new FormData(form);
    const email = String(formData.get("email") || "").trim();
    const honeypot = String(formData.get("website") || "").trim();
    const startedAt = String(formData.get("startedAt") || "").trim();

    // Time-to-submit check: bots often submit immediately after DOM load.
    // We keep this gentle to avoid annoying real users.
    const mountedAt = Number(form.dataset.mosfMountedAt || "0");
    const elapsedMs = Number.isFinite(mountedAt) && mountedAt > 0 ? Date.now() - mountedAt : 0;
    const minSubmitMs = 1200;
    if (elapsedMs > 0 && elapsedMs < minSubmitMs) {
      if (note) note.textContent = "Quick check: please wait a second and try again.";
      return;
    }

    // Basic client-side cooldown (helps reduce accidental double submits + some bot spam).
    const cooldownMs = 10_000;
    const cooldownKey = "mosf_waitlist_last_submit_ts_v1";
    const lastTs = Number(localStorage.getItem(cooldownKey) || "0");
    if (Number.isFinite(lastTs) && lastTs > 0 && Date.now() - lastTs < cooldownMs) {
      if (note) note.textContent = "Please wait a moment and try again.";
      return;
    }

    if (!email) {
      if (note) note.textContent = "Please enter an email.";
      return;
    }

    // Honeypot: if filled, likely a bot. Pretend success without submitting.
    if (honeypot) {
      if (note) note.textContent = "You’re on the list!";
      localStorage.setItem(cooldownKey, String(Date.now()));
      form.reset();
      closeNav();
      return;
    }

    const submitBtn = form.querySelector("button[type='submit']");
    if (submitBtn instanceof HTMLButtonElement) submitBtn.disabled = true;

    if (waitlistEndpoint) {
      if (note) note.textContent = "Thanks! Adding you to the waitlist…";

      try {
        const res = await fetch(waitlistEndpoint, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            source: location.pathname || "(unknown)",
            page: document.title,
            ts: new Date().toISOString(),
            ua: navigator.userAgent,
            tookMs: elapsedMs,
            startedAt: startedAt || (mountedAt > 0 ? new Date(mountedAt).toISOString() : ""),
          }),
        });

        if (res.ok) {
          if (note) note.textContent = "You’re on the list! We’ll email updates soon.";
          localStorage.setItem(cooldownKey, String(Date.now()));
          form.reset();
        } else {
          let msg = "Signup failed. Please try again.";
          try {
            const data = await res.json();
            if (data && typeof data.error === "string" && data.error.trim()) msg = data.error.trim();
          } catch {
            // ignore JSON parse errors
          }
          if (note) note.textContent = msg;
        }
      } catch {
        if (note) note.textContent = "Network error. Please try again in a moment.";
      } finally {
        if (submitBtn instanceof HTMLButtonElement) submitBtn.disabled = false;
      }
    } else {
      if (note) note.textContent = "Waitlist not configured yet — opening email instead…";

      const subject = encodeURIComponent("My One Special Friend — Waitlist");
      const body = encodeURIComponent(
        `Hi! Please add me to the waitlist.\n\nEmail: ${email}\n\nI am interested in: (parent/teacher/developer/other)\n`
      );

      window.location.href = `mailto:hello@example.com?subject=${subject}&body=${body}`;
      if (submitBtn instanceof HTMLButtonElement) submitBtn.disabled = false;
    }

    // Close mobile nav if a user came from there.
    closeNav();
  });

  // --- How it works demo (client-side prototype) ---
  const storageKey = "mosf_demo_profile_v1";

  const comradeForm = document.getElementById("comrade-form");
  const comradeNote = document.getElementById("comrade-note");
  const previewName = document.getElementById("preview-name");
  const previewType = document.getElementById("preview-type");
  const previewWorld = document.getElementById("preview-world");
  const previewWorldName = document.getElementById("preview-world-name");
  const previewStyle = document.getElementById("preview-style");
  const previewRole = document.getElementById("preview-role");
  const previewCatch = document.getElementById("preview-catch");

  const chatName = document.getElementById("chat-name");
  const chatText = document.getElementById("chat-text");
  const lessonTitle = document.getElementById("lesson-title");

  const startLessonBtn = document.getElementById("start-lesson");
  const questionWrap = document.getElementById("question");
  const questionText = document.getElementById("question-text");
  const answerInput = document.getElementById("answer");
  const checkBtn = document.getElementById("check-answer");
  const hintBtn = document.getElementById("hint");
  const explainBtn = document.getElementById("explain");
  const newQBtn = document.getElementById("new-question");
  const resultEl = document.getElementById("result");
  const progressBar = document.getElementById("progress-bar");
  const starsEl = document.getElementById("stars");

  const topicButtons = Array.from(document.querySelectorAll("[data-topic]"));

  /** @typedef {{ comradeName: string; worldTheme: 'space'|'ocean'|'fantasy'; learningStyle: 'coach'|'explainer'|'cheer'; }} Profile */
  /** @typedef {'math'|'science'|'history'|'reading'} Topic */

  /** @typedef {'teacher'|'helper'|'playmate'} Role */

  /** @typedef {'robot'|'wizard'|'dragon'|'pokemon-like'|'custom'} CharacterType */

  /** @typedef {'funny'|'gentle'|'brave'|'curious'|'calm'|'energetic'} Trait */

  /** @typedef {{ comradeName: string; characterType: CharacterType; traits: Trait[]; catchphrase: string; worldName: string; worldTheme: 'space'|'ocean'|'fantasy'; learningStyle: 'coach'|'explainer'|'cheer'; role: Role; }} Profile */

  /** @type {Profile} */
  let profile = {
    comradeName: "My Friend",
    characterType: "robot",
    traits: ["curious"],
    catchphrase: "",
    worldName: "My World",
    worldTheme: "space",
    learningStyle: "coach",
    role: "teacher",
  };

  /** @type {Topic} */
  let topic = "math";

  let correctCount = 0;
  const goal = 5;
  let stars = 0;

  /** @type {{ id: string; prompt: string; answer: string; hint: string; explanation: string; }} */
  let currentQuestion = {
    id: "",
    prompt: "",
    answer: "",
    hint: "",
    explanation: "",
  };

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function worldLabel(value) {
    switch (value) {
      case "ocean":
        return "Underwater city";
      case "fantasy":
        return "Friendly fantasy village";
      case "space":
      default:
        return "Space station classroom";
    }
  }

  function typeLabel(value) {
    switch (value) {
      case "wizard":
        return "Curious wizard";
      case "dragon":
        return "Tiny dragon";
      case "pokemon-like":
        return "Pocket creature";
      case "custom":
        return "Custom";
      case "robot":
      default:
        return "Friendly robot";
    }
  }

  function styleLabel(value) {
    switch (value) {
      case "explainer":
        return "Explainer";
      case "cheer":
        return "Cheerleader";
      case "coach":
      default:
        return "Coach";
    }
  }

  function roleLabel(value) {
    switch (value) {
      case "helper":
        return "Helper";
      case "playmate":
        return "Playmate";
      case "teacher":
      default:
        return "Teacher";
    }
  }

  function traitPhrase(traits) {
    const t = Array.isArray(traits) ? traits : [];
    if (t.length === 0) return "";
    const nice = t.slice(0, 3).map((x) => String(x));
    if (nice.length === 1) return nice[0];
    if (nice.length === 2) return `${nice[0]} and ${nice[1]}`;
    return `${nice[0]}, ${nice[1]}, and ${nice[2]}`;
  }

  function bumpStars(amount) {
    stars = Math.max(0, stars + amount);
    if (starsEl) starsEl.textContent = String(stars);
  }

  function setChat(message) {
    if (chatName) chatName.textContent = profile.comradeName || "My Friend";
    if (chatText) chatText.textContent = message;
  }

  function updatePreview() {
    if (previewName) previewName.textContent = profile.comradeName || "My Friend";
    if (previewType) previewType.textContent = typeLabel(profile.characterType);
    if (previewWorld) previewWorld.textContent = worldLabel(profile.worldTheme);
    if (previewWorldName) previewWorldName.textContent = profile.worldName || "My World";
    if (previewStyle) previewStyle.textContent = styleLabel(profile.learningStyle);
    if (previewRole) previewRole.textContent = roleLabel(profile.role);
    if (previewCatch) previewCatch.textContent = profile.catchphrase ? `“${profile.catchphrase}”` : "(none)";
  }

  function saveProfile() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(profile));
    } catch {
      // Ignore storage errors (private mode / blocked).
    }
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;

      const comradeName = String(parsed.comradeName || "").trim();
      const worldName = String(parsed.worldName || "").trim();
      const catchphrase = String(parsed.catchphrase || "").trim();
      const worldTheme = parsed.worldTheme;
      const learningStyle = parsed.learningStyle;
      const role = parsed.role;
      const characterType = parsed.characterType;
      const traits = Array.isArray(parsed.traits) ? parsed.traits : [];

      if (comradeName) profile.comradeName = comradeName.slice(0, 24);
      if (worldName) profile.worldName = worldName.slice(0, 28);
      if (catchphrase) profile.catchphrase = catchphrase.slice(0, 40);
      if (worldTheme === "space" || worldTheme === "ocean" || worldTheme === "fantasy") profile.worldTheme = worldTheme;
      if (learningStyle === "coach" || learningStyle === "explainer" || learningStyle === "cheer")
        profile.learningStyle = learningStyle;

      if (role === "teacher" || role === "helper" || role === "playmate") profile.role = role;
      if (
        characterType === "robot" ||
        characterType === "wizard" ||
        characterType === "dragon" ||
        characterType === "pokemon-like" ||
        characterType === "custom"
      )
        profile.characterType = characterType;

      const cleanTraits = traits
        .map((x) => String(x))
        .filter((x) => ["funny", "gentle", "brave", "curious", "calm", "energetic"].includes(x))
        .slice(0, 3);
      if (cleanTraits.length) profile.traits = /** @type {Trait[]} */ (cleanTraits);
    } catch {
      // Ignore.
    }
  }

  function setProgress() {
    const pct = clamp((correctCount / goal) * 100, 0, 100);
    if (progressBar) progressBar.style.width = `${pct}%`;
  }

  function normalizeAnswer(s) {
    return String(s).trim().replace(/\s+/g, " ");
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function generateMathQuestion() {
    const op = Math.random() < 0.5 ? "+" : "-";
    let a = randInt(2, 20);
    let b = randInt(2, 20);
    if (op === "-" && b > a) {
      const t = a;
      a = b;
      b = t;
    }

    const answer = op === "+" ? a + b : a - b;
    const hint = op === "+" ? `Try counting up from ${a} by ${b}.` : `Think: what number plus ${b} equals ${a}?`;
    const explanation =
      op === "+"
        ? `${a} + ${b} means you add ${b} to ${a}. So ${a} + ${b} = ${answer}.`
        : `${a} - ${b} means take away ${b} from ${a}. So ${a} - ${b} = ${answer}.`;

    return {
      id: `math_${a}${op}${b}`,
      prompt: `What is ${a} ${op} ${b}?`,
      answer: String(answer),
      hint,
      explanation,
    };
  }

  function pickFrom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function generateScienceQuestion() {
    const questions = [
      {
        id: "sci_states",
        prompt: "Water can be solid, liquid, or gas. What do we call water as a gas?",
        answer: "water vapor",
        hint: "It’s what you see rising from hot water.",
        explanation: "When water becomes a gas, it’s called water vapor (steam is water vapor you can see).",
      },
      {
        id: "sci_gravity",
        prompt: "What force pulls objects down toward Earth?",
        answer: "gravity",
        hint: "It starts with a 'g'.",
        explanation: "Gravity is the force that pulls objects toward each other—Earth’s gravity pulls us down.",
      },
      {
        id: "sci_plants",
        prompt: "Plants make food using sunlight. What is this process called?",
        answer: "photosynthesis",
        hint: "Photo = light. Synthesis = making.",
        explanation: "Photosynthesis is how plants use sunlight, water, and carbon dioxide to make sugars (food).",
      },
    ];
    return pickFrom(questions);
  }

  function generateHistoryQuestion() {
    const questions = [
      {
        id: "hist_timeline",
        prompt: "A timeline helps you put events in _____. What word fits best?",
        answer: "order",
        hint: "First… then… next…",
        explanation: "Timelines show events in order, usually from earliest to latest.",
      },
      {
        id: "hist_sources",
        prompt: "A diary from long ago is an example of a primary _____.",
        answer: "source",
        hint: "It’s a direct piece of evidence.",
        explanation: "A primary source is something created at the time (like letters, diaries, photos).",
      },
      {
        id: "hist_map",
        prompt: "A map helps you understand places and where things are located. True or false?",
        answer: "true",
        hint: "Maps show locations.",
        explanation: "True. Maps show where places are and how they relate to each other.",
      },
    ];
    return pickFrom(questions);
  }

  function generateReadingQuestion() {
    const questions = [
      {
        id: "read_rhyme",
        prompt: "Which word rhymes with 'cat': hat, car, or cup?",
        answer: "hat",
        hint: "Rhyming words end with the same sound.",
        explanation: "'Cat' and 'hat' both end with the 'at' sound.",
      },
      {
        id: "read_mainidea",
        prompt: "Mini story: 'Mia packed her bag, put on her shoes, and ran to the bus stop.' Where is Mia going?",
        answer: "school",
        hint: "A bus stop + bag + shoes is a clue.",
        explanation: "Those details usually mean she is going to school.",
      },
      {
        id: "read_vocabulary",
        prompt: "What does 'gigantic' mean: very small or very big?",
        answer: "very big",
        hint: "Think of a giant.",
        explanation: "'Gigantic' means very big—like a giant.",
      },
    ];
    return pickFrom(questions);
  }

  function generateQuestion() {
    if (topic === "math") return generateMathQuestion();
    if (topic === "science") return generateScienceQuestion();
    if (topic === "history") return generateHistoryQuestion();
    return generateReadingQuestion();
  }

  function ensureLessonVisible() {
    if (questionWrap) questionWrap.hidden = false;
    if (resultEl) resultEl.textContent = "";
  }

  function setLessonTitle() {
    if (!lessonTitle) return;
    if (topic === "math") lessonTitle.textContent = "Math — Quick Practice";
    if (topic === "science") lessonTitle.textContent = "Science — Quick Facts";
    if (topic === "history") lessonTitle.textContent = "History — Thinking Skills";
    if (topic === "reading") lessonTitle.textContent = "Reading — Story Skills";
  }

  function setAnswerInputForTopic() {
    if (!answerInput || !(answerInput instanceof HTMLInputElement)) return;
    if (topic === "math") {
      answerInput.inputMode = "numeric";
      answerInput.placeholder = "Type a number";
    } else {
      answerInput.inputMode = "text";
      answerInput.placeholder = "Type your answer";
    }
  }

  function setRoleUI(role) {
    const buttons = Array.from(document.querySelectorAll("[data-role-live]"));
    buttons.forEach((b) => {
      const v = b.getAttribute("data-role-live");
      b.setAttribute("aria-pressed", v === role ? "true" : "false");
    });

    const builderButtons = Array.from(document.querySelectorAll("[data-role]"));
    builderButtons.forEach((b) => {
      const v = b.getAttribute("data-role");
      b.setAttribute("aria-pressed", v === role ? "true" : "false");
    });
  }

  function setRole(role) {
    profile.role = role;
    saveProfile();
    updatePreview();
    setRoleUI(role);

    const traits = traitPhrase(profile.traits);
    const vibe = traits ? `I’m ${traits}. ` : "";

    if (role === "teacher") {
      setChat(`${vibe}Teacher mode: I’ll explain clearly and check understanding.`);
    } else if (role === "helper") {
      setChat(`${vibe}Helper mode: I’ll give small hints so you solve it yourself.`);
    } else {
      setChat(`${vibe}Playmate mode: we’ll turn it into a mini-game. Earn stars!`);
    }
  }

  function startLesson() {
    correctCount = 0;
    setProgress();
    stars = 0;
    if (starsEl) starsEl.textContent = "0";

    const world = worldLabel(profile.worldTheme);
    const place = profile.worldName ? `${profile.worldName} (${world})` : world;
    const type = typeLabel(profile.characterType);
    const catchp = profile.catchphrase ? ` ${profile.catchphrase}` : "";

    const introBase = `Welcome to ${place}! I’m your ${type}.${catchp}`;
    const introStyle =
      profile.learningStyle === "coach"
        ? " I’ll ask guiding questions."
        : profile.learningStyle === "explainer"
          ? " I’ll explain with simple examples."
          : " I’ll cheer you on with quick hints.";

    const introRole =
      profile.role === "teacher"
        ? " Teacher mode on."
        : profile.role === "helper"
          ? " Helper mode on."
          : " Playmate mode on — earn stars!";

    setRoleUI(profile.role);
    setChat(introBase + introStyle + introRole);
    nextQuestion();
  }

  function nextQuestion() {
    ensureLessonVisible();
    setLessonTitle();
    setAnswerInputForTopic();

    currentQuestion = generateQuestion();
    if (questionText) questionText.textContent = currentQuestion.prompt;
    if (answerInput) {
      answerInput.value = "";
      answerInput.focus();
    }

    if (resultEl) resultEl.textContent = "";

    const world = profile.worldName ? profile.worldName : worldLabel(profile.worldTheme);
    const persona = typeLabel(profile.characterType);
    const traits = traitPhrase(profile.traits);
    const vibe = traits ? `${traits} ${persona}` : persona;

    if (profile.role === "teacher") {
      setChat(`Teacher mode: I’m your ${vibe}. We’ll learn inside ${world}—step by step.`);
    } else if (profile.role === "helper") {
      setChat(`Helper mode: I’m your ${vibe}. Try first—then I’ll give tiny hints in ${world}.`);
    } else {
      setChat(`Playmate mode: I’m your ${vibe}. Beat the challenge in ${world} and earn stars!`);
    }
  }

  function checkAnswer() {
    if (!resultEl) return;
    const typed = normalizeAnswer(answerInput?.value || "");
    const expected = normalizeAnswer(currentQuestion.answer);

    if (!typed) {
      resultEl.textContent = "Type an answer first.";
      return;
    }

    const correct = typed.toLowerCase() === expected.toLowerCase();

    if (!correct) {
      if (profile.role === "teacher") {
        resultEl.textContent = "Not quite yet. Let’s reason it out—try Hint or Explain.";
        setChat("Teacher tip: what’s the first step you can do?");
      } else if (profile.role === "helper") {
        resultEl.textContent = "Close! Want a small hint?";
        setChat("Helper tip: break it into one tiny step.");
      } else {
        resultEl.textContent = "Oof! Try again — you can still win stars.";
        setChat("Playmate mode: try Hint, then take another shot!");
      }
      return;
    }

    correctCount += 1;
    setProgress();

    if (profile.role === "playmate") bumpStars(2);
    else bumpStars(1);

    const done = correctCount >= goal;
    resultEl.textContent = done
      ? `Correct! You finished ${goal}/${goal}. Great job!`
      : `Correct! Progress: ${correctCount}/${goal}.`;

    if (done) {
      setChat(
        profile.role === "playmate"
          ? `Level complete! You earned stars and helped your world grow. Want more practice?`
          : `Lesson complete! Want to practice a bit more?`
      );
    } else {
      setChat(profile.role === "teacher" ? "Correct. Next one!" : profile.role === "helper" ? "Nice! Another?" : "Yes! Next challenge! ");
    }
  }

  function showHint() {
    if (!resultEl) return;
    resultEl.textContent = `Hint: ${currentQuestion.hint}`;
    if (profile.role === "teacher") setChat("Use the hint, then try again.");
    else if (profile.role === "helper") setChat("Small hint delivered. You solve it! ");
    else {
      setChat("Power-up hint! Now win the stars. ");
      bumpStars(0);
    }
  }

  function showExplain() {
    if (!resultEl) return;
    resultEl.textContent = currentQuestion.explanation;
    if (profile.role === "teacher") setChat("Explanation done. Now try it again.");
    else if (profile.role === "helper") setChat("Try again—if you get stuck, I’ll nudge you.");
    else setChat("Mini-lesson unlocked! Now try again. ");
  }

  function setTopic(newTopic) {
    topic = newTopic;
    setLessonTitle();
    setAnswerInputForTopic();
    topicButtons.forEach((btn) => {
      const t = btn.getAttribute("data-topic");
      btn.setAttribute("aria-selected", t === newTopic ? "true" : "false");
    });

    if (questionWrap && !questionWrap.hidden) {
      nextQuestion();
    } else {
      setChat("Set your companion, then start a question!");
    }
  }

  // Init
  loadProfile();
  updatePreview();
  setRoleUI(profile.role);

  // Populate form if present
  if (comradeForm) {
    const nameEl = document.getElementById("comradeName");
    const typeEl = document.getElementById("characterType");
    const worldNameEl = document.getElementById("worldName");
    const worldEl = document.getElementById("worldTheme");
    const styleEl = document.getElementById("learningStyle");
    const catchEl = document.getElementById("catchphrase");

    if (nameEl && nameEl instanceof HTMLInputElement) nameEl.value = profile.comradeName;
    if (typeEl && typeEl instanceof HTMLSelectElement) typeEl.value = profile.characterType;
    if (worldNameEl && worldNameEl instanceof HTMLInputElement) worldNameEl.value = profile.worldName;
    if (worldEl && worldEl instanceof HTMLSelectElement) worldEl.value = profile.worldTheme;
    if (styleEl && styleEl instanceof HTMLSelectElement) styleEl.value = profile.learningStyle;
    if (catchEl && catchEl instanceof HTMLInputElement) catchEl.value = profile.catchphrase;

    // Traits checkboxes
    const traitBoxes = Array.from(comradeForm.querySelectorAll("input[name='trait']"));
    traitBoxes.forEach((box) => {
      if (box instanceof HTMLInputElement) box.checked = profile.traits.includes(/** @type {any} */ (box.value));
    });

    comradeForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const nameVal = nameEl instanceof HTMLInputElement ? nameEl.value : "";
      const typeVal = typeEl instanceof HTMLSelectElement ? typeEl.value : "robot";
      const worldNameVal = worldNameEl instanceof HTMLInputElement ? worldNameEl.value : "";
      const worldVal = worldEl instanceof HTMLSelectElement ? worldEl.value : "space";
      const styleVal = styleEl instanceof HTMLSelectElement ? styleEl.value : "coach";
      const catchVal = catchEl instanceof HTMLInputElement ? catchEl.value : "";

      const pickedTraits = traitBoxes
        .filter((b) => b instanceof HTMLInputElement && b.checked)
        .map((b) => (b instanceof HTMLInputElement ? String(b.value) : ""))
        .filter((x) => ["funny", "gentle", "brave", "curious", "calm", "energetic"].includes(x))
        .slice(0, 3);

      const cleanedName = String(nameVal || "").trim().slice(0, 24);
      if (!cleanedName) {
        if (comradeNote) comradeNote.textContent = "Please choose a name.";
        return;
      }

      const cleanedWorldName = String(worldNameVal || "").trim().slice(0, 28);
      if (!cleanedWorldName) {
        if (comradeNote) comradeNote.textContent = "Please choose a world name.";
        return;
      }

      profile.comradeName = cleanedName;
      profile.worldName = cleanedWorldName;
      profile.catchphrase = String(catchVal || "").trim().slice(0, 40);
      if (
        typeVal === "robot" ||
        typeVal === "wizard" ||
        typeVal === "dragon" ||
        typeVal === "pokemon-like" ||
        typeVal === "custom"
      )
        profile.characterType = typeVal;
      if (worldVal === "space" || worldVal === "ocean" || worldVal === "fantasy") profile.worldTheme = worldVal;
      if (styleVal === "coach" || styleVal === "explainer" || styleVal === "cheer") profile.learningStyle = styleVal;
      profile.traits = pickedTraits.length ? /** @type {Trait[]} */ (pickedTraits) : [];

      saveProfile();
      updatePreview();
      if (comradeNote) comradeNote.textContent = "Saved! Now start a lesson.";
      setChat("Awesome—ready when you are.");
    });
  }

  // Role controls (builder + live lesson)
  const roleButtons = Array.from(document.querySelectorAll("[data-role]"));
  roleButtons.forEach((b) => {
    b.addEventListener("click", () => {
      const r = b.getAttribute("data-role");
      if (r === "teacher" || r === "helper" || r === "playmate") setRole(r);
    });
  });

  const roleButtonsLive = Array.from(document.querySelectorAll("[data-role-live]"));
  roleButtonsLive.forEach((b) => {
    b.addEventListener("click", () => {
      const r = b.getAttribute("data-role-live");
      if (r === "teacher" || r === "helper" || r === "playmate") setRole(r);
    });
  });

  topicButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.getAttribute("data-topic");
      if (t === "math" || t === "science" || t === "history" || t === "reading") setTopic(t);
    });
  });

  // Story teacher presets
  const presets = {
    "dragon-math": {
      comradeName: "Ember",
      characterType: "dragon",
      traits: ["brave", "funny", "energetic"],
      catchphrase: "Let’s quest!",
      worldName: "Dragon Valley",
      worldTheme: "fantasy",
      learningStyle: "coach",
      role: "playmate",
      topic: "math",
    },
    "pirate-history": {
      comradeName: "Captain Patch",
      characterType: "custom",
      traits: ["funny", "brave", "curious"],
      catchphrase: "Ahoy, matey!",
      worldName: "Treasure Tide",
      worldTheme: "ocean",
      learningStyle: "explainer",
      role: "teacher",
      topic: "history",
    },
    "cat-reading": {
      comradeName: "Whisker",
      characterType: "custom",
      traits: ["gentle", "curious", "calm"],
      catchphrase: "Purr-fect reading time.",
      worldName: "Spellbook Library",
      worldTheme: "fantasy",
      learningStyle: "cheer",
      role: "helper",
      topic: "reading",
    },
    "robot-science": {
      comradeName: "Unit Nova",
      characterType: "robot",
      traits: ["curious", "calm"],
      catchphrase: "Initiating discovery!",
      worldName: "Orbit Lab",
      worldTheme: "space",
      learningStyle: "explainer",
      role: "teacher",
      topic: "science",
    },
  };

  function applyPreset(id) {
    const p = presets[id];
    if (!p) return;

    profile.comradeName = p.comradeName;
    profile.characterType = p.characterType;
    profile.traits = p.traits;
    profile.catchphrase = p.catchphrase;
    profile.worldName = p.worldName;
    profile.worldTheme = p.worldTheme;
    profile.learningStyle = p.learningStyle;
    profile.role = p.role;

    saveProfile();
    updatePreview();
    setRoleUI(profile.role);
    setTopic(p.topic);

    // Push values into the form if present
    if (comradeForm) {
      const nameEl = document.getElementById("comradeName");
      const typeEl = document.getElementById("characterType");
      const worldNameEl = document.getElementById("worldName");
      const worldEl = document.getElementById("worldTheme");
      const styleEl = document.getElementById("learningStyle");
      const catchEl = document.getElementById("catchphrase");

      if (nameEl instanceof HTMLInputElement) nameEl.value = profile.comradeName;
      if (typeEl instanceof HTMLSelectElement) typeEl.value = profile.characterType;
      if (worldNameEl instanceof HTMLInputElement) worldNameEl.value = profile.worldName;
      if (worldEl instanceof HTMLSelectElement) worldEl.value = profile.worldTheme;
      if (styleEl instanceof HTMLSelectElement) styleEl.value = profile.learningStyle;
      if (catchEl instanceof HTMLInputElement) catchEl.value = profile.catchphrase;

      const traitBoxes = Array.from(comradeForm.querySelectorAll("input[name='trait']"));
      traitBoxes.forEach((box) => {
        if (box instanceof HTMLInputElement) box.checked = profile.traits.includes(/** @type {any} */ (box.value));
      });
    }

    if (comradeNote) comradeNote.textContent = "Preset applied! Start the lesson below.";

    const place = `${profile.worldName} (${worldLabel(profile.worldTheme)})`;
    setChat(`${profile.comradeName}: Welcome to ${place}. ${profile.catchphrase || ""}`.trim());
  }

  const presetButtons = Array.from(document.querySelectorAll("[data-preset]"));
  presetButtons.forEach((b) => {
    b.addEventListener("click", () => {
      const id = b.getAttribute("data-preset") || "";
      applyPreset(id);
    });
  });

  startLessonBtn?.addEventListener("click", startLesson);
  newQBtn?.addEventListener("click", nextQuestion);
  hintBtn?.addEventListener("click", showHint);
  explainBtn?.addEventListener("click", showExplain);
  checkBtn?.addEventListener("click", checkAnswer);
  answerInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      checkAnswer();
    }
  });
})();
