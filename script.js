const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, root = document) => root.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ───────── 서버 상태 (Uptime Kuma) ───────── */
// Uptime Kuma 공개 주소 (예: "https://status.example.org"). 비워 두면 상태 줄을 숨깁니다.
const KUMA_URL = "";
const KUMA_SLUG = "main";
const KUMA_MONITOR_ID = "2";
const LABELS = { 0: "서버 오프라인", 1: "서버 온라인", 2: "서버 확인 중", 3: "서버 점검 중" };
const statusEl = document.getElementById("status");
let statusText = "동아리방에서 상시 가동 중";

function renderStatus(state, text) {
  statusEl.className = "status mono " + state;
  statusEl.querySelector(".status-text").textContent = text;
  statusText = text;
}

async function updateStatus() {
  try {
    const res = await fetch(KUMA_URL + "/api/status-page/heartbeat/" + KUMA_SLUG, { cache: "no-store" });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    const beats = data.heartbeatList[KUMA_MONITOR_ID] || [];
    const last = beats[beats.length - 1];
    if (!last) throw new Error("no heartbeat");
    const uptime = data.uptimeList[KUMA_MONITOR_ID + "_24"];
    let text = LABELS[last.status] || LABELS[0];
    if (typeof uptime === "number") text += " · 24시간 가동률 " + (uptime * 100).toFixed(1) + "%";
    renderStatus(last.status === 1 ? "on" : last.status === 0 ? "off" : "", text);
  } catch (e) {
    renderStatus("off", "서버 오프라인");
  }
}

if (statusEl && !KUMA_URL) statusEl.hidden = true;
if (statusEl && KUMA_URL) {
  updateStatus();
  setInterval(updateStatus, 60000);
}

/* ───────── 모바일 네비게이션 ───────── */
const toggle = $(".nav-toggle");
const nav = $(".nav");
if (toggle && nav) {
  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    nav.classList.toggle("open", open);
  };
  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
}

/* ───────── 스크롤 등장 ───────── */
if (!reduceMotion && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".sec-intro, .fig-hw, .fig-row > *, .feature, .proj-feature, .proj, .study li, .photos, .join-inner")
    .forEach((el) => {
      const sib = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
      if (el.matches(".fig-row > *, .proj, .study li")) el.style.transitionDelay = (sib % 3) * 70 + "ms";
      el.classList.add("reveal");
      io.observe(el);
    });
}

/* ───────── 응답 시간 (푸터) ───────── */
const nav0 = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
const ttfb = nav0 && nav0.responseStart > 0 ? Math.max(1, Math.round(nav0.responseStart - nav0.requestStart)) : null;
const served = $("#served");
if (served && ttfb) served.textContent = `동아리방 서버에서 서빙됨 · 첫 응답 ${ttfb} ms`;

/* ───────── 히어로 터미널 ───────── */
const termBody = $("#term-body");
const termForm = $("#term-form");
const termInput = $("#term-cmd");

const ART = [
  ".------------.",
  "| ========== |",
  "| ========== |",
  "| .--------. |",
  "| |::::::::| |",
  "| |::::::::| |",
  "| |::::::::| |",
  "| '--------' |",
  "| o        * |",
  "'------------'",
  "  ||      ||  ",
].join("\n");

const NEO = [
  ["", "<span class='t-ok'>guest</span>@<span class='t-ok'>gnuvil</span>"],
  ["", "<span class='t-dim'>────────────────</span>"],
  ["Host", "Lenovo System x3500 M4"],
  ["CPU", "2× Xeon E5-2680 v2"],
  ["Threads", "20C / 40T"],
  ["GPU", "Tesla V100 16GB HBM2"],
  ["Memory", "32GB DDR3 ECC"],
  ["Disk", "5TB SAS (raw)"],
  ["Net", "1 GbE"],
  ["Virt", "Proxmox VE · Docker"],
  ["AI", "LLM · Image · 2D→3D"],
];

function neofetchHTML() {
  const info = NEO.map(([k, v]) => (k ? `<span class="k">${k}</span>${v}` : v)).join("\n");
  const sw = ["#1c1c20", "#f07178", "#3ddc84", "#e8b04b", "#82aaff", "#c792ea", "#89ddff", "#ededef"]
    .map((c) => `<i style="background:${c}"></i>`).join("");
  return `<div class="neo"><pre class="neo-art">${ART}</pre><div><pre class="neo-info">${info}</pre><div class="swatches">${sw}</div></div></div>`;
}

function out(html, cls) {
  const p = document.createElement("pre");
  if (cls) p.className = cls;
  p.innerHTML = html;
  termBody.appendChild(p);
  termBody.scrollTop = termBody.scrollHeight;
  return p;
}

function go(id) {
  const el = document.getElementById(id);
  if (el) setTimeout(() => el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }), 450);
}

const SECTIONS = { infra: "infra", ai: "ai", projects: "projects", study: "study", room: "room", join: "join", "~": "top", "/": "top", "..": "top" };

const COMMANDS = {
  help: () => out(
    [
      ["neofetch", "서버 사양 보기"],
      ["whoami", "나는 누구?"],
      ["ls", "둘러볼 곳"],
      ["cd <곳>", "그 섹션으로 이동 (infra, ai, projects, study)"],
      ["nvidia-smi", "GPU 확인"],
      ["uptime", "서버 상태"],
      ["join", "가입하기"],
      ["clear", "화면 지우기"],
    ].map(([c, d]) => `  <span class="t-key">${c.padEnd(11)}</span>${d}`).join("\n")
  ),
  neofetch: () => out(neofetchHTML()),
  whoami: () => out("guest  <span class='t-dim'>(아직은요. join 을 입력해 보세요)</span>"),
  ls: () => out("<span class='t-key'>infra/  ai/  projects/  study/  room/</span>  join.txt"),
  pwd: () => out("/home/guest"),
  cd: (arg) => {
    const id = SECTIONS[(arg || "~").replace(/\/$/, "")];
    if (!id) return out(`cd: ${esc(arg)}: 그런 디렉터리가 없습니다`, "t-err");
    out(`<span class='t-dim'>→ ${id === "top" ? "처음으로" : id + "/ 로 이동"}</span>`);
    go(id);
  },
  cat: (arg) => {
    if (arg === "join.txt") return out("대상  관심 있는 누구나\n기간  상시 모집\n방법  contact@gnuvil.org");
    out(`cat: ${esc(arg || "")}: 그런 파일이 없습니다`, "t-err");
  },
  "nvidia-smi": () => out(
    "+------------------------------------------+\n" +
    "| GPU  Name                     Memory     |\n" +
    "|   0  <span class='t-ok'>Tesla V100-PCIE-16GB</span>     16384MiB   |\n" +
    "+------------------------------------------+\n" +
    "<span class='t-dim'>사용 현황은 부원 포털의 GPU 작업 큐에서 볼 수 있어요.</span>"
  ),
  uptime: () => out(`<span class='t-ok'>●</span> ${esc(statusText)}`),
  ping: () => out(ttfb ? `PONG — 동아리방 서버가 응답했습니다 <span class='t-dim'>(첫 응답 ${ttfb} ms)</span>` : "PONG"),
  join: () => {
    out("usermod: guest 를 gnuvil 그룹에 추가하려면 승인이 필요합니다.", "t-warn");
    out("<span class='t-dim'>→ 가입 안내로 이동</span>");
    go("join");
  },
  sudo: () => {
    out("[sudo] guest 의 암호: ");
    out("guest 은(는) sudoers 파일에 없습니다. 이 사건은 동아리 회장에게 보고됩니다.", "t-err");
    out("<span class='t-dim'>(농담이에요. join 이 더 빠릅니다.)</span>");
  },
  rm: (arg) => out(/-rf?\s*\/?/.test(arg || "") ? "rm: 아니요. 이 서버는 소중합니다." : "rm: 권한이 없습니다", "t-err"),
  ssh: () => out("ssh: 부원 VPN 안에서만 열려 있어요.", "t-warn"),
  exit: () => out("로그아웃은 없습니다. 가입만 있을 뿐."),
  date: () => out(new Date().toLocaleString("ko-KR")),
  echo: (arg) => out(esc(arg || "")),
  clear: () => { termBody.innerHTML = ""; },
};
COMMANDS.logout = COMMANDS.exit;
COMMANDS.dir = COMMANDS.ls;
COMMANDS["안녕"] = COMMANDS.hello = COMMANDS.hi = () => out("안녕하세요. 그누빌 서버입니다.");

const cmdHist = [];
let hIdx = 0;

function runCommand(line) {
  const raw = line.trim();
  out(esc(raw), "t-cmd");
  if (!raw) return;
  cmdHist.push(raw);
  hIdx = cmdHist.length;
  const [cmd, ...rest] = raw.split(/\s+/);
  const fn = COMMANDS[cmd.toLowerCase()];
  if (fn) fn(rest.join(" "));
  else {
    out(`bash: ${esc(cmd)}: command not found`, "t-err");
    out("<span class='t-dim'>help 를 입력해 보세요</span>");
  }
}

if (termBody && termForm) {
  termForm.addEventListener("submit", (e) => {
    e.preventDefault();
    runCommand(termInput.value);
    termInput.value = "";
  });
  termInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && hIdx > 0) { termInput.value = cmdHist[--hIdx]; e.preventDefault(); }
    if (e.key === "ArrowDown") { hIdx = Math.min(cmdHist.length, hIdx + 1); termInput.value = cmdHist[hIdx] || ""; e.preventDefault(); }
  });
  $("#term").addEventListener("click", () => { if (!getSelection().toString()) termInput.focus({ preventScroll: true }); });

  (async () => {
    const line = out("", "t-cmd");
    if (!reduceMotion) {
      await sleep(500);
      for (const ch of "neofetch") { line.textContent += ch; await sleep(70 + Math.random() * 60); }
      await sleep(250);
    } else line.textContent = "neofetch";
    COMMANDS.neofetch();
    out("<span class='t-dim'>help 를 입력하면 쓸 수 있는 명령이 나와요.</span>");
  })();
}

/* ───────── 실제 결과물 채우기 (assets/showcase.json) ───────── */
// 결과물 파일과 설명은 assets/showcase.json 에 적습니다. 비어 있는 칸은 "자리" 표시로 남습니다.
function fillImage(slot, src, alt, caption) {
  if (!slot || !src) return;
  slot.classList.add("filled");
  slot.innerHTML = `<img src="${esc(src)}" alt="${esc(alt || "")}" loading="lazy">` + (caption ? `<span class="cap">${esc(caption)}</span>` : "");
  if (caption) slot.tabIndex = 0;
}

// 영상: 화면에 보일 때만 재생. 누르면 멈추고, 멈춘 영상은 다시 보여도 저절로 켜지지 않는다.
// "움직임 줄이기" 설정이면 처음부터 멈춘 채로 둔다.
const PLAY_ICON = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1.2v9.6L10.6 6z"/></svg>';
const PAUSE_ICON = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1h3v10H2zM7 1h3v10H7z"/></svg>';
function fillVideo(slot, v) {
  if (!slot || !v || !v.src) return;
  slot.classList.add("filled");
  slot.innerHTML = `<video muted loop playsinline preload="none" ${v.poster ? `poster="${esc(v.poster)}"` : ""} aria-label="${esc(v.alt || "")}"><source src="${esc(v.src)}" type="video/mp4"></video><button type="button" class="vt-toggle"></button>`;
  const video = slot.querySelector("video");
  const btn = slot.querySelector(".vt-toggle");
  let userPaused = reduceMotion;
  const sync = () => {
    btn.innerHTML = video.paused ? PLAY_ICON : PAUSE_ICON;
    btn.setAttribute("aria-label", video.paused ? "영상 재생" : "영상 일시정지");
    slot.classList.toggle("user-paused", video.paused && userPaused);
  };
  const toggle = () => {
    userPaused = !video.paused;
    if (userPaused) video.pause(); else video.play().catch(() => {});
    sync();
  };
  video.addEventListener("play", sync);
  video.addEventListener("pause", sync);
  video.addEventListener("click", toggle);
  btn.addEventListener("click", toggle);
  sync();
  if (!("IntersectionObserver" in window)) {
    if (!userPaused) video.play().catch(() => {});
    return;
  }
  new IntersectionObserver((entries) => {
    const visible = entries.some((e) => e.isIntersecting);
    if (visible && !userPaused) video.play().catch(() => {});
    else if (!visible && !video.paused) video.pause();
  }, { threshold: 0.25 }).observe(slot);
}

// 그림 편집 캐러셀: 슬라이드 = 입력 두 장(캐릭터 + 옷) → 결과. 버튼·스와이프·좌우 화살표로 넘긴다.
function fillEdits(e) {
  const box = $("#image-edits");
  const items = (e && e.items) || [];
  if (!box || !items.length) return;
  const track = $("#edits-track");
  const count = $("#edits-count");
  const promptEl = $("#edits-prompt");
  const [prev, next] = box.querySelectorAll(".edits-btn");
  track.innerHTML = items.map((it, i) => `
    <figure class="edit-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${items.length}: ${esc(it.label)}">
      <div class="edit-ins">
        <figure class="edit-pic"><img src="${esc(it.source || e.source)}" alt="입력 그림 1: 원래 캐릭터" loading="lazy"><figcaption class="mono">그림 1 · 캐릭터</figcaption></figure>
        <figure class="edit-pic"><img src="${esc(it.ref)}" alt="입력 그림 2: ${esc(it.label)}" loading="lazy"><figcaption class="mono">그림 2 · 옷</figcaption></figure>
      </div>
      <span class="edit-arrow mono" aria-hidden="true">→</span>
      <figure class="edit-pic edit-out"><img src="${esc(it.result)}" alt="결과: ${esc(it.label)} 차림의 캐릭터" loading="lazy"><figcaption class="mono">결과 · ${esc(it.label)}</figcaption></figure>
    </figure>`).join("");
  let index = 0;
  let lockUntil = 0; // a button/key scroll is animating: don't read its halfway position
  const show = (i) => {
    index = i;
    count.textContent = `${i + 1} / ${items.length}`;
    prev.disabled = i === 0;
    next.disabled = i === items.length - 1;
    promptEl.innerHTML = `<b>프롬프트</b> ${esc(items[i].prompt || e.prompt || "")}${items[i].time ? ` · ${esc(items[i].time)}` : ""}`;
  };
  const go = (i) => {
    const t = Math.max(0, Math.min(items.length - 1, i));
    lockUntil = Date.now() + 900;
    track.scrollTo({ left: t * track.clientWidth, behavior: reduceMotion ? "auto" : "smooth" });
    show(t);
  };
  prev.addEventListener("click", () => go(index - 1));
  next.addEventListener("click", () => go(index + 1));
  track.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") { ev.preventDefault(); go(index + (ev.key === "ArrowRight" ? 1 : -1)); }
  });
  let scrollTimer;
  track.addEventListener("scroll", () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      if (Date.now() < lockUntil) return;
      const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      if (i !== index) show(i);
    }, 120);
  }, { passive: true });
  if (e.note) $("#edits-note").textContent = e.note;
  show(0);
  box.hidden = false;
}

let modelViewerLoading = null;
function loadModelViewer() {
  if (!modelViewerLoading) {
    modelViewerLoading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.type = "module";
      s.src = "https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js";
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  return modelViewerLoading;
}

async function fillShowcase() {
  let data;
  try {
    const res = await fetch("assets/showcase.json", { cache: "no-cache" });
    if (!res.ok) return;
    data = await res.json();
  } catch (e) { return; }

  // LLM
  const llm = data.llm || {};
  fillImage($("#llm-media .slot"), llm.screenshot, llm.alt || "로컬 LLM 실제 대화 화면");
  if (llm.note) $("#llm-note").textContent = llm.note;

  // 이미지 생성
  const slots = document.querySelectorAll("#image-gallery .slot");
  (data.images || []).forEach((img, i) => fillImage(slots[i], img.src, img.prompt, img.prompt));
  if (data.imagesNote) $("#image-note").textContent = data.imagesNote;
  fillEdits(data.edits);

  // 빚다
  const b = data.bitda || {};
  fillImage($("#bitda-in"), b.input, "빚다 입력 그림");
  const extras = $("#bitda-extras");
  if (extras && (b.extras || []).length) {
    extras.innerHTML = b.extras.map((x) => `<figure><img src="${esc(x.src)}" alt="빚다 추가 입력: ${esc(x.label)}" loading="lazy"><figcaption class="mono">${esc(x.label)}</figcaption></figure>`).join("");
  }
  if (b.model) {
    const outSlot = $("#bitda-out");
    try {
      await loadModelViewer();
      outSlot.classList.add("filled");
      outSlot.innerHTML = `<model-viewer src="${esc(b.model)}" ${b.poster ? `poster="${esc(b.poster)}"` : ""} alt="빚다로 만든 3D 모델" camera-controls camera-orbit="${esc(b.orbit || "0deg 78deg auto")}" auto-rotate-delay="2500" rotation-per-second="20deg" interaction-prompt="none" shadow-intensity="0.8" exposure="1.05" environment-image="neutral" loading="lazy"></model-viewer>`;
      // 처음 보일 때 정면에서부터 천천히 돌기 시작 (화면 밖에서 미리 돌아가 있지 않게)
      const mv = outSlot.querySelector("model-viewer");
      const startSpin = () => {
        new IntersectionObserver((entries, obs) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          obs.disconnect();
          mv.resetTurntableRotation(0);
          if (!reduceMotion) mv.autoRotate = true;
        }, { threshold: 0.4 }).observe(mv);
      };
      if (mv.loaded) startSpin(); else mv.addEventListener("load", startSpin, { once: true });
    } catch (e) {
      fillImage(outSlot, b.poster, "빚다로 만든 3D 모델");
    }
  }
  for (const [k, v] of Object.entries(b.times || {})) {
    const el = document.getElementById("t-" + k);
    if (el) el.textContent = v;
  }
  if (b.note) $("#bitda-note").textContent = b.note;

  // AI 버튜버
  const vt = data.vtuber || {};
  fillVideo($("#vtuber-talk"), vt.talk);
  fillVideo($("#vtuber-studio"), vt.studio);
  if (vt.note) $("#vtuber-note").textContent = vt.note;

  // 동아리방 사진
  // 사진이 있을 때만 동아리방 섹션과 메뉴를 보여 준다
  const photos = (data.photos || []).filter((p) => p.src);
  if (photos.length) {
    const ps = document.querySelectorAll("#photos .slot");
    photos.forEach((p, i) => fillImage(ps[i], p.src, p.alt));
    $("#room").hidden = false;
    const link = document.querySelector('.nav-links a[href="#room"]');
    if (link) link.hidden = false;
  }
}
fillShowcase();

/* ───────── 스마트미러 시계 ───────── */
const clock = document.getElementById("mirror-clock");
if (clock) {
  const tick = () => { clock.textContent = new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false }); };
  tick();
  setInterval(tick, 15000);
}

/* ───────── 가입 명령 ───────── */
const joinCmd = $("#join-cmd");
const joinOut = $("#join-out");
if (joinCmd && joinOut) {
  joinCmd.addEventListener("click", async () => {
    if (joinCmd.classList.contains("ran")) return;
    joinCmd.classList.add("ran");
    const lines = [
      "usermod: 그룹 'gnuvil' 에 추가하려면 승인이 필요합니다.",
      "→ contact@gnuvil.org 로 연락 주시면 바로 처리해 드려요.",
    ];
    joinOut.textContent = "";
    for (const l of lines) {
      for (const ch of l) { joinOut.textContent += ch; if (!reduceMotion) await sleep(16); }
      joinOut.textContent += "\n";
      await sleep(180);
    }
  });
}
