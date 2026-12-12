// ==========================================
// JAMOA STUDIO — FULL APP.JS (CLEAN & SAFE)
// ==========================================

function getGeminiApiKey() {
  let key = (localStorage.getItem("gemini_api_key") || "").trim();
  if (!key) {
    const entered = prompt("Gemini API kalitini kiriting (AIza...):");
    if (entered && entered.trim()) {
      key = entered.trim();
      localStorage.setItem("gemini_api_key", key);
    }
  }
  return key;
}

const OFFICE_TEAM = [
  {
    id: "developer",
    name: "Dasturchi",
    emblem: "💻",
    color: "#00f5ff",
    hairShade: "#0f172a",
    role: "Sayt, kod va dastur yaratish"
  },
  {
    id: "designer",
    name: "Dizayner",
    emblem: "🎨",
    color: "#ff2985",
    hairShade: "#581c87",
    role: "Rasm yaratish va tiniq dizayn"
  },
  {
    id: "scriptwriter",
    name: "Ssenarist",
    emblem: "✍️",
    color: "#fbbf24",
    hairShade: "#451a03",
    role: "AI video va post ssenariysi"
  },
  {
    id: "strategist",
    name: "Strateg",
    emblem: "🧭",
    color: "#10b981",
    hairShade: "#064e3b",
    role: "Loyiha rejasi va o'sish yo'li"
  },
  {
    id: "targetologist",
    name: "Targetolog",
    emblem: "🎯",
    color: "#8b5cf6",
    hairShade: "#1e1b4b",
    role: "Reklama va mijoz oqimi"
  }
];

const BASE_SKILLS = [
  {
    id: "sk-global-1",
    scope: "global",
    owner: "all",
    title: "Tabiiy va lo'nda muloqot",
    tags: ["salom", "qanday", "yordam", "tushuntir"],
    guide: "Qisqa, aniq va tabiiy gapir."
  },
  {
    id: "sk-dev-1",
    scope: "single",
    owner: "developer",
    title: "To'liq sayt va kod yaratuvchi",
    tags: ["sayt", "kod", "html", "css", "js", "dastur", "veb", "yarat"],
    guide: "So'ralgan mavzuda to'liq ishlaydigan, chiroyli HTML/CSS/JS kod tuz."
  },
  {
    id: "sk-des-1",
    scope: "single",
    owner: "designer",
    title: "Vizual va dizayn yo'nalishi",
    tags: ["rasm", "dizayn", "tiniq", "rang", "vizual", "logo"],
    guide: "Kontrast, kompozitsiya va yorug'lik bo'yicha aniq yechim ber."
  },
  {
    id: "sk-scr-1",
    scope: "single",
    owner: "scriptwriter",
    title: "Qisqa video ssenariy",
    tags: ["video", "ssenariy", "reels", "shorts", "rolik"],
    guide: "Kuchli boshlanish, asosiy qism va yakuniy chaqiriq bilan ssenariy yoz."
  }
];

const ADMIN_KEY = "2012";
let adminEnabled = sessionStorage.getItem("studio_admin_active") === "true";
let voiceOn = true;
let voiceSpeed = Number(localStorage.getItem("studio_voice_speed")) || 0.92;
let selectedTarget = "all";
let scopeFilter = "all";
let adminTapCount = 0;
let adminTapTimer = null;

let skillList = JSON.parse(localStorage.getItem("studio_skill_list")) || BASE_SKILLS;
skillList = skillList.filter((s) => s.owner !== "sales" && s.owner !== "analyst");

const DEFAULT_WELCOME = [
  {
    role: "assistant",
    sender: "⚡ JAMOA STUDIO",
    text: "Tayyorman! Yozgan xabarlaring saqlanadi, savol bersang javob beraman, sayt yoki kod so'rasang yozib beraman.",
    code: ""
  }
];

function loadSavedDialogue() {
  try {
    const raw = localStorage.getItem("studio_dialogue_log");
    if (!raw) return [...DEFAULT_WELCOME];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) return [...DEFAULT_WELCOME];
    return parsed.map((entry) => {
      if (
        entry.role === "assistant" &&
        typeof entry.text === "string" &&
        entry.text.startsWith("Xato chiqdi:")
      ) {
        return {
          ...entry,
          text: "Aloqa yangilandi. Davom etamiz — nima yordam kerak?"
        };
      }
      return entry;
    });
  } catch {
    return [...DEFAULT_WELCOME];
  }
}

let dialogueLog = loadSavedDialogue();

// DOM
const officeDesks = document.getElementById("officeDesks");
const hudStatusText = document.getElementById("hudStatusText");
const activeFocusPill = document.getElementById("activeFocusPill");
const conversationBox = document.getElementById("conversationBox");
const messageForm = document.getElementById("messageForm");
const recipientSelect = document.getElementById("recipientSelect");
const chatInput = document.getElementById("chatInput");

const voiceSwitchBtn = document.getElementById("voiceSwitchBtn");
const voiceSampleBtn = document.getElementById("voiceSampleBtn");
const speedSlider = document.getElementById("speedSlider");
const speedValueText = document.getElementById("speedValueText");

const adminFlag = document.getElementById("adminFlag");
const skillsTabBtn = document.getElementById("skillsTabBtn");
const adminSkillZone = document.getElementById("adminSkillZone");
const skillTypeSelect = document.getElementById("skillTypeSelect");
const agentPickerRow = document.getElementById("agentPickerRow");
const newSkillForm = document.getElementById("newSkillForm");
const skillsGridList = document.getElementById("skillsGridList");

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function saveDialogueLog() {
  try {
    localStorage.setItem("studio_dialogue_log", JSON.stringify(dialogueLog));
  } catch {
    // ignore
  }
}

// ==========================================
// OVOZ (TTS)
// ==========================================
function prepareTextForVoice(raw) {
  return raw
    .replace(/```[\s\S]*?```/g, " Kod tayyor. ")
    .replace(/[*#_`~>\[\]]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function speakResponse(text) {
  if (!voiceOn || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const clean = prepareTextForVoice(text);
  if (!clean) return;

  const speech = new SpeechSynthesisUtterance(clean);
  speech.rate = voiceSpeed;
  speech.pitch = 1.02;

  const voices = window.speechSynthesis.getVoices();
  const matched =
    voices.find((v) => v.lang.toLowerCase().includes("uz")) ||
    voices.find((v) => v.lang.toLowerCase().includes("ru")) ||
    voices.find((v) => v.lang.toLowerCase().includes("en"));

  if (matched) speech.voice = matched;
  window.speechSynthesis.speak(speech);
}

// ==========================================
// OFIS PERSONAJLARI
// ==========================================
function renderOfficeDesks() {
  if (!officeDesks) return;
  officeDesks.innerHTML = "";

  OFFICE_TEAM.forEach((member) => {
    const count = skillList.filter(
      (s) => s.scope === "global" || s.owner === member.id
    ).length;

    const unit = document.createElement("div");
    unit.className = "desk-unit";
    unit.id = `desk-${member.id}`;
    unit.style.setProperty("--unit-color", member.color);
    unit.style.setProperty("--hair-shade", member.hairShade);

    unit.innerHTML = `
      <div class="human-stage-rig">
        <span class="specialty-emblem">${member.emblem}</span>
        <div class="human-head">
          <span class="human-hair"></span>
          <div class="human-eyes">
            <span class="human-eye"></span>
            <span class="human-eye"></span>
          </div>
          <span class="human-mouth"></span>
        </div>
        <div class="human-torso">
          <span class="human-arm left"></span>
          <span class="human-arm right"></span>
        </div>
        <div class="mini-desk-bar"></div>
      </div>
      <div class="unit-title">${member.name}</div>
      <div class="unit-role">${member.role}</div>
      <div class="unit-skill-pill">${count} ta skill</div>
    `;

    unit.addEventListener("click", () => {
      selectTargetAgent(member.id);
      activateView("viewChat");
      if (chatInput) chatInput.focus();
    });

    officeDesks.appendChild(unit);
  });
}

function selectTargetAgent(agentId) {
  const valid = OFFICE_TEAM.some((m) => m.id === agentId);
  selectedTarget = valid ? agentId : "all";
  if (recipientSelect) recipientSelect.value = selectedTarget;

  if (!activeFocusPill) return;
  if (selectedTarget === "all") {
    activeFocusPill.textContent = "🌐 Umumiy Jamoa";
  } else {
    const found = OFFICE_TEAM.find((m) => m.id === selectedTarget);
    if (found) activeFocusPill.textContent = `${found.emblem} ${found.name}`;
  }
}

function animateTalkingUnit(agentId, statusText) {
  document.querySelectorAll(".desk-unit").forEach((el) => el.classList.remove("is-talking"));
  if (hudStatusText) hudStatusText.textContent = statusText;
  if (agentId && agentId !== "all") {
    const desk = document.getElementById(`desk-${agentId}`);
    if (desk) desk.classList.add("is-talking");
  }
}

// ==========================================
// TEZKOR AI MIYA + ZAXIRA JAVOB
// ==========================================
function findApplicableSkills(agentId, prompt) {
  const q = prompt.toLowerCase();
  return skillList.filter((sk) => {
    const fits = sk.scope === "global" || sk.owner === agentId;
    if (!fits) return false;
    return sk.tags.some((t) => q.includes(t.trim().toLowerCase()));
  });
}

function detectSpecialist(prompt) {
  const q = prompt.toLowerCase();
  if (
    q.includes("sayt") || q.includes("kod") || q.includes("html") || q.includes("css") ||
    q.includes("js") || q.includes("dastur") || q.includes("yarat") ||
    q.includes("do'kon") || q.includes("dokon") || q.includes("o'yin") || q.includes("oyin")
  ) {
    return OFFICE_TEAM.find((m) => m.id === "developer");
  }
  if (q.includes("rasm") || q.includes("dizayn") || q.includes("tiniq") || q.includes("logo")) {
    return OFFICE_TEAM.find((m) => m.id === "designer");
  }
  if (q.includes("video") || q.includes("ssenariy") || q.includes("reels") || q.includes("shorts")) {
    return OFFICE_TEAM.find((m) => m.id === "scriptwriter");
  }
  if (q.includes("reklama") || q.includes("target")) {
    return OFFICE_TEAM.find((m) => m.id === "targetologist");
  }
  if (q.includes("reja") || q.includes("strateg")) {
    return OFFICE_TEAM.find((m) => m.id === "strategist");
  }
  return null;
}

function buildFallbackReply(prompt, specialist) {
  const q = prompt.trim().toLowerCase();
  const who = specialist ? specialist.name : "Jamoa";

  if (q.includes("salom") || q.includes("assalom") || q.includes("qalay")) {
    return { text: `Salom! ${who} eshitadi — nima yordam beray?`, code: "" };
  }

  if (
    q.includes("sayt") || q.includes("kod") || q.includes("html") ||
    q.includes("do'kon") || q.includes("dokon") || q.includes("yarat")
  ) {
    const safeTitle = escapeHtml(prompt);
    return {
      text: `"${prompt}" uchun tayyor sahifa kodi:`,
      code: `<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8" />
  <title>${safeTitle}</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; padding: 24px; }
    .box { max-width: 680px; margin: 0 auto; background: #1e293b; padding: 20px; border-radius: 14px; }
    button { background: #38bdf8; color: #0f172a; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; }
  </style>
</head>
<body>
  <div class="box">
    <h1>${safeTitle}</h1>
    <p>Sahifa ishga tayyor.</p>
    <button onclick="this.textContent = 'Faollashtirildi'">Boshlash</button>
  </div>
</body>
</html>`
    };
  }

  return {
    text: `"${prompt}" bo'yicha qisqa fikr: API kalit kiritilmagan yoki tarmoq javob bermadi. Kalitni tekshirib qayta yozing.`,
    code: ""
  };
}

async function askRealBrain(prompt, specialist) {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return buildFallbackReply(prompt, specialist);
  }

  const activeSkills = specialist
    ? findApplicableSkills(specialist.id, prompt)
    : skillList.filter((s) => s.scope === "global");

  const skillsContext = activeSkills.length
    ? activeSkills.slice(0, 3).map((s) => `${s.title}: ${s.guide}`).join(" | ")
    : "Qisqa va tabiiy javob ber.";

  const roleText = specialist
    ? `${specialist.name} (${specialist.role})`
    : "JAMOA AI";

  const fullPrompt =
    `Sen ${roleText}. O'zbek tilida qisqa, tabiiy va aniq javob ber. ` +
    `Kod so'ralsa \`\`\`html ... \`\`\` ichida yoz. Skillar: ${skillsContext}\n\n` +
    `So'rov: ${prompt}`;

  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), 9000);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: fullPrompt }] }]
        })
      }
    );

    clearTimeout(timerId);

    if (!response.ok) {
      return buildFallbackReply(prompt, specialist);
    }

    const data = await response.json();
    const rawReply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawReply) {
      return buildFallbackReply(prompt, specialist);
    }

    const codeMatch = rawReply.match(/```(?:html|javascript|js|css)?\n([\s\S]*?)```/i);
    if (codeMatch) {
      return {
        text: rawReply.replace(/```[\s\S]*?```/g, "").trim() || "Mana tayyor kod:",
        code: codeMatch[1].trim()
      };
    }

    return { text: rawReply.trim(), code: "" };
  } catch {
    clearTimeout(timerId);
    return buildFallbackReply(prompt, specialist);
  }
}

function renderDialogue() {
  if (!conversationBox) return;
  conversationBox.innerHTML = "";
  dialogueLog.forEach((item) => {
    const card = document.createElement("div");
    card.className = `chat-entry ${item.role}`;

    if (item.role === "user") {
      card.textContent = item.text;
    } else {
      card.innerHTML = `
        <div class="entry-header">
          <span>${escapeHtml(item.sender)}</span>
          <button type="button" class="read-aloud-btn">🔊 Aytish</button>
        </div>
        <div>${escapeHtml(item.text)}</div>
        ${item.code ? `<pre class="code-box">${escapeHtml(item.code)}</pre>` : ""}
      `;

      card.querySelector(".read-aloud-btn").addEventListener("click", () => {
        speakResponse(item.text);
      });
    }

    conversationBox.appendChild(card);
  });

  conversationBox.scrollTop = conversationBox.scrollHeight;
  saveDialogueLog();
}

async function dispatchMessage(prompt) {
  dialogueLog.push({ role: "user", text: prompt });
  renderDialogue();

  const specialist =
    selectedTarget === "all"
      ? detectSpecialist(prompt)
      : OFFICE_TEAM.find((m) => m.id === selectedTarget);

  const senderLabel = specialist
    ? `${specialist.emblem} ${specialist.name}`
    : "⚡ JAMOA AI";

  animateTalkingUnit(
    specialist ? specialist.id : null,
    specialist ? `Holat: ${specialist.name} yozmoqda...` : "Holat: Javob tayyorlanmoqda..."
  );

  const reply = await askRealBrain(prompt, specialist);

  dialogueLog.push({
    role: "assistant",
    sender: senderLabel,
    text: reply.text,
    code: reply.code
  });

  renderDialogue();
  speakResponse(reply.