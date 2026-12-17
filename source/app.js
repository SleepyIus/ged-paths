(() => {
'use strict';
const lessons=window.GED_LESSONS, units=window.GED_UNITS;
const subjectFlow=window.GED_SUBJECT_FLOW, subjects=subjectFlow.subjects;
const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='ged-pathway:v1';
const blank=()=>({version:1,completed:[],last:null,selectedSubject:null,lastBySubject:{},answers:{},activities:{},highlights:{},settings:{size:100,guide:false,guidePosition:40}});
let storageOK=true, state=blank(), highlightMode=false, currentScreen='', pendingSelection=null, toastTimer, selectionTimer;
const lessonById=id=>lessons.find(l=>l.id===id), unitById=id=>units.find(u=>u.id===id);
const screenValid=key=>{const [id,step,extra]=key.split('/');return extra===undefined&&!!lessonById(id)&&/^\d+$/.test(step)&&Number(step)<lessonById(id).steps.length;};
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
function rememberLesson(l,step,answerKey=false){
 const code=l.unit[0];
 state.selectedSubject=code;
 // A quick revisit should not erase a different, unfinished lesson.
 const bookmark=state.lastBySubject[code];
 if(!done(l.id)||!bookmark||bookmark.id===l.id||done(bookmark.id)){
  state.last={id:l.id,step};
  if(answerKey)state.last.answerKey=true;
  state.lastBySubject[code]=state.last;
 }
 save();
}
const done=id=>state.completed.includes(id);
const external=(url,label,cls='text-link')=>`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="sr-only"> (opens in a new tab)</span></a>`;
const pathFor=code=>lessons.filter(l=>l.unit[0]===code);
const pointFor=l=>{
 const saved=state.lastBySubject[l.unit[0]];
 return saved?.id===l.id&&!done(l.id)?Math.min(saved.step,l.steps.length-1):0;
};
function target(l){
 const saved=state.lastBySubject[l.unit[0]];
 if(saved?.id===l.id&&saved.answerKey&&!done(l.id)&&!pendingQuestion(l))return '#/answers/'+l.id;
 return '#/lesson/'+l.id+'/'+pointFor(l);
}
function home(){
 return `<div class="front narrow"><p class="eyebrow">GED Pathway</p><h1>What would you like to study?</h1>
 <p class="lede">Pick a subject. Your place in each one is saved on this device.</p>
 <div class="subject-tiles">${subjects.map((sub,i)=>{
   const path=pathFor(sub.id), started=path.some(l=>done(l.id))||state.lastBySubject[sub.id];
   const icon=['<path d="M4 7h6M7 4v6m7-3h6M4 17h6m5-3 5 6m0-6-5 6"/><circle cx="7" cy="14" r=".5"/><circle cx="7" cy="20" r=".5"/>','<path d="M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>','<path d="M9 3h6m-5 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14q2-2 4 0t4 0"/>','<path d="M2 9 12 3l10 6H2Zm3 3v6m5-6v6m4-6v6m5-6v6M3 21h18"/>'][i];
   return `<a class="subject-tile" href="#/subject/${sub.id}"><span class="subject-icon"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></span><span><strong>${sub.name}</strong><small>${started?(path.every(l=>done(l.id))?'Review lessons':'Continue learning'):sub.description}</small></span></a>`;
 }).join('')}</div>${storageOK?'':'<p>Storage is unavailable. Export a backup in Reading tools.</p>'}</div>`;
}
function subjectPage(code){
 const sub=subjectFlow.subject(code);
 if(!sub)return home();
 state.selectedSubject=code;save();
 const path=pathFor(code),core=path.filter(l=>l.kaplan),count=core.filter(l=>done(l.id)).length;
 const next=subjectFlow.next(state,lessons,code),ready=next||path[0];
 const hasHistory=!!state.lastBySubject[code]||path.some(l=>done(l.id));
 const row=l=>`<a class="course-row" href="${target(l)}"><span>${esc(l.title)}<small>${l.kaplan?'Chapter '+l.chapter+' · Lesson '+l.number:l.guided?'Introduction':'Foundations'}</small></span>${done(l.id)?'<span class="studied" aria-label="Studied">✓</span>':l===next?'<span class="current-tag">Next</span>':''}</a>`;
 const groups=units.filter(u=>u.id[0]===code).map(u=>{
  const group=path.filter(l=>l.unit===u.id);
  return `<section class="lesson-group"><h3>${esc(u.title)}</h3>${group.map(row).join('')}</section>`;
 }).join('');
 return `<div class="narrow subject-hub"><a href="#/home" class="back-link">Change subject</a><h1>${sub.name}</h1>
 <p class="meter-text">${count} of ${core.length} Kaplan lessons studied</p>
 <div class="subject-progress" aria-hidden="true"><span style="width:${100*count/core.length}%"></span></div>
 <section class="next-card"><p class="eyebrow">${next?(ready.kaplan?'Up next':ready.guided?'Introduction':'Foundations'):'All lessons studied'}</p>
 <h2>${next?esc(ready.title):'You’ve reached the end of '+sub.name}</h2>
 <p class="muted">${next?esc(unitById(ready.unit).title):'Review from the beginning or choose a lesson below. Your progress stays saved.'}</p>
 <a class="primary full" href="${target(ready)}">${!next?'Start review':hasHistory?'Continue learning':'Start learning'}</a></section>
 <details class="course-index"><summary>All ${sub.name} lessons</summary>${groups}</details></div>`;
}
function unitPage(id){
 const u=unitById(id);if(!u)return home();
 const group=lessons.filter(l=>l.unit===id);
 const resume=group.find(l=>l.id===state.lastBySubject[id[0]]?.id&&!done(l.id))||group.find(l=>!done(l.id))||group[0];
 const link=target(resume);
 history.replaceState(null,'',link);
 return link.startsWith('#/answers/')?answerPage(resume.id):lessonPage(resume.id,pointFor(resume));
}
function resources(){
 const cards=[['USAHello','Free, self-paced classes across all four GED subjects. If a topic link fails, open your subject here and look for the same topic title.','https://classroom.usahello.org/ged/','Explore the free classes'],['Light & Salt Learning','Math explanations and practice. This link opens the public Math Crash Course. Paid products are optional.','https://www.gedmathcrashcourse.com/ged-math-crash-course','Open the math course'],['Essential Education','Public study guides for a second explanation and a subject overview. Its paid course is optional.','https://blog.essentialed.com/students/ged-study-guide','Read the study guides'],['labvfff’s study resources','Community advice on reading, practice and preparing for the GED. Readiness estimates are informal advice.','https://www.reddit.com/user/labvfff/comments/1gxu6g7/comment/lymm6st/','Browse the resource index']];
 return `<div class="narrow"><div class="page-intro"><p class="eyebrow">Extra help, when you need it</p><h1>A few good resources</h1><p class="lede">Every lesson has a video and a free activity. Look for them as you read. You can keep going without opening them.</p></div>${cards.map(([title,desc,url,label])=>`<section class="resource-card"><h2>${title}</h2><p>${desc}</p>${external(url,label)}</section>`).join('')}<details class="detail-box"><summary>YouTube demonstrations</summary><p class="small muted">Tap Watch a video inside a lesson to see what to focus on and load the player. Some lessons have a separate video step. If the player does not work, use Open on YouTube.</p></details><details class="detail-box"><summary>Official guidance and optional practice</summary>${external('https://www.ged.com/educators-admins/teaching/classroom-materials/study-guides.html','Official GED study guides','source-link')}${external('https://www.ged.com/study/ged-ready.html','GED Ready official practice','source-link')}<p class="small muted">GED Ready is a paid, optional readiness check. Small lesson quizzes in this app do not predict a GED score.</p>${external('https://readtheory.org/','ReadTheory comprehension practice','source-link')}<p class="small muted">Optional account-based practice. Check the site for current limits.</p></details><p class="book-ref">Based on the lesson sequence in Caren Van Slyke, Kaplan GED Test Prep 2022–2023. Teaching, examples and illustrations are original.</p></div>`;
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
function dataTable(table){
 if(!table)return '';
 return `<table class="example-table"><thead><tr>${table.headers.map(v=>`<th scope="col">${esc(v)}</th>`).join('')}</tr></thead>
 <tbody>${table.rows.map(row=>`<tr>${row.map((v,i)=>i?`<td>${esc(v)}</td>`:`<th scope="row">${esc(v)}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
}
const subjectLink=l=>`<a href="#/subject/${l.unit[0]}">${subjectFlow.subject(l.unit[0]).name}</a>`;
function progressHeader(l,step){
 return `<div class="lesson-top">${subjectLink(l)}<span>${done(l.id)?'Review · ':''}Step ${step} of ${l.steps.length}</span></div>
 <div class="progress-track" role="progressbar" aria-label="Lesson progress" aria-valuemin="0" aria-valuemax="${l.steps.length}" aria-valuenow="${step}"><div class="progress-fill" style="width:${step/l.steps.length*100}%"></div></div>`;
}
function bookDetails(l){
 if(!l.kaplan)return '';
 return `<details class="book-details"><summary>${l.sources?'Book pages and sources':'In your Kaplan book'}</summary><p>GED Test Prep 2022–2023 · Chapter ${l.chapter} · Lesson ${l.number}</p><p>${esc(l.title)} · PDF pages ${l.book}–${l.end}</p>${(l.sources||[]).map(source=>external(source.url,source.title,'source-link')).join('')}</details>`;
}
// Supplements use the current step so old bookmarks, answers and highlights stay valid.
// The extra clip lives inside the existing step. Keep the original prompt's
// highlight ID even when we show a new demonstration before the old video.
function videoOrder(main,extra){
 return !extra?[main]:extra.first?[extra,main]:[main,extra];
}
function videoTime(seconds){
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
function videoLesson(main,extra,block,standalone=false){
 const originalPrompt=block(esc(main.task));
 const clips=videoOrder(main,extra);
 const parts=clips.map((clip,i)=>{
  const timing=clip.end?videoTime(clip.start||0)+'–'+videoTime(clip.end):
   clip.start?'From '+videoTime(clip.start):'';
  const heading=clip.focus||clip.sourceTitle;
  const provider=clip.provider==='mathantics'?'Math Antics':clip.provider;
  const label=[extra?'Video '+(i+1)+' of 2':'',provider,timing].filter(Boolean).join(' · ');
  const prompt=clip===main?originalPrompt:`<p data-block="b300">${esc(clip.task)}</p>`;
  const load=standalone?`<button class="video-load full" data-video="${esc(clip.videoId)}">Load video</button>`:'';
  const next=extra?.first?'Next video':'Next · '+(extra?.focus||'');
  const change=extra?`<button type="button" class="clip-change" data-switch-clip="${1-i}">${i?'← First video':esc(next)+' →'}</button>`:'';
  return `<div class="video-part" data-part="${i}" ${i?'hidden':''}>
   <p class="clip-label">${esc(label)}</p>
   <h2 tabindex="-1">${esc(heading)}</h2>${prompt}
   <div class="video-slot">${load}</div>
   <div class="clip-actions">${external(clip.url,'Open on YouTube','activity-link')}${change}</div>
  </div>`;
 });
 const example=extra?`<div class="clip-example"><h3>Worked example</h3>${dataTable(extra.table)}
  ${extra.example.map((line,i)=>`<p data-block="b${301+i}">${esc(line)}</p>`).join('')}</div>`:'';
 return `<div class="video-lesson">${parts.join('')}${example}</div>`;
}
function mediaPanel(r,block,extra){
 if(!r)return '';
 const video=!!r.videoId;
 const icon=video?'<path d="M8 5v14l11-7Z" fill="currentColor" stroke="none"/>':'<path d="M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>';
 const action=video?'Watch a video':'Try free practice';
 const provider=r.provider==='mathantics'?'Math Antics':r.provider;
 const caption=video&&extra?'Two videos and a worked example':provider;
 const body=video?videoLesson(r,extra,block):`<h2>${esc(r.title)}</h2>${block(esc(r.task))}
  ${external(r.url,'Open free activity','activity-link')}
  <p class="small muted">Opens in a new tab. Come back here when you’re ready.</p>`;
 return `<details class="study-extra" data-media="${video?'video':'practice'}">
 <summary><span class="extra-icon"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></span>
 <span>${action}<small>${esc(caption)}</small></span></summary>
 <div class="extra-body">${body}</div></details>`;
}
function loadVideo(slot,resource){
 const frame=document.createElement('iframe');
 frame.src='https://www.youtube-nocookie.com/embed/'+resource.videoId+'?playsinline=1&rel=0'
  +(resource.start?'&start='+resource.start:'')+(resource.end?'&end='+resource.end:'');
 frame.title=resource.sourceTitle||resource.title;
 frame.allow='accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
 frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
 slot.replaceChildren(frame);
 return frame;
}
// No player or thumbnail requests until a learner opens a video. Closing it stops playback.
$('#main').addEventListener('toggle',event=>{
 const panel=event.target;
 if(panel.dataset.media!=='video')return;
 if(!panel.open){panel.querySelectorAll('iframe').forEach(frame=>frame.remove());return;}
 const r=route(),lesson=lessonById(r.id),main=lesson?.steps[r.step]?.support;
 if(r.page!=='lesson'||!main?.videoId)return;
 const part=panel.querySelector('.video-part:not([hidden])');
 const clip=videoOrder(main,lesson.companion)[Number(part.dataset.part)];
 loadVideo(part.querySelector('.video-slot'),clip);
},true);
function resourceHTML(s,key,block,extra){
 const r=s.resource,status=state.activities[key];
 let content='';
 if(r.videoId&&extra)content=videoLesson(r,extra,block,true);
 else{
  content=`<p class="activity-provider">${esc(r.provider)}</p>${r.sourceTitle?`<p class="small muted">${esc(r.sourceTitle)}</p>`:''}${block(esc(r.task))}`;
  if(r.videoId)content+=`<div class="video-slot"><button class="video-load full" data-video="${esc(r.videoId)}">Load video</button></div>${external(r.url,'Open on YouTube')}`;
  else content+=external(r.url,r.provider.startsWith('labvfff')?'Read the community advice':r.provider==='Essential Education'?'Open the study guide':'Open the free lesson','secondary full activity-open');
 }
 content+=`<div class="callout">${block(esc(r.stop))}</div>`;
 // Keep the existing third highlight block for older lessons.
 if(!r.videoId)content+=block('Opens in a new tab. You can skip this and keep learning here.','small muted');
 if(status)content+=`<p class="activity-status" role="status">${status==='done'?'Activity completed':'Saved for later'}</p>`;
 return content;
}
function questions(l){
 return l.steps.flatMap((s,i)=>s.kind==='quiz'?[{...s,index:i,key:l.id+'/'+i}]:[]);
}
function pendingQuestion(l){
 return questions(l).find(q=>!state.answers[q.key]);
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
 if(s.text){
  content+=block(esc(s.text[0]));
  content+=dataTable(s.table);
  if(s.diagram)content+=window.GED_DIAGRAM(s.diagram);
  content+=s.text.slice(1).map(t=>block(esc(t))).join('');
 }
 content+=visual(s.visual);
 if(s.equation)content+=block(esc(s.equation),'equation');
 if(s.after)content+=block(s.after);
 if(s.callout)content+=`<div class="callout">${block(s.callout)}</div>`;
 if(s.kind==='resource')content+=resourceHTML(s,key,block,l.companion);
 if(s.support)content+=mediaPanel(s.support,block,l.companion);
 if(s.kind==='quiz')content+=`${block(esc(s.question))}<div class="choice-list" role="group" aria-label="Choose an answer">${s.choices.map((choice,i)=>`<button class="choice" data-choice="${i}" aria-pressed="${answer?.selected===i}"><span class="letter" aria-hidden="true">${String.fromCharCode(65+i)}</span><span>${esc(choice)}</span></button>`).join('')}</div>`;
 const lastQuiz=s.kind==='quiz'&&l.steps[index+1]?.kind!=='quiz';
 const label=lastQuiz?(questions(l).length===1?'Check answer':'Check answers'):s.kind==='resource'&&state.activities[key]!=='done'?'I’ve finished':index===l.steps.length-1?'Finish lesson':'Continue';
 const eyebrow=s.kind==='quiz'?'Try it yourself':s.kind==='resource'?(s.resource.videoId?'Optional video':'Optional activity'):s.example?'See it in action':l.kaplan?(index?l.title:'Chapter '+l.chapter+' · Lesson '+l.number):l.guided?'Introduction':'Foundations';
 return `<div class="reading-shell">${progressHeader(l,index+1)}
 <div class="highlight-hint" ${highlightMode?'':'hidden'}><span>Tap a paragraph to highlight it.</span><button id="stop-highlighting">Done</button></div>
 <article class="reading-card"><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(s.title)}</h1><div class="reading-content">${content}</div></article>
 <div class="lesson-actions">${index?`<button class="secondary" id="previous-step">Previous</button>`:''}<button class="primary" id="next-step" ${s.kind==='quiz'&&!answer?'disabled':''}>${label}</button></div>
 ${s.kind==='resource'&&state.activities[key]!=='done'?'<button class="text-link skip-activity" id="skip-activity">Skip for now</button>':''}
 ${bookDetails(l)}${storageOK?'':'<p class="progress-note">Storage unavailable. Export progress from Reading tools.</p>'}</div>`;
}
function answerPage(id){
 const l=lessonById(id);if(!l)return home();
 const missing=pendingQuestion(l);
 if(missing){
  history.replaceState(null,'','#/lesson/'+id+'/'+missing.index);
  return lessonPage(id,missing.index);
 }
 const qs=questions(l),last=qs.at(-1);
 if(!last)return lessonPage(id,0);
 rememberLesson(l,last.index,true);
 currentScreen=last.key;
 const count=qs.filter(q=>state.answers[q.key].selected===q.answer).length;
 const results=qs.map((q,i)=>{
  const selected=state.answers[q.key].selected;
  return `<section class="result"><h2>${qs.length>1?'Question '+(i+1)+' · ':''}${selected===q.answer?'Correct':'Review'}</h2>
  <p class="small muted">${esc(q.question)}</p>${selected!==q.answer?`<p class="small">You picked ${esc(q.choices[selected])}</p>`:''}
  <p class="key-answer"><strong>${String.fromCharCode(65+q.answer)}. ${esc(q.choices[q.answer])}</strong></p><p data-block="b${100+i}">${esc(q.explanation)}</p></section>`;
 }).join('');
 return `<div class="reading-shell">${progressHeader(l,last.index+1)}
 <article class="reading-card"><p class="eyebrow">${count} of ${qs.length} correct</p><h1>Answer key</h1>
 <div class="reading-content">${results}${l.tip?`<div class="callout"><p data-block="b200">${esc(l.tip)}</p></div>`:''}</div></article>
 <div class="lesson-actions"><button class="primary" id="accept-answers">${last.index===l.steps.length-1?'Finish lesson':'Continue'}</button></div>
 <a class="text-link" href="#/lesson/${id}/${qs[0].index}">Revisit questions</a></div>`;
}
function complete(l){
 if(!done(l.id))state.completed.push(l.id);
 rememberLesson(l,l.steps.length);
 go('#/lesson/'+l.id+'/'+l.steps.length);
}
function finishPage(l){
 currentScreen='';
 const code=l.unit[0],subject=subjectFlow.subject(code),path=pathFor(code);
 const ordered=subjectFlow.after(lessons,l.id);
 const gap=path.find(item=>item.id!==l.id&&!done(item.id));
 const next=ordered||gap;
 const incomplete=l.steps.flatMap((s,i)=>s.kind==='resource'&&state.activities[l.id+'/'+i]!=='done'?[{title:s.title,index:i}]:[]);
 state.selectedSubject=code;save();
 if(!done(l.id))return `<div class="narrow"><h1>${esc(l.title)}</h1><div class="lesson-list"><a class="primary full" href="${target(l)}">Continue lesson</a></div></div>`;
 return `<div class="reading-shell"><div class="lesson-top">${subjectLink(l)}</div><article class="reading-card finish">
 <div class="finish-icon" aria-hidden="true">✓</div><p class="eyebrow">${next?(l.guided?'Introduction complete':l.kaplan?'Lesson complete':'Foundation complete'):'All lessons studied'}</p>
 <h1>${esc(next?l.title:subject.name)}</h1>
 ${next?`<section class="up-next"><p class="mini-label">${ordered?'Up next':'An earlier lesson to finish'}</p><h2>${esc(next.title)}</h2>
 <a class="primary full" href="${target(next)}">${ordered?'Continue to next lesson':'Continue learning'}</a></section>`:
 `<p>You’ve studied every lesson in ${subject.name}. You can review any lesson whenever you like.</p><a class="primary full" href="#/home">Choose another subject</a>`}
 <a class="text-link" href="#/lesson/${l.id}/0">Review this lesson</a></article>
 ${incomplete.length?`<details class="book-details"><summary>Saved for later (${incomplete.length})</summary>${incomplete.map(q=>`<a class="source-link" href="#/lesson/${l.id}/${q.index}">${esc(q.title)}</a>`).join('')}</details>`:''}</div>`;
}
function route(){const parts=(location.hash||'#/home').slice(2).split('/');return {page:parts[0],id:parts[1],step:Math.max(0,Number.parseInt(parts[2],10)||0)};}
function render(options={}){
 const r=route();currentScreen='';pendingSelection=null;$('#selection-toolbar').hidden=true;
 let html=r.page==='subject'||r.page==='pathway'?subjectPage(r.id||state.selectedSubject):
  r.page==='resources'?resources():r.page==='unit'?unitPage(r.id):
  r.page==='lesson'?lessonPage(r.id,r.step):r.page==='answers'?answerPage(r.id):home();
 document.body.classList.toggle('in-lesson',['unit','lesson','answers'].includes(r.page));
 $('#main').innerHTML=html;
 const active=r.page==='resources'?'resources':['subject','pathway','unit'].includes(r.page)&&state.selectedSubject?'pathway':'home';
 document.querySelectorAll('[data-nav]').forEach(a=>{if(a.dataset.nav==='pathway')a.hidden=!state.selectedSubject;if(a.dataset.nav===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 document.body.classList.toggle('highlight-mode',highlightMode);
 document.documentElement.style.setProperty('--scale',state.settings.size/100);
 const heading=$('#main h1');document.title=`${heading?.textContent||'Learn'} · GED Pathway`;
 paintHighlights();syncTools();
 if(!options.keepScroll){window.scrollTo(0,0);$('#main').focus({preventScroll:true});}
}
$('#main').addEventListener('click',e=>{
 const r=route(),l=lessonById(r.id),key=currentScreen;
 // A second tap can arrive after the hash changes but before its screen is painted.
 if(r.page==='lesson'&&l&&key!==l.id+'/'+r.step&&e.target.closest('button'))return;
 const video=e.target.closest('[data-video]'),swap=e.target.closest('[data-switch-clip]');
 if((video||swap)&&r.page==='lesson'&&l){
  const step=l.steps[r.step],main=step?.support||step?.resource;
  if(!main?.videoId)return;
  const clips=videoOrder(main,l.companion);
  if(swap){
   const panel=swap.closest('.video-lesson'),idx=Number(swap.dataset.switchClip);
   const parts=panel.querySelectorAll('.video-part'),next=parts[idx];
   if(!next||!clips[idx])return;
   panel.querySelectorAll('iframe').forEach(frame=>frame.remove());
   parts.forEach(part=>{part.hidden=part!==next;});
   loadVideo(next.querySelector('.video-slot'),clips[idx]);
   const heading=next.querySelector('h2');
   heading.focus({preventScroll:true});
   next.scrollIntoView({block:'start'});
  }else{
   const clip=clips.find(c=>c.videoId===video.dataset.video);
   if(clip)loadVideo(video.parentElement,clip).focus();
  }
  return;
 }
 const choice=e.target.closest('[data-choice]');
 if(choice&&l&&r.page==='lesson'){state.answers[key]={selected:Number(choice.dataset.choice),checked:false};save();render({keepScroll:true});$('.choice[aria-pressed="true"]')?.focus({preventScroll:true});return;}
 if(e.target.closest('#accept-answers')&&l&&r.page==='answers'){
  const last=questions(l).at(-1);
  if(last.index===l.steps.length-1)complete(l);
  else go('#/lesson/'+l.id+'/'+(last.index+1));
  return;
 }
 if((e.target.closest('#next-step')||e.target.closest('#skip-activity'))&&l&&r.page==='lesson'){
  const s=l.steps[r.step];if(!s)return;
  if(s.kind==='quiz'){
   if(!state.answers[key])return;
   if(l.steps[r.step+1]?.kind!=='quiz'){
    const missing=pendingQuestion(l);
    if(missing){go('#/lesson/'+l.id+'/'+missing.index);return;}
    for(const q of questions(l))state.answers[q.key].checked=true;
    save();go('#/answers/'+l.id);return;
   }
  }
  if(s.kind==='resource'){state.activities[key]=e.target.closest('#skip-activity')?'skipped':'done';save();}
  if(r.step===l.steps.length-1){
   const missing=pendingQuestion(l);
   if(missing)go('#/lesson/'+l.id+'/'+missing.index);
   else complete(l);
  }else go('#/lesson/'+l.id+'/'+(r.step+1));
  return;
 }
 if(e.target.closest('#previous-step')&&l&&r.page==='lesson'){go('#/lesson/'+l.id+'/'+Math.max(0,r.step-1));return;}
 if(e.target.closest('#stop-highlighting')){setHighlightMode(false);return;}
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
  if(block.closest('[hidden]')||!range.intersectsNode(block))continue;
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
// Toggling the highlighter must not replace the player or close a lesson panel.
function setHighlightMode(active){
 highlightMode=active;
 document.body.classList.toggle('highlight-mode',active);
 const hint=$('#main .highlight-hint');
 if(hint)hint.hidden=!active;
 syncTools();
}
$('#highlight-toggle').addEventListener('click',()=>{setHighlightMode(!highlightMode);if(highlightMode){$('#tools-dialog').close();notify(currentScreen?'Tap a paragraph to highlight it.':'Open a lesson, then tap a paragraph to highlight.');}});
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
