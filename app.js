(() => {
  "use strict";

  const STORE_KEY = "jp-licence-study-v1";
  const PASS_RATE = 0.9; // Both the learner's permit and the driver's license test require 90%.
  const SECTIONS = [
    { id: "lp", title: "Learner's Permit", desc: "True / False questions for the learner's permit (provisional licence) test." },
    { id: "dl", title: "Driver's License", desc: "Full licence test: 90 True / False questions (1 point each) + 5 danger prediction problems (2 points each — all three statements must be right). Pass mark: 90 / 100." },
  ];
  QUESTION_SETS.forEach((s) => { if (!s.section) s.section = "lp"; });
  const sectionOf = (setId) => (QUESTION_SETS.find((s) => s.id === setId) || QUESTION_SETS[0]).section;

  // ---------- persistence ----------
  // stats: { "<setId>:<n>": { right: number, wrong: number, last: boolean } }
  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) { /* storage unavailable */ }
    return { setId: QUESTION_SETS[0].id, lastSet: {}, stats: {} };
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (_) { /* ignore */ }
  }
  const state = load();
  if (!QUESTION_SETS.some((s) => s.id === state.setId)) state.setId = QUESTION_SETS[0].id;
  if (!state.lastSet) state.lastSet = {};

  const currentSet = () => QUESTION_SETS.find((s) => s.id === state.setId);
  const key = (q) => `${state.setId}:${q.n}`;
  const stat = (q) => state.stats[key(q)];

  function record(q, correct) {
    const s = state.stats[key(q)] || { right: 0, wrong: 0, last: null };
    correct ? s.right++ : s.wrong++;
    s.last = correct;
    state.stats[key(q)] = s;
    save();
  }

  // ---------- scoring ----------
  // A danger prediction problem (q.dp) has three statements; it scores 2 points only if all three are right.
  const points = (q) => (q.dp ? 2 : 1);
  const isRight = (q, ans) => (q.dp ? Array.isArray(ans) && ans.every((v, k) => v === q.a[k]) : ans === q.a);
  const totalPoints = (list) => list.reduce((t, q) => t + points(q), 0);

  // ---------- helpers ----------
  const app = document.getElementById("app");
  const topInfo = document.getElementById("topInfo");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tf = (b) => (b ? "True" : "False");
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ---------- home ----------
  function home() {
    session = null;
    topInfo.textContent = "";
    const set = currentSet();
    const qs = set.questions;
    const seen = qs.filter((q) => stat(q)).length;
    const mastered = qs.filter((q) => stat(q) && stat(q).last === true).length;
    const missed = qs.filter((q) => stat(q) && stat(q).last === false).length;

    const sec = SECTIONS.find((x) => x.id === set.section) || SECTIONS[0];
    const sets = QUESTION_SETS.filter((s) => s.section === set.section);
    const dpCount = qs.filter((q) => q.dp).length;
    const tfCount = qs.length - dpCount;
    const tabs = SECTIONS.filter((x) => QUESTION_SETS.some((s) => s.section === x.id)).map(
      (x) => `<button class="tab ${x.id === sec.id ? "on" : ""}" data-sec="${x.id}" role="tab" aria-selected="${x.id === sec.id}">${esc(x.title)}</button>`
    ).join("");
    const countLabel = (s) => {
      const d = s.questions.filter((q) => q.dp).length;
      return d ? `${s.questions.length - d} + ${d} DP` : `${s.questions.length} questions`;
    };
    const setOptions = sets.map(
      (s) => `<option value="${s.id}" ${s.id === set.id ? "selected" : ""}>${esc(s.title)} (${countLabel(s)})</option>`
    ).join("");

    app.innerHTML = `
      <div class="tabs" role="tablist">${tabs}</div>
      <div class="card">
        <h1>${esc(sec.title)}</h1>
        <p class="muted small">${esc(sec.desc)}${sec.id === "lp" ? ` Pass mark: ${PASS_RATE * 100}%.` : ""}</p>
        ${sets.length > 1 ? `<select id="setSel" aria-label="Question set">${setOptions}</select>` : `<b>${esc(set.title)}</b>`}
      </div>

      <div class="card stats">
        <div class="stat"><b>${seen}/${qs.length}</b><span class="muted small">answered</span></div>
        <div class="stat"><b style="color:var(--ok)">${mastered}</b><span class="muted small">last correct</span></div>
        <div class="stat"><b style="color:var(--bad)">${missed}</b><span class="muted small">to review</span></div>
      </div>

      <div class="modes">
        <button class="btn mode" data-mode="practice"><span class="icon">📘</span><span><b>Practice in order</b><span class="d">Answer each question and see the explanation right away.</span></span></button>
        <button class="btn mode" data-mode="shuffle"><span class="icon">🔀</span><span><b>Random practice</b><span class="d">All questions in random order, with instant feedback.</span></span></button>
        <button class="btn mode" data-mode="exam"><span class="icon">📝</span><span><b>Mock exam</b><span class="d">${dpCount ? `All ${tfCount} True/False questions in random order, then the ${dpCount} danger prediction problems. Scored out of ${totalPoints(qs)}, results at the end.` : "All questions, random order, results only at the end."}</span></span></button>
        ${dpCount ? `<button class="btn mode" data-mode="dp"><span class="icon">⚠️</span><span><b>Danger prediction only (${dpCount})</b><span class="d">Practice just the illustrated 3-statement problems.</span></span></button>` : ""}
        <button class="btn mode" data-mode="review" ${missed ? "" : "disabled"}><span class="icon">🔁</span><span><b>Review mistakes (${missed})</b><span class="d">Only questions you got wrong last time.</span></span></button>
        <button class="btn mode" data-mode="browse"><span class="icon">📄</span><span><b>Browse answers</b><span class="d">Read every question with its answer and explanation.</span></span></button>
      </div>

      <p style="text-align:center;margin-top:20px"><button class="link muted small" id="resetBtn">Reset progress for this set</button></p>
    `;

    const sel = document.getElementById("setSel");
    if (sel) sel.onchange = () => { state.setId = sel.value; state.lastSet[sectionOf(sel.value)] = sel.value; save(); home(); };
    app.querySelectorAll("[data-sec]").forEach((b) => (b.onclick = () => {
      const id = b.dataset.sec;
      if (id === set.section) return;
      state.lastSet[set.section] = set.id;
      const remembered = state.lastSet[id];
      state.setId = QUESTION_SETS.some((s) => s.id === remembered && s.section === id) ? remembered : QUESTION_SETS.find((s) => s.section === id).id;
      save();
      home();
    }));
    app.querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => start(b.dataset.mode)));
    document.getElementById("resetBtn").onclick = () => {
      const b = document.getElementById("resetBtn");
      if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "Tap again to erase your progress"; b.style.color = "var(--bad)"; return; }
      qs.forEach((q) => delete state.stats[key(q)]);
      save();
      home();
    };
  }

  // ---------- quiz session ----------
  let session = null;

  function start(mode) {
    const qs = currentSet().questions;
    if (mode === "browse") return browse();
    let list;
    if (mode === "practice") list = qs.slice();
    else if (mode === "review") list = shuffle(qs.filter((q) => stat(q) && stat(q).last === false));
    else if (mode === "dp") list = qs.filter((q) => q.dp);
    else if (mode === "exam") list = shuffle(qs.filter((q) => !q.dp)).concat(qs.filter((q) => q.dp)); // the real test ends with the danger prediction problems
    else list = shuffle(qs);
    if (!list.length) return home();
    session = newSession(mode, list);
    renderQuestion();
  }

  function newSession(mode, list) {
    return { mode, list, i: 0, answers: new Array(list.length).fill(null), picks: list.map((q) => (q.dp ? [null, null, null] : null)) };
  }

  function renderQuestion() {
    const { list, i, answers, mode } = session;
    const q = list[i];
    const answered = answers[i];
    const exam = mode === "exam";
    const correctCount = answers.filter((a, k) => a !== null && isRight(list[k], a)).length;
    const doneCount = answers.filter((a) => a !== null).length;
    topInfo.textContent = exam ? `${doneCount}/${list.length}` : `✔ ${correctCount} / ${doneCount}`;

    const btnClass = (val) => {
      if (answered === null) return "btn";
      if (exam) return answered === val ? "btn primary" : "btn";
      if (val === q.a) return "btn correct";
      if (val === answered) return "btn wrong";
      return "btn";
    };

    if (q.dp) return renderDanger();

    let feedback = "";
    if (answered !== null && !exam) {
      const ok = answered === q.a;
      feedback = `
        <div class="feedback ${ok ? "ok" : "bad"}">
          <div class="verdict">${ok ? "Correct!" : "Wrong"} — the answer is ${tf(q.a)}.</div>
          <div>${esc(q.e)}</div>
        </div>`;
    }

    const last = i === list.length - 1;
    app.innerHTML = `
      <div class="progress"><div style="width:${((i + 1) / list.length) * 100}%"></div></div>
      <div class="card">
        <div class="qnum">Question ${i + 1} of ${list.length} · #${q.n}</div>
        <p class="qtext">${esc(q.q)}</p>
        ${q.img ? `<div class="figure"><img src="${q.img}" alt="Figure for question ${q.n}"></div>` : ""}
        <div class="answers">
          <button class="${btnClass(true)}" data-v="1" ${answered !== null && !exam ? "disabled" : ""}>⭕ True</button>
          <button class="${btnClass(false)}" data-v="0" ${answered !== null && !exam ? "disabled" : ""}>❌ False</button>
        </div>
        ${feedback}
      </div>
      <div class="nav">
        <button class="btn" id="prevBtn" ${i === 0 ? "disabled" : ""}>← Back</button>
        <button class="btn primary" id="nextBtn" ${answered === null ? "disabled" : ""}>${last ? "Finish" : "Next →"}</button>
      </div>
      <p style="text-align:center"><button class="link muted small" id="quitBtn">Quit to menu</button></p>
    `;

    app.querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => answer(b.dataset.v === "1")));
    document.getElementById("prevBtn").onclick = () => { session.i--; renderQuestion(); };
    document.getElementById("nextBtn").onclick = next;
    document.getElementById("quitBtn").onclick = home;
  }

  // Danger prediction problem: a scene, a prompt and three statements, each True or False.
  function renderDanger() {
    const { list, i, answers, picks, mode } = session;
    const q = list[i];
    const exam = mode === "exam";
    const checked = answers[i] !== null && !exam;
    const pick = picks[i];
    const complete = pick.every((v) => v !== null);

    const cls = (k, val) => {
      if (!checked) return pick[k] === val ? "btn sel" : "btn";
      if (val === q.a[k]) return "btn correct";
      if (val === pick[k]) return "btn wrong";
      return "btn";
    };
    const rows = q.s.map((text, k) => `
      <div class="stmt ${checked ? (pick[k] === q.a[k] ? "ok" : "bad") : ""}">
        <div class="stmt-text"><span class="circ">${"①②③"[k]}</span> ${esc(text)}</div>
        <div class="tf">
          <button class="${cls(k, true)}" data-k="${k}" data-v="1" ${checked ? "disabled" : ""} aria-pressed="${pick[k] === true}" aria-label="Statement ${k + 1}: True">⭕ True</button>
          <button class="${cls(k, false)}" data-k="${k}" data-v="0" ${checked ? "disabled" : ""} aria-pressed="${pick[k] === false}" aria-label="Statement ${k + 1}: False">❌ False</button>
        </div>
      </div>`).join("");

    let feedback = "";
    if (checked) {
      const ok = isRight(q, answers[i]);
      feedback = `
        <div class="feedback ${ok ? "ok" : "bad"}">
          <div class="verdict">${ok ? "Correct! +2 points" : "Not quite — all three must be right to score"}</div>
          <div>Answer: ${q.a.map((v, k) => `${"①②③"[k]} ${v ? "T" : "F"}`).join("  ")}</div>
          <div>${esc(q.e)}</div>
        </div>`;
    }

    const last = i === list.length - 1;
    const primary = exam || checked
      ? `<button class="btn primary" id="nextBtn" ${answers[i] === null ? "disabled" : ""}>${last ? "Finish" : "Next →"}</button>`
      : `<button class="btn primary" id="checkBtn" ${complete ? "" : "disabled"}>Check answer</button>`;
    app.innerHTML = `
      <div class="progress"><div style="width:${((i + 1) / list.length) * 100}%"></div></div>
      <div class="card">
        <div class="qnum">Question ${i + 1} of ${list.length} · Danger prediction ${q.dp} · 2 points</div>
        <div class="figure scene"><img src="${q.img}" alt="Driving scene for danger prediction problem ${q.dp}"></div>
        <p class="qtext">${esc(q.q)}</p>
        <p class="muted small">Mark each statement True or False.</p>
        ${rows}
        ${feedback}
      </div>
      <div class="nav">
        <button class="btn" id="prevBtn" ${i === 0 ? "disabled" : ""}>← Back</button>
        ${primary}
      </div>
      <p style="text-align:center"><button class="link muted small" id="quitBtn">Quit to menu</button></p>
    `;
    app.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => {
      pick[+b.dataset.k] = b.dataset.v === "1";
      if (exam) answers[i] = pick.every((v) => v !== null) ? pick.slice() : null;
      renderQuestion();
    }));
    const check = document.getElementById("checkBtn");
    if (check) check.onclick = () => {
      if (!pick.every((v) => v !== null)) return;
      answers[i] = pick.slice();
      record(q, isRight(q, answers[i]));
      renderQuestion();
    };
    const nextBtn = document.getElementById("nextBtn");
    if (nextBtn) nextBtn.onclick = next;
    document.getElementById("prevBtn").onclick = () => { session.i--; renderQuestion(); };
    document.getElementById("quitBtn").onclick = home;
  }

  function answer(val) {
    const { list, i, mode, answers } = session;
    if (list[i].dp) return;
    if (mode !== "exam" && answers[i] !== null) return;
    answers[i] = val;
    if (mode !== "exam") record(list[i], val === list[i].a);
    renderQuestion();
  }

  function next() {
    if (session.answers[session.i] === null) return;
    if (session.i < session.list.length - 1) {
      session.i++;
      renderQuestion();
    } else {
      finish();
    }
  }

  function finish() {
    const { list, answers, mode } = session;
    if (mode === "exam") list.forEach((q, k) => record(q, isRight(q, answers[k])));
    const correct = list.reduce((t, q, k) => t + (isRight(q, answers[k]) ? points(q) : 0), 0);
    const total = totalPoints(list);
    const rate = correct / total;
    const passed = rate >= PASS_RATE;
    const wrong = list.map((q, k) => ({ q, a: answers[k] })).filter((x) => !isRight(x.q, x.a));
    topInfo.textContent = "";

    app.innerHTML = `
      <div class="card" style="text-align:center">
        <h2>${mode === "exam" ? "Mock exam result" : "Session complete"}</h2>
        <div class="result-score ${passed ? "pass" : "fail"}">${correct}/${total}</div>
        ${total !== list.length ? `<div class="muted small">points (danger prediction problems are worth 2)</div>` : ""}
        <div class="${passed ? "pass" : "fail"}"><b>${Math.round(rate * 100)}% — ${passed ? "Pass 🎉" : `Not yet (need ${PASS_RATE * 100}%)`}</b></div>
      </div>
      ${wrong.length ? `
      <div class="card">
        <h2>Questions you missed (${wrong.length})</h2>
        ${wrong.map(({ q, a }) => itemHtml(q, a)).join("")}
      </div>` : ""}
      <div class="nav">
        <button class="btn" id="menuBtn">Menu</button>
        ${wrong.length ? `<button class="btn primary" id="retryBtn">Retry missed</button>` : `<button class="btn primary" id="againBtn">Again</button>`}
      </div>
    `;
    document.getElementById("menuBtn").onclick = home;
    const retry = document.getElementById("retryBtn");
    if (retry) retry.onclick = () => {
      session = newSession("review", shuffle(wrong.map((w) => w.q)));
      renderQuestion();
    };
    const again = document.getElementById("againBtn");
    if (again) again.onclick = () => start(mode);
    window.scrollTo(0, 0);
  }

  // ---------- browse ----------
  // `given` (optional) is the user's answer, shown in the results list.
  function itemHtml(q, given) {
    const answeredMsg = given === undefined ? "" : q.dp
      ? `You answered ${Array.isArray(given) ? given.map((v) => (v ? "T" : "F")).join(" ") : "nothing"}.`
      : `You answered ${given === null ? "nothing" : tf(given)}.`;
    if (q.dp) {
      return `
      <div class="list-item">
        <div><span class="badge dp">DP${q.dp}</span><b>#${q.n}</b> ${esc(q.q)}</div>
        <img src="${q.img}" alt="Scene for danger prediction problem ${q.dp}" class="scene-thumb">
        ${q.s.map((t, k) => `<div class="small"><span class="badge ${q.a[k] ? "T" : "F"}">${q.a[k] ? "T" : "F"}</span>${"①②③"[k]} ${esc(t)}</div>`).join("")}
        <div class="muted small">${answeredMsg ? esc(answeredMsg) + " " : ""}${esc(q.e)}</div>
      </div>`;
    }
    const extra = answeredMsg;
    return `
      <div class="list-item">
        <div><span class="badge ${q.a ? "T" : "F"}">${q.a ? "T" : "F"}</span><b>#${q.n}</b> ${esc(q.q)}</div>
        ${q.img ? `<img src="${q.img}" alt="Figure for question ${q.n}">` : ""}
        <div class="muted small">${extra ? esc(extra) + " " : ""}${esc(q.e)}</div>
      </div>`;
  }

  function browse() {
    const set = currentSet();
    topInfo.textContent = "";
    app.innerHTML = `
      <div class="card">
        <h2>${esc(set.title)} — all answers</h2>
        ${set.questions.map((q) => itemHtml(q)).join("")}
      </div>
      <div class="nav"><button class="btn" id="menuBtn">Back to menu</button></div>
    `;
    document.getElementById("menuBtn").onclick = home;
    window.scrollTo(0, 0);
  }

  // ---------- keyboard shortcuts ----------
  document.addEventListener("keydown", (e) => {
    if (!session || !document.getElementById("nextBtn")) return;
    const k = e.key.toLowerCase();
    if (k === "t" || k === "o" || k === "1") answer(true);
    else if (k === "f" || k === "x" || k === "2") answer(false);
    else if (k === "enter" || k === "arrowright") next();
    else if (k === "arrowleft" && session.i > 0) { session.i--; renderQuestion(); }
  });

  document.getElementById("homeBtn").onclick = home;

  home();
})();
