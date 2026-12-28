(() => {
  'use strict';
  const bank = window.DeskReadyQuestions;
  const root = document.getElementById('interviewApp');
  const e = escapeHtml;
  const storageKey = 'deskready-interviews-v4';
  const review = window.DeskReadyReview;
  const seenKey = 'deskready-question-history-v2';
  const configs = {
    accounting: { firms: ['Deloitte', 'PwC', 'EY', 'KPMG', 'General Big Four'], name: 'Big Four', context: 'Audit, assurance and advisory', note: 'Deloitte preparation includes behavioural and client-scenario practice. The mix varies by service line.' },
    banking: { firms: ['Goldman Sachs', 'JPMorgan Chase', 'General investment banking'], name: 'Investment banking', context: 'Analyst interviews · advisory & capital markets', note: 'Practise motivation, financial fundamentals and deal reasoning. Goldman Sachs describes an initial video interview; this five-question round is a condensed practice format.' },
    fintech: { firms: ['General fintech team', 'Amazon', 'Technology team at a bank'], name: 'Tech, fintech & systems', context: 'Graduate analyst & technology roles', note: 'Practise technical explanations, data, payments and problem-solving. This written round does not replace a live coding assessment.' }
  };
  const levels = {1:'Easy',2:'Basics',3:'Applied',4:'Technical',5:'Advanced'};
  const modes = {
    warmup:{name:'Warm-up · easy & foundational',plan:[1,1,1,2,2],description:'Build confidence with simple explanations and familiar ideas. No advanced cases, DCF modelling or system design.',pace:'A few clear sentences are enough.'},
    practice:{name:'Interview practice · apply the basics',plan:[2,3,3,3,4],description:'Connect your knowledge to realistic interview situations, then finish with one technical question.',pace:'Explain your reasoning and a practical next step.'},
    advanced:{name:'Advanced · technical & judgement',plan:[4,4,5,5,5],description:'Tackle technical reasoning, ambiguity and trade-offs. Expect deeper follow-ups throughout.',pace:'State assumptions and defend your choices.'}
  };
  const sources = {
    banking: [
      ['Goldman Sachs · student recruitment', 'https://www.goldmansachs.com/careers/students/prepare'],
      ['JPMorgan Chase · interview preparation', 'https://careers.jpmorgan.com/global/en/how-we-hire/prepare-for-an-interview']
    ],
    accounting: [
      ['Deloitte Canada · recruitment process', 'https://www.deloitte.com/ca/en/careers/explore-your-fit/students/recruitment-process.html'],
      ['Deloitte · case and scenario interviews', 'https://www.deloitte.com/us/en/careers/join-deloitte/recruiting-tips/case-and-scenario-interview-tips.html'],
      ['Deloitte · behavioural interview guidance', 'https://www.deloitte.com/ui/en/careers/join-deloitte/recruiting-tips/behavioral-interview-tips.html']
    ],
    fintech: [
      ['Amazon · software interview topics', 'https://amazon.jobs/content/en/how-we-hire/interview-prep/software-development-topics'],
      ['Amazon · interview preparation', 'https://amazon.jobs/content/en-gb/how-we-hire/interview-loop']
    ]
  };
  let memoryOnly=false;
  const read=(storage,key,fallback)=>{try{return JSON.parse(storage.getItem(key))||fallback;}catch{return fallback;}};
  let state={},history={};
  try {
    state=read(sessionStorage,storageKey,null);
    if(!state)state=read(sessionStorage,'deskready-interviews-v3',null);
    if(!state){state=read(sessionStorage,'deskready-interviews-v2',{});for(const key of pathKeys){if(state[key]){state[key].mode={foundation:'warmup',build:'warmup',challenge:'advanced'}[state[key].mode]||'warmup';if(state[key].round)state[key].round.legacy=true;}}}
    history=read(localStorage,seenKey,{});
  }catch{memoryOnly=true;}
  if(!state||typeof state!=='object'||Array.isArray(state))state={};
  if(!history||typeof history!=='object'||Array.isArray(history))history={};
  for(const path of pathKeys){
    if(!history[path]||typeof history[path]!=='object'||Array.isArray(history[path]))history[path]={};
    for(const [id,t] of Object.entries(history[path]))if(!Number.isFinite(t)||t<0)delete history[path][id];
    const st=state[path];
    if(!st||!configs[path].firms.includes(st.firm)||!modes[st.mode]){delete state[path];continue;}
    const r=st.round;
    if(r&&(!Array.isArray(r.ids)||r.ids.length!==5||new Set(r.ids).size!==5||r.ids.some(id=>!bank.some(q=>q.id===id&&q.path===path))||!Number.isInteger(r.index)||r.index<0||r.index>4||!Array.isArray(r.answers)||r.answers.length!==5||r.answers.some(a=>typeof a!=='string'||a.length>5000)||!Array.isArray(r.hints)||r.hints.length!==5||!Array.isArray(r.skipped)||r.skipped.length!==5)){delete st.round;continue;}
    if(r){
      delete r.grade;delete r.grading;delete r.gradeError;
      if(!Array.isArray(r.reviews)||r.reviews.length!==5)r.reviews=Array(5).fill(null);
      r.reviews=r.reviews.map(v=>v&&Array.isArray(v.points)&&v.points.length===3?{points:v.points.map(p=>Object.hasOwn(review.marks,p)?p:''),clarity:Object.hasOwn(review.clarity,v.clarity)?v.clarity:''}:null);
      if(!Number.isInteger(r.reviewIndex)||r.reviewIndex<0||r.reviewIndex>4)r.reviewIndex=0;
      if(r.complete&&!r.answers.every((a,i)=>!a.trim()||review.isComplete(r.reviews[i])))r.reviewing=true;
    }
  }
  if(pathKeys.includes(state.selectedPath)){activePath=state.selectedPath;renderPath();}
  let inRound = Boolean(state[activePath]?.round);
  const current=()=>state[activePath]||={firm:configs[activePath].firms[0],mode:'warmup'};
  function save(){try{sessionStorage.setItem(storageKey,JSON.stringify(state));localStorage.setItem(seenKey,JSON.stringify(history));}catch{memoryOnly=true;}}
  function random(){const v=new Uint32Array(1);crypto.getRandomValues(v);return v[0]/4294967296;}
  function selectQuestions(path,plan,seen=history[path]||{}){
    const selected=[];
    for(const level of plan){
      const pool=bank.filter(q=>q.path===path&&q.level===level&&!selected.includes(q.id));
      if(!pool.length)throw new Error('No questions available for this difficulty.');
      const oldest=Math.min(...pool.map(q=>Number(seen[q.id])||0));
      const eligible=pool.filter(q=>(Number(seen[q.id])||0)===oldest);
      selected.push(eligible[Math.floor(random()*eligible.length)].id);
    }
    return selected;
  }
  const question=id=>bank.find(q=>q.id===id);
  const title=(q,s)=>q.prompt.replaceAll('{firm}',s.firm);
  const wordCount=t=>t.trim()?t.trim().split(/\s+/u).length:0;
  const list=items=>`<ul>${items.map(x=>`<li>${e(x)}</li>`).join('')}</ul>`;
  function sourceMarkup(){return `<details class="sources"><summary>Sources & marking guide</summary>
    <p>Original practice questions informed by public employer guidance, not verified company questions. Firm selection tailors motivation prompts; technical fundamentals are shared within each path.</p>
    <ul>${sources[activePath].map(([n,u])=>`<li><a href="${e(u)}" target="_blank" rel="noopener noreferrer">${e(n)}</a></li>`).join('')}</ul>
    <h4>How your self-assessment works</h4><p>Compare your answer with the three question-specific checkpoints. Each earns 3 points when covered accurately, 1.5 when partly covered, or 0 when missing or incorrect. Clear communication earns 1 point, partly clear 0.5, or unclear 0. Your interview score is the average of all five answers; skipped answers receive 0.</p>
    <p>Give credit for correct ideas in your own words. There is no word-count, keyword or hint penalty. Extra jargon and length do not earn extra points.</p>
    <p>This is a guided self-assessment, not automatic AI grading or an employer assessment. All review calculations run in your browser. No API key or paid service is needed. Drafts and reviews stay in this tab; question history stays on this device.</p></details>`;}
  function start() {
    const s = current();
    if (s.round) return false;
    const ids = selectQuestions(activePath, modes[s.mode].plan);
    s.round = {
      ids, index: 0, answers: Array(5).fill(''), hints: Array(5).fill(false),
      skipped: Array(5).fill(false), complete: false, reviews: Array(5).fill(null),
      reviewIndex: 0, reviewing: false
    };
    const stamp = Date.now();
    ids.forEach(id => history[activePath][id] = stamp);
    inRound = true;
    render();
    focusQuestion();
    return true;
  }
  function focusQuestion() {
    document.getElementById('questionTitle')?.focus({preventScroll:true});
    window.scrollTo(0, 0);
  }

  function showSetup(s) {
    const config = configs[activePath];
    const level = modes[s.mode];
    const count = bank.filter(q => q.path === activePath && level.plan.includes(q.level)).length;
    const r = s.round;
    const button = label => `<button type="button" class="button button-primary" data-action="${r ? 'resume' : 'start'}">
      ${label}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
    </button>`;
    const levelNames = {warmup: 'Warm-up', practice: 'Interview practice', advanced: 'Advanced'};
    const title = '<h2 id="questionTitle" tabindex="-1">Your interview</h2>';
    if (r) {
      const reviewing = r.complete && r.reviewing;
      const finished = r.complete && !reviewing;
      const progress = reviewing ? `Review ${r.reviewIndex + 1} of 5` : `Question ${r.index + 1} of 5`;
      const action = reviewing ? 'Continue review' : 'Resume interview';
      root.innerHTML = `${title}
        <p>${e(s.firm)} · ${levelNames[s.mode]}</p>
        <p class="pool-size">${finished ? 'Interview complete' : progress}</p>
        ${button(finished ? 'View debrief' : action)}
        <button type="button" class="small-action" data-action="${finished ? 'again' : 'restart'}">
          ${finished ? 'Set up another interview' : 'Discard this round'}
        </button>`;
      return;
    }
    root.innerHTML = `${title}
      <div class="interview-setup">
        <div>
          <label for="firmSelect">Target firm</label>
          <select id="firmSelect">${config.firms.map(firm =>
            `<option ${s.firm === firm ? 'selected' : ''}>${e(firm)}</option>`
          ).join('')}</select>
        </div>
        <div>
          <label for="modeSelect">Practice level</label>
          <select id="modeSelect">${Object.keys(modes).map(key =>
            `<option value="${key}" ${s.mode === key ? 'selected' : ''}>${levelNames[key]}</option>`
          ).join('')}</select>
        </div>
      </div>
      ${button('Start interview')}
      <details class="round-details">
        <summary>What to expect</summary>
        <p>${e(level.description)} ${e(level.pace)}</p>
        <p>5 questions from a pool of ${count} at this level, followed by a guided self-assessment.</p>
        <p>${e(config.note)}</p>
      </details>`;
  }

  function showQuestion(s){const r=s.round,q=question(r.ids[r.index]);root.innerHTML=`<div class="meta-line"><span>${e(s.firm)}</span><span class="pool-size">Question ${r.index+1} of 5</span></div>
    ${r.legacy?'<p class="muted">Saved round from the previous version. Your next round will use the new difficulty levels.</p>':''}
    <ol class="round-plan" aria-label="Interview progress">${r.ids.map((id,i)=>`<li class="${i<r.index?'done':i===r.index?'current':''}" ${i===r.index?'aria-current="step"':''}>${i+1}<span>${levels[question(id).level]}</span></li>`).join('')}</ol>
    <div class="meta-line"><span class="pill">${e(q.category)}</span></div><h2 id="questionTitle" tabindex="-1">${e(title(q,s))}</h2>
    <p class="muted">${e(q.expectation)}</p><label for="answerDraft">Your answer</label><textarea id="answerDraft" maxlength="5000" placeholder="Answer in your own words…" aria-describedby="answerMeta">${e(r.answers[r.index])}</textarea>
    <div class="answer-meta" id="answerMeta"><span>${memoryOnly?'Draft kept while this page is open.':'Draft saved in this tab.'}</span><span id="wordCount">${wordCount(r.answers[r.index])} words · no minimum</span></div>
    <p class="error" id="answerError" role="alert"></p><div class="interview-actions"><button type="button" class="button button-primary" data-action="next">${r.index===4?'Finish & review answers':'Save answer & continue'}</button>${r.index?'<button type="button" class="button button-ghost" data-action="back">Back</button>':''}<button type="button" class="button button-ghost" data-action="skip">Skip question</button></div>
    ${r.index===4?'<p class="muted" style="margin-top:12px">Next, compare your answers with the marking guides and build your self-assessment score.</p>':''}
    <details id="hintPanel" ${r.hints[r.index]?'open':''}><summary>Need a hint?</summary><p>${e(q.points[0].text)}. Explain it in your own words.</p><p class="muted">Hints help you learn and do not reduce your score.</p></details>
    <button type="button" class="small-action" data-action="restart">Discard this round</button>`;
    document.getElementById('hintPanel').addEventListener('toggle',event=>{if(event.target.open){r.hints[r.index]=true;save();}});
  }
  function rows(s){return s.round.ids.map((id,i)=>({q:question(id),answer:s.round.answers[i],hint:s.round.hints[i],feedback:review.feedback(question(id),s.round.answers[i],s.round.reviews[i])}));}
  const getReport=s=>review.report(s.round.ids.map(question),s.round.answers,s.round.reviews);
  function guideMarkup(q){return `<h4>${q.guide?'Answer guide':'Build a strong answer'}</h4>${q.guide?`<div class="example-answer">${e(q.guide)}</div>`:`<ol class="answer-outline">${q.points.map(p=>`<li>${e(p.text)}.</li>`).join('')}</ol>`}<p class="muted">${e(q.coach)} Correct alternative approaches and wording count too.</p>`;}
  function showReview(s){const r=s.round,i=r.reviewIndex,q=question(r.ids[i]),v=r.reviews[i]||{points:[],clarity:''},empty=!r.answers[i].trim();
    root.innerHTML=`<div class="meta-line"><span>${e(s.firm)}</span><span class="pool-size">Review ${i+1} of 5</span></div><h2 id="questionTitle" tabindex="-1">Check your answer.</h2><p class="intro">Use the guide to rate your answer in your own words.</p>
      <h3>${e(title(q,s))}</h3><p class="muted">${levels[q.level]} · ${e(q.expectation)}</p><h4>Your answer</h4><div class="user-answer review-draft">${e(r.answers[i])||'Skipped · 0 / 10'}</div>${guideMarkup(q)}
      ${empty?'<p class="review-note">This question was skipped, so it receives 0. Use the guide to try an answer in your next attempt.</p>':`<form id="reviewForm"><h3>What did your answer cover?</h3><p class="muted">Rate three checkpoints worth 3 points each, plus 1 point for clarity.</p>
      ${q.points.map((point,j)=>`<div class="review-field"><label for="point-${j}">${j+1}. ${e(point.text)}</label><select id="point-${j}" name="point${j}" required><option value="">Choose your assessment…</option>${Object.entries(review.labels).map(([key,label])=>`<option value="${key}" ${v.points[j]===key?'selected':''}>${label} · ${review.marks[key]}/3</option>`).join('')}</select></div>`).join('')}
      <div class="review-field"><label for="claritySelect">Could an interviewer follow your answer?</label><select id="claritySelect" name="clarity" required><option value="">Choose your assessment…</option><option value="clear" ${v.clarity==='clear'?'selected':''}>Clear and direct · 1/1</option><option value="developing" ${v.clarity==='developing'?'selected':''}>Understandable, needs tightening · 0.5/1</option><option value="unclear" ${v.clarity==='unclear'?'selected':''}>Hard to follow · 0/1</option></select></div></form>`}
      <p class="error" id="reviewError" role="alert"></p><div class="interview-actions"><button type="button" class="button button-primary" data-action="save-review">${i===4?'See my debrief':'Save review & continue'}</button>${i?'<button type="button" class="button button-ghost" data-action="review-back">Previous review</button>':''}</div>
      `;
  }
  function showReport(s){const r=s.round,g=getReport(s);if(!g){r.reviewing=true;showReview(s);return;}
    root.innerHTML=`<div class="meta-line"><span>${e(s.firm)}</span><span>${e(r.legacy?'Saved round':modes[s.mode].name)}</span></div><h2 id="questionTitle" tabindex="-1">Your interview debrief.</h2>${gradedSummary(g)}
      <h3>Review your five answers</h3>${rows(s).map((row,i)=>answerMarkup(row,i,s)).join('')}
      <div class="interview-actions"><button type="button" class="button button-primary" data-action="again">Start another round</button><button type="button" class="button button-ghost" data-action="retry">Improve these answers</button><button type="button" class="button button-ghost" data-action="download">Download report</button><button type="button" class="button button-ghost" data-action="copy">Copy report</button></div><p class="status" id="reportStatus" role="status"></p>${sourceMarkup()}`;
  }
  function gradedSummary(g){const mean=k=>(g.answers.reduce((n,a)=>n+a[k],0)/5).toFixed(1);const wins=g.answers.flatMap((a,i)=>a.strengths.slice(0,1).map(text=>`<li>${e(text)} <span class="muted">(Q${i+1})</span></li>`)).slice(0,3);const fixes=[...g.answers].sort((a,b)=>a.score-b.score).filter(a=>a.improvements.length||a.clarity<1).slice(0,3).map(a=>`<li>${e(a.next)} <span class="muted">(Q${g.answers.indexOf(a)+1})</span></li>`);
    return `<div class="report-top"><div class="report-score">${g.overall.toFixed(1)}<span> / 10</span></div><div><strong>Your self-assessment score</strong><p class="muted">Based on your ratings across all five answers.</p></div></div>
      <div class="score-breakdown"><div class="score-row"><span>Accurate checkpoint coverage</span><span>${mean('content')} / 9</span></div><div class="score-row"><span>Clarity</span><span>${mean('clarity')} / 1</span></div></div>
      <div class="report-columns"><div><h3>What went well</h3><p class="muted">You marked these points as covered accurately.</p><ul>${wins.join('')||'<li>No fully covered points yet. Start with one checkpoint in the guides below.</li>'}</ul></div><div><h3>What to work on</h3><p class="muted">Prioritised from your review, starting with your lowest-scoring answers.</p><ul>${fixes.join('')||'<li>You marked every checkpoint as covered. Practise without the guide, then move up a level when ready.</li>'}</ul></div></div>`;
  }
  function answerMarkup(row,i,s){const f=row.feedback;return `<details class="report-review"><summary><span>${i+1}. ${e(title(row.q,s))}</span><b>${f.score.toFixed(1)} / 10</b></summary><p class="muted">${levels[row.q.level]} · ${e(row.q.category)}${row.hint?' · Hint used, no penalty':''} · Self-assessed</p><h4>Your answer</h4><div class="user-answer">${e(row.answer)||'No answer submitted.'}</div>
    <div class="answer-scores"><span>Checkpoint coverage ${f.content}/9</span><span>Clarity ${f.clarity}/1</span></div>
    <h4>What went well · your review</h4>${f.strengths.length?list(f.strengths):'<p class="muted">No points marked as fully covered.</p>'}
    <h4>What to fix & why</h4>${f.improvements.length?`<ul class="improvement-list">${f.improvements.map(x=>`<li><strong>${e(x.criterion)}</strong><p>${e(review.labels[x.status])}. ${e(x.why)}</p><p><strong>Next revision:</strong> ${e(x.action)}</p></li>`).join('')}</ul>`:'<p>You marked all three checkpoints as covered accurately.</p>'}
    ${f.clarity<1&&!f.skipped?'<p class="review-note">Clarity: lead with the answer, then explain your reason. Trim repetition and define unfamiliar terms.</p>':''}
    <h4>Your checkpoint marks</h4><ul class="checklist">${f.points.map((status,j)=>`<li class="${status==='met'?'matched':'missing'}"><strong>${review.labels[status]} · ${review.marks[status]}/3</strong><span>${e(row.q.points[j].text)}</span></li>`).join('')}</ul>${guideMarkup(row.q)}<h4>Your next practice</h4><p>${e(f.next)}</p><button type="button" class="small-action" data-action="edit-review" data-index="${i}">Change this assessment</button></details>`;}
  function render() {
    state.selectedPath = activePath;
    const s = current();
    save();
    if (!s.round) inRound = false;
    document.body.classList.toggle('in-round', inRound);
    document.getElementById('helpSources').innerHTML = sourceMarkup();
    if (!inRound) showSetup(s);
    else if (!s.round.complete) showQuestion(s);
    else if (s.round.reviewing) showReview(s);
    else showReport(s);
  }

  function returnHome() {
    inRound = false;
    render();
    document.getElementById(`tab-${activePath}`).focus({preventScroll:true});
    window.scrollTo(0, 0);
  }

  document.getElementById('leave').addEventListener('click', returnHome);
  document.querySelector('.brand').addEventListener('click', event => {
    event.preventDefault();
    returnHome();
  });
  function rememberDraft(){const t=document.getElementById('answerDraft');if(t&&current().round){current().round.answers[current().round.index]=t.value;save();}}
  function advance(skip=false){const s=current(),r=s.round;if(!r||r.complete)return;rememberDraft();if(!skip&&!r.answers[r.index].trim()){document.getElementById('answerError').textContent='Write an answer, or choose “Skip question”.';document.getElementById('answerDraft').focus();return;}
    if(skip){r.answers[r.index]='';r.skipped[r.index]=true;}else r.skipped[r.index]=false;if(r.index===4){r.complete=true;r.reviewing=true;r.reviewIndex=0;}else r.index++;save();render();focusQuestion();}
  function textReport(s){const g=getReport(s);return `DeskReady interview debrief\nPath: ${configs[activePath].name}\nTarget: ${s.firm}\nLevel: ${s.round.legacy?'Saved round':modes[s.mode].name}\nSelf-assessment: ${g.overall.toFixed(1)}/10\nBased on your own checkpoint selections, not automated grading.\n\n`+rows(s).map((r,i)=>`QUESTION ${i+1}\n${title(r.q,s)}\nYOUR ANSWER\n${r.answer||'[Skipped]'}\n\nSCORE: ${r.feedback.score}/10\nCHECKPOINTS\n${r.q.points.map((p,j)=>review.labels[r.feedback.points[j]]+': '+p.text).join('\n')}\nClarity: ${r.feedback.clarity}/1\n\nANSWER GUIDE\n${r.q.guide||r.q.points.map(p=>p.text).join('. ')}\n${r.q.coach}\n\nNEXT PRACTICE\n${r.feedback.next}`).join('\n\n---\n\n');}
  function rememberReview(){const r=current().round,form=document.getElementById('reviewForm');if(form)r.reviews[r.reviewIndex]={points:[0,1,2].map(j=>form.elements['point'+j].value),clarity:form.elements.clarity.value};save();}
  root.addEventListener('input',event=>{if(event.target.id==='answerDraft'){rememberDraft();document.getElementById('wordCount').textContent=`${wordCount(event.target.value)} words · no minimum`;document.getElementById('answerError').textContent='';}});
  root.addEventListener('change',event=>{const s=current();if(s.round){if(event.target.closest('#reviewForm'))rememberReview();return;}if(event.target.id==='firmSelect')s.firm=event.target.value;if(event.target.id==='modeSelect')s.mode=event.target.value;save();if(event.target.id==='modeSelect'){render();document.getElementById('modeSelect').focus();}});
  root.addEventListener('click',async event=>{const button=event.target.closest('[data-action]');if(!button)return;const action=button.dataset.action,s=current();
    if(action==='resume'){
      inRound = true;
      render();
      focusQuestion();
    }
    if(action==='start')start();
    if(action==='next')advance();
    if(action==='skip'){const draft=document.getElementById('answerDraft').value;if(!draft.trim()||confirm('Skip this question and clear its draft?'))advance(true);}
    if(action==='back'){rememberDraft();s.round.index--;save();render();focusQuestion();}
    if (action === 'again' || action === 'restart') {
      if (action === 'restart' && !confirm('Discard this round and its answers? Question history will be kept.')) return;
      delete s.round;
      render();
      document.getElementById('firmSelect').focus({preventScroll:true});
      document.getElementById('practice').scrollIntoView({block:'nearest'});
    }
    if(action==='retry'){s.round.reviews=Array(5).fill(null);s.round.reviewing=false;s.round.complete=false;s.round.index=0;save();render();focusQuestion();}
    if(action==='save-review'){
      rememberReview();const r=s.round,form=document.getElementById('reviewForm');
      if(form&&!form.reportValidity()){document.getElementById('reviewError').textContent='Choose an assessment for each checkpoint and clarity before continuing.';return;}
      if(r.reviewIndex<4)r.reviewIndex++;else{const first=r.answers.findIndex((a,i)=>a.trim()&&!review.isComplete(r.reviews[i]));if(first!==-1)r.reviewIndex=first;else r.reviewing=false;}
      save();render();focusQuestion();
    }
    if(action==='review-back'){rememberReview();s.round.reviewIndex--;save();render();focusQuestion();}
    if(action==='edit-review'){s.round.reviewIndex=Number(button.dataset.index);s.round.reviewing=true;save();render();focusQuestion();}
    if(action==='download'){const url=URL.createObjectURL(new Blob([textReport(s)],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`deskready-${activePath}-interview.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);document.getElementById('reportStatus').textContent='Report downloaded.';}
    if(action==='copy'){try{await navigator.clipboard.writeText(textReport(s));document.getElementById('reportStatus').textContent='Report copied.';}catch{document.getElementById('reportStatus').textContent='Clipboard unavailable. Use Download report instead.';}}
  });
  window.DeskReadyInterview={render,start,selectQuestions,bank,modes,textReport:()=>textReport(current()),report:()=>current().round?.complete?rows(current()):null};
  const mc=document.modelContext;
  if(mc?.registerTool){const life=new AbortController();window.addEventListener('pagehide',()=>life.abort(),{once:true});const register=t=>{try{Promise.resolve(mc.registerTool(t,{signal:life.signal})).catch(()=>{});}catch{}};
    register({name:'choose_career_path',description:'Select a career path while preserving saved answers.',inputSchema:{type:'object',properties:{path:{type:'string',enum:pathKeys}},required:['path'],additionalProperties:false},async execute(input){if(!selectPath(input.path))throw new Error('Unknown path.');return {path:activePath};}});
    register({name:'start_interview_practice',description:'Start or resume a five-question interview.',inputSchema:{type:'object',properties:{path:{type:'string',enum:pathKeys}},required:['path'],additionalProperties:false},async execute(input){if(!selectPath(input.path))throw new Error('Unknown path.');if(current().round){inRound=true;render();focusQuestion();}else start();return{path:activePath,mode:current().mode};}});
    register({name:'show_interview_outline',description:'Show a hint during practice or checkpoints after completion.',inputSchema:{type:'object',properties:{},additionalProperties:false},async execute(){const s=current();if(!s.round)throw new Error('Start an interview first.');if(s.round.complete)return{outlines:rows(s).map(r=>r.q.points.map(p=>p.text))};if(!inRound){inRound=true;render();}document.getElementById('hintPanel').open=true;s.round.hints[s.round.index]=true;save();return{hint:question(s.round.ids[s.round.index]).points[0].text};}});
    register({name:'open_learning_lesson',description:'Open an existing short lesson.',inputSchema:{type:'object',properties:{path:{type:'string',enum:pathKeys},lessonId:{type:'string'}},required:['path','lessonId'],additionalProperties:false},async execute(input){if(!Object.hasOwn(paths,input.path)||!paths[input.path].lessons.some(l=>l.id===input.lessonId))throw new Error('Unknown lesson.');selectPath(input.path);openLesson(input.lessonId);return{path:activePath,lesson:input.lessonId};}});
  }
  render();
})();
