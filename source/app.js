(() => {
'use strict';
const lessons=window.GED_LESSONS, units=window.GED_UNITS;
const subjectFlow=window.GED_SUBJECT_FLOW, subjects=subjectFlow.subjects;
const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='ged-pathway:v1';
const blank=()=>({version:1,completed:[],last:null,selectedSubject:null,lastBySubject:{},answers:{},activities:{},highlights:{},settings:{size:100,guide:false,guidePosition:40}});
let storageOK=true, state=blank(), highlightMode=false, currentScreen='', pendingSelection=null, toastTimer, selectionTimer;
const lessonById=id=>lessons.find(l=>l.id===id), unitById=id=>units.find(u=>u.id===id);
const screenValid=key=>{const [id,step]=key.split('/');return !!lessonById(id)&&/^\d+$/.test(step)&&Number(step)<lessonById(id).steps.length;};
function clean(raw){
 if(!raw||raw.version!==1)throw new Error('This is not a GED Pathway backup.');
 const next=blank();
 next.completed=[...new Set((Array.isArray(raw.completed)?raw.completed:[]).filter(id=>lessonById(id)))];
 if(raw.last&&lessonById(raw.last.id)&&Number.isInteger(raw.last.step))next.last={id:raw.last.id,step:Math.max(0,Math.min(raw.last.step,lessonById(raw.last.id).steps.length))};
 Object.assign(next,subjectFlow.restore(raw,lessons));
 for(const [key,value] of Object.entries(raw.activities||{})){
  if(!screenValid(key)||!['done','skipped'].includes(value))continue;
  const [id,n]=key.split('/');
  if(lessonById(id).steps[Number(n)].kind==='resource')next.activities[key]=value;
 }
 for(const [key,val] of Object.entries(raw.answers||{})){
  if(!screenValid(key))continue;
  const [id,n]=key.split('/'),s=lessonById(id).steps[Number(n)];
  if(s.kind==='quiz'&&Number.isInteger(val?.selected)&&val.selected>=0&&val.selected<s.choices.length)next.answers[key]={selected:val.selected,checked:val.checked===true};
 }
 for(const [key,val] of Object.entries(raw.highlights||{})){
  if(!screenValid(key)||!Array.isArray(val))continue;
  next.highlights[key]=[];
  for(const h of val.slice(0,200).filter(h=>h&&/^b\d+$/.test(h.block)&&Number.isInteger(h.start)&&Number.isInteger(h.end)&&h.start>=0&&h.end>h.start&&h.end<=20000&&typeof h.quote==='string'&&h.quote.length===h.end-h.start)){
   next.highlights[key]=next.highlights[key].filter(old=>old.block!==h.block||old.end<=h.start||old.start>=h.end);
   next.highlights[key].push({block:h.block,start:h.start,end:h.end,quote:h.quote});
  }
 }
 next.settings.size=[100,110,120,130].includes(raw.settings?.size)?raw.settings.size:100;
 next.settings.guide=raw.settings?.guide===true;
 next.settings.guidePosition=Number.isFinite(raw.settings?.guidePosition)?Math.max(0,Math.min(100,raw.settings.guidePosition)):40;
 return next;
}
try{const stored=localStorage.getItem(KEY);if(stored)state=clean(JSON.parse(stored));}catch{storageOK=false;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;}catch{storageOK=false;notify('Browser storage is unavailable. Export your progress to keep it.');}}
function notify(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').hidden=false;toastTimer=setTimeout(()=>{$('#toast').hidden=true;},4500);}
function go(hash){if(location.hash===hash)render();else location.hash=hash;}
function nextLesson(code=state.selectedSubject,excludeId){return subjectFlow.next(state,lessons,code,excludeId);}
function rememberLesson(l,step){state.last={id:l.id,step};state.lastBySubject[l.unit[0]]={id:l.id,step};state.selectedSubject=l.unit[0];save();}
function subjectCourse(code){return unitById(subjectFlow.subject(code)?.firstUnit)?.resources.find(r=>r.provider==='USAHello')?.url;}
const done=id=>state.completed.includes(id);
const external=(url,label,cls='text-link')=>`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="sr-only"> (opens in a new tab)</span></a>`;
function home(){
 const selected=subjectFlow.subject(state.selectedSubject),next=nextLesson(),saved=state.lastBySubject[state.selectedSubject];
 const started=next&&saved?.id===next.id,step=started?Math.min(saved.step,next.steps.length-1):0;
 const available=selected?lessons.filter(l=>l.unit[0]===selected.id):[];
 const picker=`<fieldset class="subject-picker"><legend>Pick a subject</legend><div class="subject-options">${subjects.map(s=>`<button class="subject-option" data-subject="${s.id}" aria-pressed="${s.id===state.selectedSubject}">${esc(s.name)}</button>`).join('')}</div></fieldset>`;
 let card='';
 if(selected){
  const title=next?next.title:available.length?`${selected.name} sessions studied`:`Start with ${selected.name}`;
  const description=next?next.description:available.length?'Review a lesson or explore more topics in this subject.':'The free class and topic pathway are ready. In-app lessons for this subject are being prepared.';
  const action=next?`<a class="primary full" href="#/lesson/${next.id}/${step}">${started?'Continue lesson':'Begin lesson'}</a>`:available.length?`<a class="primary full" href="#/pathway/${selected.id}">Explore ${esc(selected.name)}</a>`:external(subjectCourse(selected.id),`Open free ${selected.name} class`,'primary full');
  card=`<section class="next-card" aria-labelledby="next-title"><span class="pill">${esc(selected.name)}</span><h2 id="next-title">${esc(title)}</h2><p class="muted">${esc(description)}</p>${action}<a class="text-link subject-path-link" href="#/pathway/${selected.id}">See the ${esc(selected.name)} pathway</a></section>`;
 }
 return `<div class="home-layout ${selected?'':'awaiting-subject'}"><section class="home-intro"><p class="eyebrow">Your GED, your choice</p><h1>What would you<br>like to study?</h1><p class="lede">Start with any subject. Switch whenever you want; your place in each subject stays saved.</p>${picker}</section>${card}</div><div class="calm-line"><span class="seed" aria-hidden="true"></span><p>Learn a little. Watch an example. Try it yourself.<br>Free lessons and videos are part of your path.</p></div><p class="small muted">${storageOK?'Your progress saves automatically on this browser.':'Storage is unavailable. Use Reading tools to export a progress backup.'}</p>`;
}
function pathway(preferred){
 if(subjectFlow.subject(preferred)){state.selectedSubject=preferred;save();}
 return `<div class="narrow"><div class="page-intro"><p class="eyebrow">The bigger picture</p><h1>Your learning pathway</h1><p class="lede">Choose any subject. Each unit includes a guided session with a matched free lesson, focused practice and a check here.</p><a class="text-link" href="#/home">Choose what to study now</a></div>${subjects.map(({id:code,name,description:desc})=>`<details class="subject" ${code===state.selectedSubject?'open':''}><summary><span>${name}<small>${desc}</small></span></summary><div class="unit-list">${units.filter(u=>u.id[0]===code).map(u=>{const ready=lessons.filter(l=>l.unit===u.id);return `<a class="unit-link" href="#/unit/${u.id}"><div class="unit-code">${u.id}</div><span><strong>${esc(u.title)}</strong><small class="${ready.length?'ready':''}">${ready.length?`${ready.filter(l=>!l.guided).length?ready.filter(l=>!l.guided).length+' starter lessons + ':''}guided session`:'Unit plan'}</small></span></a>`;}).join('')}</div></details>`).join('')}<p class="small muted">You can study the subjects in any order. Helpful foundations are there to revisit when you need them.</p></div>`;
}
function unitPage(id){
 const u=unitById(id);if(!u)return home();
 const subject=subjectFlow.subject(u.id[0]);state.selectedSubject=subject.id;save();
 const available=lessons.filter(l=>l.unit===id),guided=available.find(l=>l.guided);
 const saved=state.lastBySubject[subject.id];
 return `<div class="narrow"><a class="back-link" href="#/pathway/${subject.id}">Back to ${esc(subject.name)}</a><div class="page-intro"><p class="eyebrow">${esc(u.subject)} · ${u.id}</p><h1>${esc(u.title)}</h1><p class="lede">${esc(u.objective)}</p></div><p class="small muted">Follow the sessions below, one activity at a time. Free lessons and videos open at the point you need them.</p>
 <div class="lesson-list">${available.map(l=>`<a class="lesson-link" href="#/lesson/${l.id}/${saved?.id===l.id&&!done(l.id)?Math.min(saved.step,l.steps.length-1):0}"><span class="lesson-dot" aria-hidden="true">${done(l.id)?'✓':'·'}</span><span><strong>${esc(l.title)}</strong><small>${done(l.id)?'Studied · revisit any time':l.guided?'Guided session · free lesson, practice & check':esc(l.description)}</small></span></a>`).join('')}</div>
 ${guided?`<details class="detail-box"><summary>Inside the guided session</summary><ol class="activity-outline">${guided.steps.map((step,i)=>`<li><a href="#/lesson/${guided.id}/${i}">${esc(step.title)}</a>${step.resource?`<small>${esc(step.resource.provider)}</small>`:''}</li>`).join('')}</ol></details>`:''}
 ${u.prerequisites.length?`<details class="detail-box"><summary>Helpful foundations</summary><p class="small muted">Review when you need it. You can start this unit in any order.</p>${u.prerequisites.map(key=>`<a class="source-link" href="#/unit/${key}">${esc(unitById(key)?.title||key)}</a>`).join('')}</details>`:''}
 <details class="detail-box"><summary>The full unit plan</summary><p class="small muted">The guided session starts with one key skill. Use this plan and your book to continue through the broader unit.</p><ul>${u.steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ul></details>
 <details class="detail-box"><summary>More practice for this unit</summary><p class="small muted">Your guided session already includes selected activities. Use these broader lessons when you are ready for more.</p>${u.resources.filter(r=>!r.url.includes('youtube.com')).map(r=>`${external(r.url,r.provider,'source-link')}<p class="small muted">${esc(r.selection)}</p>`).join('')}</details>
 <details class="detail-box"><summary>Where it fits in your book</summary><p class="small muted">Kaplan GED Test Prep 2022–2023. These are PDF viewer pages, not printed page numbers. Boundary pages can contain adjacent topics.</p>${u.book.map(b=>`<p class="small"><strong>${esc(b.title)}</strong><br>PDF pages ${b.start}–${b.end}</p>`).join('')}</details></div>`;
}
function resources(){
 const cards=[['USAHello','Free, self-paced classes across all four GED subjects. Use the topic that matches your current lesson.','https://classroom.usahello.org/ged/','Explore the free classes'],['Light & Salt Learning','Math explanations and practice. This link opens the public Math Crash Course; paid products are separate.','https://www.gedmathcrashcourse.com/ged-math-crash-course','Open the math course'],['Essential Education','Public study guides for a second explanation and a subject overview. Its paid course is optional.','https://blog.essentialed.com/students/ged-study-guide','Read the study guides'],['labvfff’s study resources','Community advice on reading, practice and preparing for the GED. Treat readiness estimates as advice, not official scoring rules.','https://www.reddit.com/user/labvfff/comments/1gxu6g7/comment/lymm6st/','Browse the resource index']];
 return `<div class="narrow"><div class="page-intro"><p class="eyebrow">Extra help, when you need it</p><h1>A few good resources</h1><p class="lede">Your lessons already include selected videos and course activities. This shelf is here when you want another explanation.</p></div>${cards.map(([title,desc,url,label])=>`<section class="resource-card"><h2>${title}</h2><p>${desc}</p>${external(url,label)}</section>`).join('')}<details class="detail-box"><summary>YouTube demonstrations</summary><p class="small muted">Videos from The Organic Chemistry Tutor, Get Sum Math, Light & Salt Learning and Test Prep Champions appear as steps in matching guided sessions. Play them here or open YouTube. Each step tells you what to focus on before practicing.</p><a class="text-link" href="#/pathway">Find videos by topic</a></details><details class="detail-box"><summary>Official guidance and optional practice</summary>${external('https://www.ged.com/educators-admins/teaching/classroom-materials/study-guides.html','Official GED study guides','source-link')}${external('https://www.ged.com/study/ged-ready.html','GED Ready official practice','source-link')}<p class="small muted">GED Ready is a paid, optional readiness check. Small lesson quizzes in this app do not predict a GED score.</p>${external('https://readtheory.org/','ReadTheory comprehension practice','source-link')}<p class="small muted">Optional account-based practice. The free plan currently allows four quizzes per student per week.</p></details><p class="book-ref">Resource information checked 6 December 2026. Primary book: Caren Van Slyke, Kaplan GED Test Prep 2022–2023. Starter teaching, examples and illustrations are original.</p></div>`;
}
function visual(v){
 if(!v)return '';
 let shapes='',caption='',height=130;
 const circle=(x,y,color='#267868')=>`<circle cx="${x}" cy="${y}" r="10" fill="${color}"/>`;
 const txt=(x,y,text,size=15)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="#284747" font-family="system-ui,sans-serif" font-size="${size}">${esc(text)}</text>`;
 if(v.type==='dots'){
  v.groups.forEach((n,g)=>{const center=v.groups.length===1?180:g===0?85:275;for(let i=0;i<n;i++)shapes+=circle(center+(i-(n-1)/2)*28,42,g?'#ad782f':'#267868');shapes+=txt(center,92,v.labels[g]);});
  if(v.sign)shapes+=txt(180,49,v.sign,26);caption=v.groups.length>1?`${v.groups[0]} dots and ${v.groups[1]} dots, shown in separate groups.`:`A group of ${v.groups[0]} dots.`;
 }else if(v.type==='line'){
  const dx=300/(v.end-v.start),x=n=>30+(n-v.start)*dx;
  shapes+='<path d="M30 78H330" stroke="#718885" stroke-width="1.5"/>';
  for(let n=v.start;n<=v.end;n++){shapes+=`<path d="M${x(n)} 72v12" stroke="#718885" stroke-width="1.5"/>`+txt(x(n),108,n);if(v.focus?.includes(n))shapes+=circle(x(n),78);}
  if(v.jumps){for(let i=0;i<v.jumps;i++){const a=x(v.jumpFrom+i),b=x(v.jumpFrom+i+1);shapes+=`<path d="M${a} 68Q${(a+b)/2} 5 ${b} 68l-6-8m6 8 1-10" fill="none" stroke="#267868" stroke-width="2.4"/>`+txt((a+b)/2,24,'+1',13);}caption=`Start at ${v.jumpFrom}. Take ${v.jumps} steps to the right and land on ${v.jumpFrom+v.jumps}.`;}else caption=`Number line from ${v.start} to ${v.end}. Numbers grow larger to the right.`;
 }else if(v.type==='place'){
  height=190;shapes+=txt(90,20,'TENS',13)+txt(265,20,'ONES',13);
  for(let t=0;t<v.tens;t++){const x=60+t*30;for(let i=0;i<10;i++)shapes+=`<rect x="${x}" y="${35+i*10}" width="20" height="9" rx="1" fill="#267868"/>`;}
  for(let i=0;i<v.ones;i++)shapes+=`<rect x="${210+i%3*28}" y="${55+Math.floor(i/3)*28}" width="20" height="20" rx="3" fill="#ad782f"/>`;
  shapes+=txt(85,170,`${v.tens} tens = ${v.tens*10}`)+txt(260,170,`${v.ones} ones = ${v.ones}`);caption=`${v.tens} groups of ten and ${v.ones} single units make ${v.tens*10+v.ones}.`;
 }else if(v.type==='take'){
  for(let i=0;i<v.total;i++){const x=80+i*50;shapes+=circle(x,50,i>=v.total-v.remove?'#b9c9c2':'#267868');if(i>=v.total-v.remove)shapes+=`<path d="M${x-14} 35l28 30" stroke="#8b5b3b" stroke-width="2.5"/>`;}
  caption=`${v.total} dots, with ${v.remove} crossed out. ${v.total-v.remove} remain.`;shapes+=txt(180,105,`${v.total-v.remove} remain`);
 }else if(v.type==='fraction'){
  height=120;
  for(let i=0;i<v.parts;i++)shapes+=`<rect x="${25+i*310/v.parts}" y="20" width="${310/v.parts-3}" height="55" rx="3" fill="${i<v.selected?'#267868':'#e7f2ed'}" stroke="#267868"/>`;
  shapes+=txt(180,105,`${v.selected} of ${v.parts} equal parts`);caption=`${v.selected}/${v.parts}: ${v.selected} part shaded in a whole divided into ${v.parts} equal parts.`;
 }else if(v.type==='experiment'){
  height=190;
  shapes+='<rect x="10" y="15" width="160" height="135" rx="14" fill="#e7f2ed"/><rect x="190" y="15" width="160" height="135" rx="14" fill="#f8f1e5"/>';
  shapes+=txt(90,46,'CHANGE',13)+txt(90,82,'Towel brand',16)+txt(90,125,'Independent',13)+txt(270,46,'MEASURE',13)+txt(270,82,'Water absorbed',16)+txt(270,125,'Dependent',13);
  caption='Change the towel brand; measure the water absorbed. Keep the piece size and procedure the same.';
 }else if(v.type==='branches'){
  height=195;
  [['Legislative','Makes laws'],['Executive','Carries out laws'],['Judicial','Interprets laws']].forEach(([name,job],i)=>{shapes+=`<rect x="8" y="${i*63+3}" width="344" height="52" rx="10" fill="#e7f2ed"/>`+txt(88,i*63+35,name,14)+txt(255,i*63+35,job,14);});
  caption='The three federal branches have different main responsibilities and can check one another’s power.';
 }else if(v.type==='rectangle'){
  height=165;
  for(let y=0;y<v.height;y++)for(let x=0;x<v.width;x++)shapes+=`<rect x="${55+x*50}" y="${25+y*42}" width="48" height="40" fill="#e7f2ed" stroke="#267868"/>`;
  shapes+=txt(180,145,`${v.width} × ${v.height} = ${v.width*v.height} square units`);
  caption=`A rectangle made of ${v.height} rows of ${v.width} unit squares.`;
 }else if(v.type==='groups'){
  height=v.rows*58+15;
  for(let row=0;row<v.rows;row++){shapes+=`<rect x="65" y="${row*58+5}" width="230" height="45" rx="14" fill="#eaf4ef"/>`;for(let i=0;i<v.each;i++)shapes+=circle(180+(i-(v.each-1)/2)*34,row*58+27);}
  caption=`${v.rows} equal groups with ${v.each} in each group, ${v.rows*v.each} altogether.`;
 }
 return `<figure><svg viewBox="0 0 360 ${height}" role="img" aria-label="${esc(caption)}">${shapes}</svg><figcaption>${esc(caption)}</figcaption></figure>`;
}
function lessonPage(id,index){
 const l=lessonById(id);if(!l)return home();
 index=Math.max(0,Math.min(Number.isFinite(index)?index:0,l.steps.length));
 if(index===l.steps.length)return finishPage(l);
 const s=l.steps[index],key=`${id}/${index}`,answer=state.answers[key];
 currentScreen=key;rememberLesson(l,index);
 let blockNo=0;const block=(html,cls='')=>`<p data-block="b${blockNo++}"${cls?` class="${cls}"`:''}>${html}</p>`;
 let content='';
 if(s.passage)content+=block(s.passage,'passage');
 content+=(s.body||[]).map(t=>block(t)).join('');
 content+=visual(s.visual);
 if(s.equation)content+=block(esc(s.equation),'equation');
 if(s.after)content+=block(s.after);
 if(s.callout)content+=`<div class="callout">${block(s.callout)}</div>`;
 if(s.kind==='resource'){
  const r=s.resource,status=state.activities[key];
  content+=`<p class="activity-provider">${esc(r.provider)}</p>${r.sourceTitle?`<p class="small muted">${esc(r.sourceTitle)}</p>`:''}${block(esc(r.task))}`;
  if(r.videoId)content+=`<div class="video-slot"><button class="video-load full" data-video="${esc(r.videoId)}">Play lesson video</button></div>${external(r.url,'Open on YouTube','text-link')}`;
  else content+=external(r.url,r.provider.startsWith('labvfff')?'Read the community advice':r.provider==='Essential Education'?'Open the free study guide':'Open this free lesson','primary full activity-open');
  content+=`<div class="callout">${block(esc(r.stop))}</div>${block('When you are ready, return to this tab and choose “I’ve finished.” Your place stays saved.','small muted')}${status?`<p class="activity-status" role="status">${status==='done'?'You marked this activity finished.':'You skipped this activity. You can revisit it whenever you like.'}</p>`:''}`;
 }
 if(s.kind==='quiz')content+=`${block(esc(s.question))}<div class="choice-list" role="group" aria-label="Choose an answer">${s.choices.map((choice,i)=>`<button class="choice" data-choice="${i}" aria-pressed="${answer?.selected===i}"><span class="letter" aria-hidden="true">${String.fromCharCode(65+i)}</span><span>${esc(choice)}</span></button>`).join('')}</div>${answer?.checked?`<div class="answer-feedback ${answer.selected===s.answer?'correct':''}" role="status"><strong>${answer.selected===s.answer?'That’s right.':'A useful place to pause.'}</strong>${block(esc(answer.selected===s.answer?s.explanation:s.hint))}${answer.selected!==s.answer?`<details class="answer-detail"><summary>See the explanation</summary><p><strong>Answer: ${esc(s.choices[s.answer])}</strong>${esc(s.explanation)}</p></details><p class="small">You can choose another answer and check again, or continue and revisit this idea later.</p>`:''}</div>`:`<button class="primary choice-check" id="check-answer" ${answer===undefined?'disabled':''}>Check answer</button>`}`;
 const canContinue=s.kind!=='quiz'||answer?.checked;
 return `<div class="reading-shell"><div class="lesson-top"><a href="#/unit/${l.unit}">${esc(subjectFlow.subject(l.unit[0]).name)} · ${l.unit}</a><span>Step ${index+1} of ${l.steps.length}</span></div><div class="progress-track" role="progressbar" aria-label="Lesson progress" aria-valuemin="0" aria-valuemax="${l.steps.length}" aria-valuenow="${index}"><div class="progress-fill" style="width:${index/l.steps.length*100}%"></div></div>${highlightMode?'<div class="highlight-hint"><span>Tap a paragraph to highlight it.</span><button id="stop-highlighting">Done</button></div>':''}<article class="reading-card"><p class="eyebrow">${s.kind==='quiz'?'Try it yourself':s.kind==='resource'?'Your next activity':'Learn & see'}</p><h1>${esc(s.title)}</h1><div class="reading-content">${content}</div></article><div class="lesson-actions"><button class="secondary" id="previous-step">${index===0?'Overview':'Previous'}</button><button class="primary" id="next-step" ${!canContinue?'disabled':''}>${s.kind==='resource'?'I’ve finished':index===l.steps.length-1?'Mark as studied':'Continue'}</button></div>${s.kind==='resource'?'<button class="text-link skip-activity" id="skip-activity">Skip for now</button>':''}<p class="progress-note">${storageOK?'Your place saves as you go.':'Storage unavailable. Export progress from Reading tools.'}</p></div>`;
}
function finishPage(l){
 currentScreen='';
 const subject=subjectFlow.subject(l.unit[0]),next=nextLesson(subject.id,l.id);
 const unfinished=l.steps.map((step,i)=>({step,i})).filter(({step,i})=>step.kind==='resource'&&state.activities[`${l.id}/${i}`]!=='done');
 state.selectedSubject=subject.id;save();
 return `<div class="narrow"><div class="reading-card"><div class="finish-icon" aria-hidden="true">✓</div><p class="eyebrow">${done(l.id)?'Session studied':'Session overview'}</p><h1>${esc(l.title)}</h1><p class="completed-summary">Explain the idea in your own words, then try it again another time.</p><p class="muted small">This records a session you studied, not completion of the whole unit or a predicted GED score.</p>${unfinished.length?`<details class="detail-box"><summary>${unfinished.length} activit${unfinished.length===1?'y':'ies'} to revisit</summary><p class="small muted">Activities you skipped or have not marked finished stay available.</p>${unfinished.map(({step,i})=>`<a class="source-link" href="#/lesson/${l.id}/${i}">${esc(step.title)}</a>`).join('')}</details>`:''}<div class="lesson-list">${next?`<a class="primary full" href="#/lesson/${next.id}/0">Next: ${esc(next.title)}</a>`:`<a class="primary full" href="#/pathway/${subject.id}">Explore ${esc(subject.name)}</a>`}<a class="secondary full" href="#/lesson/${l.id}/0">Review this lesson</a></div><a class="text-link" href="#/home">Choose another subject</a></div><p class="book-ref">Book alignment: Kaplan GED Test Prep 2022–2023, PDF viewer page ${l.book}. Continue with the broader skills in <a href="#/unit/${l.unit}">the unit plan</a>.</p></div>`;
}
function route(){const parts=(location.hash||'#/home').slice(2).split('/');return {page:parts[0],id:parts[1],step:Number.parseInt(parts[2],10)||0};}
function render(options={}){
 const r=route();currentScreen='';pendingSelection=null;$('#selection-toolbar').hidden=true;
 let html=r.page==='pathway'?pathway(r.id):r.page==='resources'?resources():r.page==='unit'?unitPage(r.id):r.page==='lesson'?lessonPage(r.id,r.step):home();
 $('#main').innerHTML=html;
 const active=r.page==='resources'?'resources':['pathway','unit'].includes(r.page)?'pathway':'home';
 document.querySelectorAll('[data-nav]').forEach(a=>{if(a.dataset.nav===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 document.body.classList.toggle('highlight-mode',highlightMode);
 document.documentElement.style.setProperty('--scale',state.settings.size/100);
 const heading=$('#main h1');document.title=`${heading?.textContent||'Learn'} · GED Pathway`;
 paintHighlights();syncTools();
 if(!options.keepScroll){window.scrollTo(0,0);$('#main').focus({preventScroll:true});}
}
$('#main').addEventListener('click',e=>{
 const r=route(),l=lessonById(r.id),key=currentScreen;
 const subjectButton=e.target.closest('[data-subject]');
 if(subjectButton&&subjectFlow.subject(subjectButton.dataset.subject)){state.selectedSubject=subjectButton.dataset.subject;save();render({keepScroll:true});$(`[data-subject="${state.selectedSubject}"]`).focus({preventScroll:true});$('.next-card')?.scrollIntoView({block:'nearest',behavior:'auto'});return;}
 const video=e.target.closest('[data-video]');
 if(video&&l?.steps[r.step]?.resource?.videoId===video.dataset.video){
  const frame=document.createElement('iframe');frame.src=`https://www.youtube-nocookie.com/embed/${video.dataset.video}?playsinline=1&rel=0`;
  frame.title=l.steps[r.step].resource.sourceTitle||l.steps[r.step].title;
  frame.allow='accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
  video.parentElement.replaceChildren(frame);frame.focus();return;
 }
 const choice=e.target.closest('[data-choice]');
 if(choice&&l){state.answers[key]={selected:Number(choice.dataset.choice),checked:false};save();render({keepScroll:true});$('.choice[aria-pressed="true"]')?.focus({preventScroll:true});return;}
 if(e.target.closest('#check-answer')&&state.answers[key]){state.answers[key].checked=true;save();render({keepScroll:true});const feedback=$('.answer-feedback');feedback?.setAttribute('tabindex','-1');feedback?.focus({preventScroll:true});feedback?.scrollIntoView({block:'nearest',behavior:'auto'});return;}
 if((e.target.closest('#next-step')||e.target.closest('#skip-activity'))&&l){
  if(l.steps[r.step]?.kind==='resource'){state.activities[key]=e.target.closest('#skip-activity')?'skipped':'done';save();}
  if(r.step===l.steps.length-1){if(!done(l.id))state.completed.push(l.id);rememberLesson(l,l.steps.length);}
  go(`#/lesson/${l.id}/${r.step+1}`);return;
 }
 if(e.target.closest('#previous-step')&&l){go(r.step>0?`#/lesson/${l.id}/${r.step-1}`:`#/unit/${l.unit}`);return;}
 if(e.target.closest('#stop-highlighting')){highlightMode=false;render({keepScroll:true});return;}
 const b=e.target.closest('[data-block]');
 if(highlightMode&&b&&key&&!e.target.closest('button,a')){
  const id=b.dataset.block,text=b.textContent,records=state.highlights[key]||[];
  state.highlights[key]=records.some(h=>h.block===id)?records.filter(h=>h.block!==id):[...records,{block:id,start:0,end:text.length,quote:text}];
  save();paintHighlights();window.getSelection()?.removeAllRanges();pendingSelection=null;$('#selection-toolbar').hidden=true;
 }
});
function paintHighlights(){
 const card=$('.reading-content');if(!card||!currentScreen)return;
 card.querySelectorAll('mark.user-highlight').forEach(mark=>{const parent=mark.parentNode;mark.replaceWith(document.createTextNode(mark.textContent));parent.normalize();});
 for(const block of card.querySelectorAll('[data-block]')){
  const text=block.textContent;
  const matches=(state.highlights[currentScreen]||[]).filter(h=>h.block===block.dataset.block&&text.slice(h.start,h.end)===h.quote).sort((a,b)=>b.start-a.start);
  const nodes=[];let offset=0,node;const walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT);
  while((node=walker.nextNode())){nodes.push({node,start:offset,end:offset+node.length});offset+=node.length;}
  for(const h of matches)for(const entry of [...nodes].reverse()){
   const start=Math.max(h.start,entry.start)-entry.start,end=Math.min(h.end,entry.end)-entry.start;
   if(end<=start)continue;
   if(end<entry.node.length)entry.node.splitText(end);
   const piece=start?entry.node.splitText(start):entry.node;
   const mark=document.createElement('mark');mark.className='user-highlight';piece.replaceWith(mark);mark.append(piece);
  }
 }
}
function selectedEntries(){
 const sel=window.getSelection(),card=$('.reading-content');if(!sel||sel.isCollapsed||sel.rangeCount!==1||!card||!currentScreen)return [];
 const range=sel.getRangeAt(0);if(!card.contains(range.startContainer)||!card.contains(range.endContainer)||range.toString().length>10000)return [];
 const result=[];
 for(const block of card.querySelectorAll('[data-block]')){
  if(!range.intersectsNode(block))continue;
  let start=0,end=block.textContent.length;
  if(block.contains(range.startContainer)){const before=document.createRange();before.selectNodeContents(block);before.setEnd(range.startContainer,range.startOffset);start=before.toString().length;}
  if(block.contains(range.endContainer)){const before=document.createRange();before.selectNodeContents(block);before.setEnd(range.endContainer,range.endOffset);end=before.toString().length;}
  const quote=block.textContent.slice(start,end);if(quote.trim())result.push({block:block.dataset.block,start,end,quote});
 }
 return result;
}
document.addEventListener('selectionchange',()=>{clearTimeout(selectionTimer);selectionTimer=setTimeout(()=>{
 const entries=selectedEntries();
 if(entries.length){pendingSelection={screen:currentScreen,entries};$('#selection-toolbar').hidden=false;}
 else if(!$('#selection-toolbar').contains(document.activeElement)){pendingSelection=null;$('#selection-toolbar').hidden=true;}
},120);});
$('#selection-toolbar').addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault();});
function applySelection(remove){
 if(!pendingSelection||pendingSelection.screen!==currentScreen)return;
 let records=state.highlights[currentScreen]||[];
 for(const h of pendingSelection.entries){records=records.filter(old=>old.block!==h.block||old.end<=h.start||old.start>=h.end);if(!remove)records.push(h);}
 state.highlights[currentScreen]=records;save();window.getSelection()?.removeAllRanges();pendingSelection=null;$('#selection-toolbar').hidden=true;paintHighlights();notify(remove?'Highlight removed.':'Highlight saved.');
}
$('#save-selection').addEventListener('click',()=>applySelection(false));$('#clear-selection').addEventListener('click',()=>applySelection(true));
$('#dismiss-selection').addEventListener('click',()=>{window.getSelection()?.removeAllRanges();pendingSelection=null;$('#selection-toolbar').hidden=true;});
function syncTools(){
 $('#highlight-toggle').setAttribute('aria-checked',String(highlightMode));$('#guide-toggle').setAttribute('aria-checked',String(state.settings.guide));
 $('#size-value').textContent=state.settings.size+'%';$('#size-down').disabled=state.settings.size<=100;$('#size-up').disabled=state.settings.size>=130;
 positionGuide();
}
$('#tools-toggle').addEventListener('click',()=>{syncTools();$('#tools-dialog').showModal();});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>{$('#'+b.dataset.close).close();}));
$('#highlight-toggle').addEventListener('click',()=>{highlightMode=!highlightMode;render({keepScroll:true});if(highlightMode){$('#tools-dialog').close();notify(currentScreen?'Tap a paragraph to highlight it.':'Open a lesson, then tap a paragraph to highlight.');}});
$('#guide-toggle').addEventListener('click',()=>{state.settings.guide=!state.settings.guide;save();syncTools();});
for(const [id,amount] of [['size-up',10],['size-down',-10]])$('#'+id).addEventListener('click',()=>{state.settings.size=Math.max(100,Math.min(130,state.settings.size+amount));save();document.documentElement.style.setProperty('--scale',state.settings.size/100);syncTools();});
let drag=null;
function guideBounds(){const viewport=window.visualViewport;return {top:(viewport?.offsetTop||0)+90,bottom:(viewport?.offsetTop||0)+(viewport?.height||innerHeight)-150};}
function positionGuide(){
 const guide=$('#reading-guide'),bounds=guideBounds();guide.hidden=!state.settings.guide||!currentScreen||bounds.bottom<=bounds.top;
 const position=bounds.top+(bounds.bottom-bounds.top)*state.settings.guidePosition/100;
 guide.style.top=position+'px';$('#guide-handle').setAttribute('aria-valuenow',String(Math.round(state.settings.guidePosition)));
}
const handle=$('#guide-handle');
handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();drag=e.pointerId;handle.setPointerCapture(e.pointerId);});
handle.addEventListener('pointermove',e=>{if(drag!==e.pointerId)return;const b=guideBounds();state.settings.guidePosition=Math.max(0,Math.min(100,(e.clientY-b.top)/(b.bottom-b.top)*100));positionGuide();});
for(const event of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(event,e=>{if(drag===e.pointerId){drag=null;save();}});
handle.addEventListener('keydown',e=>{if(e.key==='Escape'){state.settings.guide=false;save();syncTools();$('#tools-toggle').focus();return;}const moves={ArrowUp:-4,ArrowDown:4,PageUp:-15,PageDown:15};if(e.key in moves){e.preventDefault();state.settings.guidePosition=Math.max(0,Math.min(100,state.settings.guidePosition+moves[e.key]));save();positionGuide();}});
window.addEventListener('resize',positionGuide);window.visualViewport?.addEventListener('resize',positionGuide);
$('#export-progress').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ged-pathway-progress.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
$('#import-progress').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.size>2000000)throw new Error('Choose a GED Pathway backup smaller than 2 MB.');
  const incoming=clean(JSON.parse(await file.text()));
  state.completed=[...new Set([...state.completed,...incoming.completed])];state.answers={...state.answers,...incoming.answers};state.activities={...state.activities,...incoming.activities};
  for(const [key,records] of Object.entries(incoming.highlights)){const existing=state.highlights[key]||[];state.highlights[key]=[...existing.filter(a=>!records.some(b=>a.block===b.block&&a.start<b.end&&b.start<a.end)),...records];}
  if(incoming.last)state.last=incoming.last;
  state.lastBySubject={...state.lastBySubject,...incoming.lastBySubject};
  state.selectedSubject=incoming.selectedSubject??state.selectedSubject;
  state.settings=incoming.settings;save();render({keepScroll:true});$('#import-result').textContent='Backup imported. Studied lessons and subject bookmarks were combined with your current progress.';
 }catch(err){$('#import-result').textContent=err instanceof SyntaxError?'This file is not a readable GED Pathway backup.':err.message;}
 e.target.value='';
});
$('.skip-link').addEventListener('click',e=>{e.preventDefault();$('#main').focus();});
window.addEventListener('hashchange',()=>render());
render();
})();
