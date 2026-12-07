"use strict";
const main = document.querySelector("main");
const motion = document.querySelector("#motion");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const key = "agentic-ai-academy-v1";
const modules = course.modules;
const levels = ["Beginner","Intermediate","Advanced"];
let stored;
let canPersist = true;
try {
  const saved = localStorage.getItem(key);
  if (saved) {
    try { stored = JSON.parse(saved); } catch { stored = null; }
  }
} catch { canPersist = false; }

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const readChecks = (value, start, count) => {
  const result = {};
  if (!isRecord(value)) return result;
  for (let i = start; i < start + count; i++) {
    if (value[i] === true) result[i] = true;
  }
  return result;
};
const savedTasks = {};
const savedReview = {};
if (isRecord(stored?.reviewed)) {
  modules.forEach((_,i) => { savedReview[i+1]=readChecks(stored.reviewed[i+1],0,deepConcepts[i].length); });
}
if (isRecord(stored?.tasks)) {
  modules.forEach((_,i) => {
    savedTasks[i+1] = readChecks(stored.tasks[i+1],0,extras[i].tasks.length);
  });
}
const state = {
  passed: readChecks(stored?.passed,1,modules.length),
  finished: readChecks(stored?.finished,1,modules.length),
  tasks: savedTasks,
  reviewed: savedReview,
  capstone: readChecks(stored?.capstone,0,5),
  last: Number.isInteger(stored?.last) && modules[stored.last-1] ? stored.last : 1,
  pause: stored?.pause === true
};
modules.forEach((_,i) => {
  const n = i+1;
  if (!state.passed[n] || !extras[i].tasks.every((_,j)=>state.tasks[n]?.[j])) {
    delete state.finished[n];
  }
});
let filter = "All";
let search = "";
let tab = "Learn";
let currentModule = 1;
let simCase = 0;
let simStep = -1;
let simTimer = 0;
let orbitFrame = 0;
let orbitCleanup = () => {};
const esc = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const level = i => levels[Math.floor(i / 4)];
const moduleNumber = i => String(i + 1).padStart(2,"0");
const completed = () => modules.filter((_,i) => state.finished[i+1]).length;
const resume = () => {
  const last = Number(state.last);
  if (modules[last-1] && !state.finished[last]) return last;
  const next = modules.findIndex((_,i) => !state.finished[i+1]);
  return next < 0 ? 12 : next + 1;
};

function save() {
  try { localStorage.setItem(key, JSON.stringify(state)); }
  catch { canPersist = false; }
}
function updateNav() {
  document.querySelectorAll("[data-resume]").forEach(a => {
    a.href = "#lesson/" + resume();
    a.textContent = completed() || Number(state.last) > 1 ? "Continue learning" : "Start learning";
  });
  document.querySelectorAll(".top nav a").forEach(a => {
    if (a.hash === location.hash) a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });
  document.body.classList.toggle("motion-paused", state.pause || reduceMotion.matches);
  motion.textContent = reduceMotion.matches ? "Reduced motion is active" : state.pause ? "Resume ambient motion" : "Pause ambient motion";
  motion.disabled = reduceMotion.matches;
}
function pageHead(label, title, desc) {
  return `<section class="pagehead"><div class="wrap"><div class="eyebrow">${label}</div><h1>${title}</h1><p>${desc}</p></div></section>`;
}
function progress() {
  return `<div class="panel progress-card"><div class="progress-head"><strong>Course progress</strong><span id="progress-count">${completed()} of ${modules.length} modules complete</span></div><progress class="meter" value="${completed()}" max="${modules.length}" aria-label="Completed modules" aria-describedby="progress-count"></progress><p class="muted">${canPersist ? "Progress is saved in this browser." : "Progress is saved for this session."} · ${allReviewed()} of 60 concepts reviewed</p></div>`;
}
function home() {
  const descriptions = [
    ["Build your foundation","RPA, Python, APIs, prompting aur pehla tool-calling workflow."],
    ["Build reliable workflows","RAG, LangGraph, MCP, Claude Code aur UiPath se real-world workflow design."],
    ["Ship an automation pilot","Power Automate, governance, deployment aur FDE-style delivery."]
  ];
  main.innerHTML = `<section class="hero"><div class="wrap hero-grid"><div class="hero-copy">
    <div class="eyebrow">Hinglish learning track</div><h1>Learn<br><span>Agentic AI.</span></h1>
    <p>RPA basics se enterprise AI delivery tak. Animated workflows samjho, hands-on labs karo aur apna portfolio project build karo.</p>
    <div class="actions"><a class="btn" data-resume href="#lesson/1">Start learning</a><a class="btn secondary" href="#playground">Try the playground</a></div>
  </div><div class="hero-art" aria-hidden="true"><canvas id="orb"></canvas></div></div>
  <div class="wrap metrics"><div class="metric"><strong>12</strong><span>course modules</span></div><div class="metric"><strong>60</strong><span>deep-dive concepts</span></div><div class="metric"><strong>1</strong><span>portfolio project</span></div></div></section>
  <section class="section wrap"><div class="section-head"><div><div class="eyebrow">Your learning path</div><h2>Concept se capstone tak</h2><p class="section-lead">Har module mein step-by-step concepts, animated demos, what-if experiments aur practical lab hai.</p></div><a class="link" href="#curriculum">See all modules</a></div>
  <div class="path-grid">${descriptions.map(([title,desc],i)=>`<article class="card path-card" data-level="${levels[i]}"><span class="stage">${levels[i]}</span><h3>${title}</h3><p>${desc}</p><a href="#lesson/${i*4+1}">Open ${levels[i]} track</a></article>`).join("")}</div></section>`;
  drawOrb();
}
function curriculum() {
  main.innerHTML = pageHead("Course curriculum","Your learning path","Apne pace par modules complete karo. Har module mein lab tasks aur quiz clear karne ke baad completion mark kar sakte ho.") +
  `<div class="wrap">${progress()}<div class="toolbar"><div class="pills" role="group" aria-label="Filter modules">${["All",...levels].map(x=>`<button class="pill" data-filter="${x}" aria-pressed="${x===filter}">${x}</button>`).join("")}</div><input id="find" type="search" placeholder="Search a topic…" aria-label="Search modules" value="${esc(search)}"></div><div class="module-grid" id="module-grid" aria-live="polite"></div></div>`;
  refreshModules();
  document.querySelector("#find").addEventListener("input", e => { search = e.target.value; refreshModules(); });
}
function refreshModules() {
  const term = search.trim().toLocaleLowerCase();
  const matches = modules.map((m,i) => [m,i]).filter(([m,i]) => (filter==="All" || level(i)===filter) && JSON.stringify([m,deepConcepts[i]]).toLocaleLowerCase().includes(term));
  document.querySelector("#module-grid").innerHTML = matches.length ? matches.map(([m,i]) => `
    <a class="card module-card" data-level="${level(i)}" href="#lesson/${i+1}"><span class="stage">${level(i)} · Module ${moduleNumber(i)}</span>
    <h3>${esc(m.title)}</h3><p>${esc(m.description)}</p><div class="module-end"><span>Open module</span>${state.finished[i+1] ? '<span class="done">Completed</span>' : ""}</div></a>`).join("") : '<p class="muted">No modules match this search.</p>';
}
function itemMarkup(item) {
  if (item.kind === "code") return `<div class="code-block"><button class="pill copy-code" type="button">Copy code</button><span role="status"></span><pre><code>${esc(item.text)}</code></pre></div>`;
  if (item.kind === "link") return `<a class="section-link" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.text)}</a>`;
  return `<p>${esc(item.text)}</p>`;
}
function sectionsMarkup(sections) {
  return sections.map(s => `<section><h3>${esc(s.title)}</h3>${s.items.map(itemMarkup).join("")}</section>`).join("");
}
function openLesson(n) {
  const m = modules[n-1];
  if (!m) { curriculum(); return; }
  currentModule = n;
  state.last = n;
  save();
  main.innerHTML = `<div class="wrap lesson-grid"><aside class="panel sidebar"><strong>Course modules</strong><nav aria-label="Course modules">${modules.map((x,i)=>`<a href="#lesson/${i+1}" ${i===n-1?'aria-current="page"':''}><span>${moduleNumber(i)}</span>${esc(x.title)}</a>`).join("")}</nav></aside>
    <div class="lesson-main"><header class="lesson-title"><div class="eyebrow">${level(n-1)} · Module ${moduleNumber(n-1)} of 12</div><h1>${esc(m.title)}</h1><p>${esc(m.description)}</p></header>
    <div class="tabs" role="group" aria-label="Lesson activities">${["Learn","Animated demo","What if?","Hands-on lab","Quiz"].map(x=>`<button class="tab" data-tab="${x}" aria-pressed="${x===tab}">${x}</button>`).join("")}</div>
    <section class="panel article" id="lesson-body" aria-label="Lesson activity"></section><div class="lesson-footer" id="lesson-footer"></div></div></div>`;
  renderLessonTab();
}
function makeSimulation(n) {
  const e = extras[n-1];
  return `<div class="sim-choice" role="group" aria-label="Case scenarios">${e.cases.map((c,i)=>`<button class="pill" data-scenario="${i}" aria-pressed="${simCase===i}">${esc(c[0])}</button>`).join("")}</div>
  <div class="sim-board"><ol class="nodes" id="sim-nodes"></ol><div class="sim-detail" id="sim-detail" aria-live="polite"></div>
  <div class="actions"><button class="btn" id="sim-play">Play workflow</button><button class="btn secondary" id="sim-next">Next step</button><button class="link" id="sim-reset">Reset</button></div></div>`;
}
function updateSimulation() {
  const e = extras[currentModule-1];
  const nodes = document.querySelector("#sim-nodes");
  if (!nodes) return;
  nodes.innerHTML = e.nodes.map((node,i)=>`<li class="${i===simStep?"active":i<simStep?"past":""}" ${i===simStep?'aria-current="step"':''}><small>Step ${i+1}</small>${esc(node)}</li>`).join("");
  const name = simStep<0 ? "Ready to run" : e.nodes[simStep];
  const message = simStep<0 ? "Play the workflow or follow each step at your own pace." : e.cases[simCase][simStep+1];
  document.querySelector("#sim-detail").innerHTML = `<strong>${esc(name)}</strong><p>${esc(message)}</p>`;
  const play = document.querySelector("#sim-play");
  play.textContent = simTimer ? "Pause workflow" : simStep===3 ? "Replay workflow" : "Play workflow";
  document.querySelector("#sim-next").disabled = simStep===3;
  document.querySelectorAll("[data-scenario]").forEach(b=>b.setAttribute("aria-pressed", Number(b.dataset.scenario)===simCase));
}
function stopSim() {
  clearInterval(simTimer);
  simTimer = 0;
}
function stepSimulation() {
  simStep = Math.min(3, simStep + 1);
  if (simStep === 3) stopSim();
  updateSimulation();
}
function renderLessonTab() {
  stopSim();
  stopExperiment();
  const m = modules[currentModule-1];
  const e = extras[currentModule-1];
  const body = document.querySelector("#lesson-body");
  document.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-pressed", b.dataset.tab===tab));
  if (tab === "Learn") {
    const topics = m.sections.filter(s=>!s.title.startsWith("Lab"));
    body.innerHTML = conceptsMarkup(currentModule) + `<details class="notice lesson-notes"><summary><strong>Module summary and extra examples</strong></summary>${sectionsMarkup(topics)}</details>` +
      `<div class="notice"><strong>Checkpoint</strong><p>${esc(m.checkpoint)}</p></div><div class="actions"><button class="btn" data-tab="Animated demo">Watch the workflow</button></div>`;
  } else if (tab === "Animated demo") {
    body.innerHTML = "<h2>See the workflow</h2><p>Scenario select karo. Har step par decision aur result dekho.</p>" + makeSimulation(currentModule);
    updateSimulation();
  } else if (tab === "What if?") {
    body.innerHTML = makerMarkup();
    updateExperiment();
  } else if (tab === "Hands-on lab") {
    const labs = m.sections.filter(s=>s.title.startsWith("Lab"));
    body.innerHTML = "<h2>Hands-on lab</h2>" + labWalkthrough(currentModule) + sectionsMarkup(labs) +
    `<div class="resource-list"><a download href="./Agentic_AI_Practice_Files.zip">Download practice files</a></div><h3>Track your lab work</h3><ul class="checklist">${e.tasks.map((t,i)=>`<li><input id="task-${i}" type="checkbox" data-task="${i}" ${state.tasks[currentModule]?.[i]?'checked':''}><label for="task-${i}">${esc(t)}</label></li>`).join("")}</ul><div class="actions"><button class="btn" data-tab="Quiz">Take the quiz</button></div>`;
  } else {
    body.innerHTML = '<h2>Knowledge check</h2><p>Dono answers sahi hone par quiz pass hoga. Feedback padhkar dobara try kar sakte ho.</p>' +
      `<form id="quiz">${e.quiz.map(([q,options],i)=>`<fieldset class="quiz-item"><legend>${i+1}. ${esc(q)}</legend>${options.map((o,j)=>`<label class="option"><input type="radio" name="q${i}" value="${j}" required><span>${esc(o)}</span></label>`).join("")}</fieldset>`).join("")}<button class="btn" type="submit">Check answers</button></form><div id="quiz-result" aria-live="polite">${state.passed[currentModule] ? '<p class="notice success">Passed earlier. You can retake this quiz for practice.</p>' : ''}</div>`;
  }
  lessonFooter();
}
function lessonFooter() {
  const n = currentModule;
  const target = document.querySelector("#lesson-footer");
  if (!target) return;
  const allTasks = extras[n-1].tasks.every((_,i)=>state.tasks[n]?.[i]);
  target.innerHTML = `<a class="link" href="${n>1?`#lesson/${n-1}`:"#curriculum"}">${n>1?"Previous module":"All modules"}</a>
  ${state.finished[n] ? `<span class="stage">Completed</span><a class="btn" href="${n<12?`#lesson/${n+1}`:"#career"}">${n<12?"Next module":"Open capstone"}</a>` :
  `<div><button class="btn" id="complete" ${allTasks&&state.passed[n]?"":"disabled"} aria-describedby="complete-hint">Mark complete</button><p class="muted" id="complete-hint">${allTasks&&state.passed[n]?"Lab and quiz recorded.":"Finish the lab checklist and pass the quiz."}</p></div>`}`;
}
function playground() {
  currentModule = 1;
  main.innerHTML = pageHead("Interactive playground","Watch an agent decide","Run fictional renewal cases. Compare a successful lookup with a missing-source handoff before you write code.") +
    `<div class="wrap section"><div class="sim-layout"><section class="panel article"><h2>Renewal triage simulator</h2>${makeSimulation(1)}</section><aside class="panel article"><h2>What to watch</h2><p>Agent goal, tool selection aur output evidence ko follow karo. Source missing hone par workflow analyst ko case hand over karta hai.</p><p class="notice">Ye teaching simulation predefined scenarios use karti hai.</p><div class="actions"><a class="btn" href="#lesson/1">Open Module 1</a></div></aside></div></div>`;
  updateSimulation();
}

const evidence = [
  "Runnable demo and setup instructions in README",
  "Architecture diagram with model, tool and review boundary",
  "Held-out test report with route quality and failure evidence",
  "Five-minute walkthrough of success, missing evidence and replay",
  "Runbook for monitoring, cancel, recovery and rollback"
];
function career() {
  main.innerHTML = pageHead("Capstone & interview prep","Build proof of your skills","Renewal Triage Copilot ko portfolio project banao. Demo, tests aur trade-offs explain karna practice karo.") +
  `<div class="wrap career-grid"><div class="panel article"><h2>Renewal Triage Copilot</h2><p>${esc(course.capstone.description)}</p>${sectionsMarkup(course.capstone.sections)}<h3>Interview rehearsal</h3>
  ${[
    ["Power Automate Cloud", "Approval ke baad audit write fail ho jaye to flow kaise recover karega?", "Approval event persist karo, stable action key se audit write retry karo, aur resume par duplicate event avoid karo."],
    ["UiPath / Orchestrator", "Business exception aur application exception ke examples do.", "Missing required source business exception hai. Temporary timeout application exception hai. Pehla data correction mein jata hai, doosra bounded retry le sakta hai."],
    ["Agentic AI / FDE", "Customer kaise decide kare ki model version deploy karna chahiye?", "Same held-out cases par rule baseline se compare karo. Route quality, evidence accuracy, human overrides, latency aur operating effort report karo."],
    ["RPA Solution Architect", "Dev se production tak controls kaise map karoge?", "Named run identity, separate environments, governed connectors, versioned deployment, UAT, rollback aur incident ownership document karo."]
  ].map(([title,q,answer])=>`<details class="notice"><summary><strong>${title}</strong> · ${q}</summary><p>${answer}</p></details>`).join("")}
  <details class="notice"><summary><strong>Course checkpoint answers</strong></summary>${sectionsMarkup(course.answers.sections.slice(0,2))}</details>
  </div><aside class="panel article"><h2>Portfolio checklist</h2><p id="portfolio-progress" aria-live="polite"></p><ul class="checklist">${evidence.map((x,i)=>`<li><input id="evidence-${i}" type="checkbox" data-evidence="${i}" ${state.capstone[i]?"checked":""}><label for="evidence-${i}">${x}</label></li>`).join("")}</ul><div class="resource-list"><a download href="./Agentic_AI_Automation_Course_Hinglish.pdf">Download workbook</a><a download href="./Agentic_AI_Practice_Files.zip">Download Python labs</a></div><h3>Official guides and credentials</h3>${sectionsMarkup(course.references.sections.slice(0,3))}</aside></div>`;
  portfolioProgress();
}
function portfolioProgress() {
  const p = document.querySelector("#portfolio-progress");
  if (p) p.textContent = `${evidence.filter((_,i)=>state.capstone[i]).length} of ${evidence.length} portfolio items checked`;
}
function router(moveFocus = true) {
  const hash = location.hash.slice(1);
  stopSim();
  resetExperiment();
  requestedConcept=null;
  orbitCleanup();
  simCase = 0;
  simStep = -1;
  tab = "Learn";
  const lessonRoute = hash.match(/^lesson\/(\d+)$/);
  const conceptRoute=hash.match(/^concept\/(\d+)\/(\d+)$/);
  if (conceptRoute && deepConcepts[Number(conceptRoute[1])-1]?.[Number(conceptRoute[2])-1]) {
    requestedConcept=Number(conceptRoute[2]);
    openLesson(Number(conceptRoute[1]));
  } else if (lessonRoute) openLesson(Number(lessonRoute[1]));
  else if (hash==="curriculum") curriculum();
  else if (hash==="playground") playground();
  else if (hash==="career") career();
  else if (hash==="glossary") learningIndex();
  else home();
  updateNav();
  if (moveFocus) {
    window.scrollTo(0,0);
    main.focus({preventScroll:true});
  }
  if (requestedConcept!==null) {
    const element=document.querySelector("#concept-"+requestedConcept);
    element?.scrollIntoView({block:"start"});
    if (moveFocus) element?.querySelector("summary")?.focus({preventScroll:true});
  }
}
window.addEventListener("hashchange", ()=>router());
document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  main.focus({preventScroll:true});
  main.scrollIntoView();
});
document.addEventListener("click", event => {
  const b = event.target.closest("button");
  if (!b) return;
  if (b.dataset.filter) {
    filter = b.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach(el=>el.setAttribute("aria-pressed",el.dataset.filter===filter));
    refreshModules();
  } else if (b.dataset.tab) {
    tab = b.dataset.tab;
    renderLessonTab();
    document.querySelector(".tabs [aria-pressed=true]").focus({preventScroll:true});
  } else if (b.dataset.scenario !== undefined) {
    stopSim(); simCase = Number(b.dataset.scenario); simStep = -1; updateSimulation();
  } else if (b.id === "sim-play") {
    if (simTimer) stopSim();
    else {
      if (simStep === 3) simStep = -1;
      if (simStep < 2) simTimer = setInterval(stepSimulation,1750);
      stepSimulation();
    }
    updateSimulation();
  } else if (b.id === "sim-next") {
    stopSim(); stepSimulation();
  } else if (b.id === "sim-reset") {
    stopSim(); simStep = -1; updateSimulation();
  } else if (b.id === "complete") {
    if (state.passed[currentModule] && extras[currentModule-1].tasks.every((_,i)=>state.tasks[currentModule]?.[i])) {
      state.finished[currentModule] = true;
      save(); lessonFooter(); updateNav();
      document.querySelector(".lesson-footer .btn").focus({preventScroll:true});
    }
  } else if (b.id === "motion") {
    state.pause = !state.pause;
    save(); updateNav();
    orbitCleanup();
    if (document.querySelector("#orb")) drawOrb();
  }
});
document.addEventListener("change", event => {
  const el = event.target;
  if (el.dataset.task !== undefined) {
    state.tasks[currentModule] ??= {};
    state.tasks[currentModule][el.dataset.task] = el.checked;
    if (!el.checked) delete state.finished[currentModule];
    save(); lessonFooter(); updateNav();
  } else if (el.dataset.evidence !== undefined) {
    state.capstone[el.dataset.evidence] = el.checked;
    save(); portfolioProgress();
  }
});
document.addEventListener("submit", event => {
  if (event.target.id !== "quiz") return;
  event.preventDefault();
  const selections = new FormData(event.target);
  const results = extras[currentModule-1].quiz.map((q,i)=>({correct:selections.get("q"+i)===String(q[2]),reason:q[3],answer:q[1][q[2]]}));
  const score = results.filter(x=>x.correct).length;
  const pass = score === results.length;
  if (pass) { state.passed[currentModule] = true; save(); lessonFooter(); }
  document.querySelector("#quiz-result").innerHTML = `<div class="notice ${pass?"success":"error"}"><strong>${score}/${results.length} · ${pass?"Passed":"Try again"}</strong><ol class="result-list">${results.map(r=>`<li>${r.correct?"Correct":"Answer: "+esc(r.answer)}. ${esc(r.reason)}</li>`).join("")}</ol></div>`;
});
reduceMotion.addEventListener("change", () => {
  updateNav();
  orbitCleanup();
  if (document.querySelector("#orb")) drawOrb();
});

function drawOrb() {
  const canvas = document.querySelector("#orb");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;
  let w, h, dpr, last = 0;
  const animated = !state.pause && !reduceMotion.matches;
  const tau = 2 * Math.PI;
  const points = Array.from({length:420},(_,i)=>{
    const y = 1 - 2 * i / 419;
    const f = Math.sqrt(1 - y*y);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    return [Math.cos(a)*f,y,Math.sin(a)*f];
  });
  const stars = Array.from({length:85},(_,i)=>[
    (Math.sin(i * 134.31)*10000)%1, (Math.sin(i * 72.18)*1000)%1, .4 + (i%8)*.12
  ]);
  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if (!animated) frame(0);
  };
  function draw(time) {
    const t = time*.00028;
    ctx.clearRect(0,0,w,h);
    const cx = w * (w < 500 ? .53 : .60);
    const cy = h * .47;
    const r = Math.min(w*.31,h*.38);
    if (!(r>0)) return;
    const glow = ctx.createRadialGradient(cx,cy,r*.13,cx,cy,r*1.67);
    glow.addColorStop(0,"#542abb58");
    glow.addColorStop(.48,"#7c37cf18");
    glow.addColorStop(1,"#39177b00");
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,w,h);
    for (const [x,y,size] of stars) {
      ctx.fillStyle = `rgba(210,175,255,${.14+size*.24})`;
      ctx.fillRect(w*(.5+x*.5),h*(.5+y*.5),size,size);
    }
    const field = ctx.createRadialGradient(cx,cy,r*.24,cx,cy,r*1.34);
    field.addColorStop(0,"#ad80f525");
    field.addColorStop(.64,"#a983fa19");
    field.addColorStop(1,"#ae83f503");
    ctx.strokeStyle=field;
    ctx.lineWidth=1;
    ctx.beginPath();
    for(let x=cx%36;x<w;x+=36){ctx.moveTo(x,0);ctx.lineTo(x,h);}
    for(let y=cy%36;y<h;y+=36){ctx.moveTo(0,y);ctx.lineTo(w,y);}
    ctx.stroke();
    for (let ring=0;ring<4;ring++) {
      const rotation = -.6 + ring*.39 + Math.sin(t*.7+ring)*.1;
      const rx = r*(1.02+ring*.13);
      const ry = r*(.29+ring*.10);
      ctx.beginPath();
      ctx.ellipse(cx,cy,rx,ry,rotation,0,tau);
      ctx.strokeStyle = ring===3 ? "#e791ec4f" : "#9c6ff27d";
      ctx.stroke();
      for(let p=0;p<3;p++){
        const a = t * ((ring%2)?1:-1) + p*tau/3 + ring*.9;
        const x=rx*Math.cos(a), y=ry*Math.sin(a);
        const px=cx+x*Math.cos(rotation)-y*Math.sin(rotation);
        const py=cy+x*Math.sin(rotation)+y*Math.cos(rotation);
        ctx.beginPath();
        ctx.arc(px,py,p===0?3.1:1.45,0,tau);
        ctx.fillStyle=p===0?"#ffe1ff":"#b38dff";
        if(p===0){ctx.shadowColor="#eb90ff";ctx.shadowBlur=12;}
        ctx.fill(); ctx.shadowBlur=0;
      }
    }
    const c = Math.cos(t), s = Math.sin(t);
    const spin = .32;
    const transformed = points.map(([x,y,z],i)=>{
      const xx=x*c+z*s, zz=z*c-x*s;
      const yy=y*Math.cos(spin)-zz*Math.sin(spin);
      const depth=y*Math.sin(spin)+zz*Math.cos(spin);
      const factor=.92+depth*.16;
      const vibration=1+.033*Math.sin(t*2+i*.2);
      return [cx+xx*r*factor*vibration,cy+yy*r*factor*vibration,depth];
    }).sort((a,b)=>a[2]-b[2]);
    for (const [x,y,d] of transformed) {
      const a=(d+1)/2;
      ctx.fillStyle=`rgba(${Math.round(158+96*a)},${Math.round(99+89*a)},255,${.22+a*.68})`;
      ctx.beginPath(); ctx.arc(x,y,.58+a*(w<500?1.23:1.6),0,tau);ctx.fill();
    }
    ctx.strokeStyle="#d1a4ff51";
    ctx.beginPath();ctx.arc(cx,cy,r*.99,0,tau);ctx.stroke();
  }
  function frame(time) {
    if (!animated || time-last>28) { draw(time); last=time; }
    if (animated) orbitFrame=requestAnimationFrame(frame);
  }
  const obs = new ResizeObserver(resize);
  obs.observe(canvas);
  resize();
  if (animated) orbitFrame=requestAnimationFrame(frame);
  orbitCleanup = () => { obs.disconnect(); cancelAnimationFrame(orbitFrame); };
}
router(false);
