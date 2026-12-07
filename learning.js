"use strict";
let experimentValues = [0,0];
let experimentStep = -1;
let experimentTimer = 0;
let priorExperiment = null;
let completedExperiment = null;
let requestedConcept = null;
const conceptLines = [
  ["What it means",1],["Why it works",2],["How to use it",3],
  ["Common mistake",4],["Worked example",5]
];
function reviewedCount(n) {
  return Object.values(state.reviewed[n] ?? {}).filter(Boolean).length;
}
function allReviewed() {
  return modules.reduce((total,_,i) => total+reviewedCount(i+1),0);
}
function conceptsMarkup(n) {
  return `<div class="concept-intro"><h2>Concept by concept</h2><p>Ek concept kholo, example samjho aur answer reveal karne se pehle apni reasoning bolo.</p><p class="muted" id="concept-progress">${reviewedCount(n)} of 5 concepts reviewed</p></div>
  <div class="concept-list">${deepConcepts[n-1].map((entry,i)=>`<details class="concept" id="concept-${i+1}" ${requestedConcept===i+1 || (requestedConcept===null && i===0)?"open":""}>
    <summary><span class="concept-number">${moduleNumber(i)}</span><strong>${esc(entry[0])}</strong></summary>
    <div class="concept-details"><dl>${conceptLines.map(([label,k])=>`<div><dt>${label}</dt><dd>${esc(entry[k])}</dd></div>`).join("")}</dl>
    <details class="recall"><summary>Check your understanding</summary><p>${esc(entry[6])}</p><details><summary>Reveal the answer</summary><p>${esc(entry[7])}</p></details></details>
    <label class="review-check"><input type="checkbox" data-review="${i}" ${state.reviewed[n]?.[i]?"checked":""}> I can explain this in my own words</label></div>
  </details>`).join("")}</div>`;
}
function labWalkthrough(n) {
  return `<section class="walkthrough"><h3>Follow the lab step by step</h3><ol>${guidedLabs[n-1].map(x=>`<li>${esc(x)}</li>`).join("")}</ol></section>`+
    (n===3?`<h3>Prompt scaffold</h3>${itemMarkup({kind:"code",text:promptExample})}`:"");
}
function makerMarkup() {
  const d=experimentData[currentModule-1];
  return `<h2>What if? Interactive lab</h2><p>Settings badlo, pehle result predict karo, phir animation mein har stage ka decision dekho.</p>
  <div class="notice"><strong>Goal</strong><p>${esc(d.goal)}</p><strong>Try this</strong><p>${esc(d.challenge)}</p></div>
  <div class="experiment-controls">${d.controls.map(([label,...opts],i)=>`<fieldset class="quiz-item"><legend>${esc(label)}</legend>${opts.map((title,j)=>`<label class="option"><input type="radio" name="experiment-${i}" data-knob="${i}" value="${j}" ${j===experimentValues[i]?"checked":""}><span>${esc(title)}</span></label>`).join("")}</fieldset>`).join("")}</div>
  <div class="sim-board experiment-board"><ol id="experiment-nodes" class="nodes" aria-label="Experiment steps"></ol>
  <div class="experiment-meter" aria-hidden="true"><span id="experiment-progress"></span></div>
  <div id="experiment-detail" class="sim-detail" aria-live="polite"></div>
  <div class="actions"><button class="btn" id="experiment-play">Run experiment</button><button class="btn secondary" id="experiment-next">Next step</button><button class="link" id="experiment-reset">Reset steps</button></div>
  </div><div id="experiment-compare" aria-live="polite"></div>`;
}
function stopExperiment() {
  clearInterval(experimentTimer);
  experimentTimer=0;
}
function resetExperiment() {
  stopExperiment();
  experimentValues=[0,0];
  experimentStep=-1;
  priorExperiment=null;
  completedExperiment=null;
}
function updateExperiment() {
  const d=experimentData[currentModule-1];
  const nodes=document.querySelector("#experiment-nodes");
  if (!nodes) return;
  const steps=d.trace(...experimentValues);
  nodes.innerHTML=steps.map(([title],i)=>`<li class="${i===experimentStep?"active":i<experimentStep?"past":""}" ${i===experimentStep?'aria-current="step"':''}><small>Step ${i+1}</small>${esc(i===3?"Outcome":title)}</li>`).join("");
  document.querySelector("#experiment-progress").style.width=`${(experimentStep+1)*25}%`;
  const pair=steps[experimentStep] ?? ["Ready to test","Change either setting, then run or follow one step at a time."];
  document.querySelector("#experiment-detail").innerHTML=`<strong>${esc(pair[0])}</strong><p>${esc(pair[1])}</p>`;
  document.querySelector("#experiment-play").textContent=experimentTimer?"Pause experiment":experimentStep===3?"Run again":"Run experiment";
  document.querySelector("#experiment-next").disabled=experimentStep===3;
  const settings=d.controls.map((row,i)=>row[experimentValues[i]+1]).join(" · ");
  const compare=document.querySelector("#experiment-compare");
  compare.innerHTML="";
  if (experimentStep===3) {
    completedExperiment={settings,result:pair[0]};
    compare.innerHTML=`<div class="notice"><strong>Why this happened</strong><p>${esc(d.rule)}</p>${priorExperiment?`<p><strong>Previous run</strong> · ${esc(priorExperiment.settings)} = ${esc(priorExperiment.result)}</p><p><strong>Current run</strong> · ${esc(settings)} = ${esc(pair[0])}</p>`:""}</div>`;
  } else if (priorExperiment) {
    compare.innerHTML=`<div class="notice"><strong>Previous run</strong><p>${esc(priorExperiment.settings)} = ${esc(priorExperiment.result)}</p></div>`;
  }
}
function experimentTick() {
  experimentStep=Math.min(3,experimentStep+1);
  if (experimentStep===3) stopExperiment();
  updateExperiment();
}
function learningIndex() {
  const definitions = coreTerms.map(([term,definition,n,i])=>({title:term,definition,n,i,question:"",answer:""}));
  deepConcepts.forEach((list,m)=>list.forEach(([title,definition,,,,,question,answer],i)=>definitions.push({title,definition,n:m+1,i:i+1,question,answer})));
  main.innerHTML=pageHead("Course glossary","Find the answer","Tool, term ya doubt search karo. Har entry se related lesson aur practical example open kar sakte ho.")+
  `<div class="wrap section index-section"><div class="toolbar"><label for="term-find"><strong>Search terms and questions</strong></label><input id="term-find" type="search" placeholder="Try RAG, 503, approval or DLP"></div><p class="muted" id="index-count" aria-live="polite"></p><div class="term-grid" id="term-grid"></div></div>`;
  const input=document.querySelector("#term-find");
  const grid=document.querySelector("#term-grid");
  function refresh() {
    const words=input.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    const matches=definitions.filter(x=>words.every(word=>[x.title,x.definition,x.question,x.answer].join(" ").toLocaleLowerCase().includes(word)));
    document.querySelector("#index-count").textContent=`${matches.length} entries`;
    grid.innerHTML=matches.length?matches.map(x=>`<article class="panel term-card"><h2>${esc(x.title)}</h2><p>${esc(x.definition)}</p>${x.question?`<details><summary>${esc(x.question)}</summary><p>${esc(x.answer)}</p></details>`:""}<a class="link" href="#concept/${x.n}/${x.i}">Open Module ${x.n} explanation</a></article>`).join(""):`<p>Is search se koi result nahi mila. Topic ka short naam try karo.</p>`;
  }
  input.addEventListener("input",refresh);
  refresh();
}
function copyCode(button) {
  const code=button.parentElement.querySelector("code");
  if (!code) return;
  const label=button.parentElement.querySelector("[role=status]");
  const selectForCopy=()=>{
    const range=document.createRange();
    range.selectNodeContents(code);
    const selected=window.getSelection();
    selected.removeAllRanges();
    selected.addRange(range);
    label.textContent="Code selected. Use your device's copy command.";
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(code.textContent).then(()=>{label.textContent="Copied.";},selectForCopy);
  } else selectForCopy();
}
document.addEventListener("click",event=>{
  const button=event.target.closest("button");
  if (!button) return;
  if (button.classList?.contains("copy-code")) copyCode(button);
  if (button.id==="experiment-play") {
    if (experimentTimer) stopExperiment();
    else if (experimentStep===2) experimentTick();
    else {
      if (experimentStep===3) experimentStep=-1;
      experimentTimer=setInterval(experimentTick,1500);
      experimentTick();
    }
    updateExperiment();
  } else if (button.id==="experiment-next") {
    stopExperiment(); experimentTick();
  } else if (button.id==="experiment-reset") {
    stopExperiment(); experimentStep=-1; completedExperiment=null; priorExperiment=null; updateExperiment();
  }
});
document.addEventListener("change",event=>{
  const input=event.target;
  if (input.dataset.knob!==undefined) {
    stopExperiment();
    if (completedExperiment) priorExperiment=completedExperiment;
    completedExperiment=null;
    experimentValues[Number(input.dataset.knob)]=Number(input.value);
    experimentStep=-1;
    updateExperiment();
  } else if (input.dataset.review!==undefined) {
    state.reviewed[currentModule]??={};
    state.reviewed[currentModule][input.dataset.review]=input.checked;
    save();
    document.querySelector("#concept-progress").textContent=`${reviewedCount(currentModule)} of 5 concepts reviewed`;
  }
});
