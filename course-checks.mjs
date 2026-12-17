import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read=file=>fs.readFileSync(file,'utf8');
const html=read('dist/index.html');
const [data,code]=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match=>match[1]);
assert(code&&data);
const expected={M:62,R:47,S:25,T:26};
const videoIds=new Set(JSON.parse(read('data/resource-review.json')).youtube.map(v=>v.id));

// Run the two production scripts, routing, clicks and backup handling in memory.
// Browser tests cover the actual layout, text selection and scrolling.
function harness(backup){
 let stored=backup&&JSON.stringify(backup);
 const listeners={},elements=new Map(),noop=()=>{};
 const on=(element,event,fn)=>{listeners[element+event]=fn;};
 function element(id){
  if(!elements.has(id))elements.set(id,{
   style:{setProperty:noop},classList:{toggle:noop},addEventListener:(event,fn)=>on(id,event,fn),
   setAttribute:noop,focus:noop,querySelectorAll:()=>[],innerHTML:''
  });
  return elements.get(id);
 }
 const location={hash:'#/home'};
 const ctx={
  location,history:{replaceState(a,b,url){location.hash=url;}},
  document:{querySelector:element,querySelectorAll:()=>[],body:element('body'),documentElement:element('html'),addEventListener:noop},
  localStorage:{getItem:()=>stored,setItem:(k,v)=>{stored=v;}},
  innerHeight:932,window:{scrollTo:noop,addEventListener:(event,fn)=>on('window',event,fn)},
  setTimeout:noop,clearTimeout:noop
 };
 vm.createContext(ctx);
 vm.runInContext(data,ctx);
 vm.runInContext(code,ctx);
 const render=()=>listeners.windowhashchange();
 return {
  ...ctx.window,
  go(url){location.hash=url;render();},
  click(selector,index=0){
   const before=location.hash;
   listeners['#mainclick']({target:{closest:q=>q===selector?{dataset:{choice:String(index)}}:null}});
   if(before!==location.hash)render();
  },
  get url(){return location.hash;},
  get screen(){return element('#main').innerHTML;},
  get saved(){return JSON.parse(stored);}
 };
}
const app=harness();
const {GED_LESSONS:lessons,GED_SUBJECT_FLOW:flow,GED_KAPLAN:course,GED_UNITS:units}=app;
assert.equal(course.length,160);
assert.equal(lessons.length,209);
assert.equal(new Set(lessons.map(l=>l.id)).size,209);
assert.equal(new Set(course.map(r=>r.start)).size,160);
assert.equal(new Set(course.map(r=>r.teach.join(' '))).size,160);
assert.equal(new Set(course.map(r=>r.example.join(' '))).size,160);
assert.equal(new Set(course.flatMap(r=>r.practice.map(q=>q.q))).size,380);
assert.equal(JSON.stringify(course),JSON.stringify(JSON.parse(read('data/kaplan-lessons.json'))));
const nonempty=s=>typeof s==='string'&&s.trim().length>0;
for(const u of units){
 const items=course.filter(r=>r.unit===u.id);
 assert.equal(items.length,u.book.length,u.id);
 for(const ref of u.book){
  const match=items.find(r=>r.start===ref.start);
  assert(match&&match.end===ref.end&&match.title===ref.title,'Missing lesson in '+u.id+' on page '+ref.start);
 }
}
for(const r of course){
 const pad=n=>String(n).padStart(2,'0');
 assert.equal(r.id,'k-'+r.unit[0].toLowerCase()+'-c'+pad(r.chapter)+'-l'+pad(r.number));
 assert(r.teach.length>=2&&r.teach.every(nonempty)&&r.example.length>=2&&r.example.every(nonempty)&&nonempty(r.tip),r.id);
 assert(r.practice.length>=2,r.id);
 for(const p of r.practice){
  assert(nonempty(p.q)&&nonempty(p.why)&&p.choices.length===3&&p.choices.every(nonempty));
  assert(Number.isInteger(p.a)&&p.a>=0&&p.a<p.choices.length);
  assert.equal(new Set(p.choices).size,p.choices.length);
 }
 if(r.table)assert(r.table.rows.length&&r.table.rows.every(row=>row.length===r.table.headers.length));
 if(r.activity){
  const a=r.activity;
  assert([a.title,a.task,a.stop,a.provider].every(nonempty));
  assert.equal(new URL(a.url).protocol,'https:');
  if(a.videoId)assert(videoIds.has(a.videoId)&&new URL(a.url).searchParams.get('v')===a.videoId);
 }
 for(const source of r.sources||[])assert(nonempty(source.title)&&new URL(source.url).protocol==='https:');
}
const url=(l,i=0)=>'#/lesson/'+l.id+'/'+i;
const byCode=code=>lessons.filter(l=>l.unit[0]===code);
const startTarget=markup=>markup.match(/class="primary full" href="([^"]+)"/)?.[1];
const resourceList=JSON.parse(read('data/resource-review.json'));
const resourceIndex=read('RESOURCES.md');
const allLinks=new Set(),allVideos=new Set(),mediaBySubject={};
const metadata=new Map(resourceList.youtube.map(v=>[v.id,v]));
const asText=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll("'","&#39;");
let supplements=0,companions=0;
const pairedBySubject={M:0,R:0,S:0,T:0};
const oldApp={window:{}};
vm.runInNewContext(data.replace(/^window\.GED_MEDIA=.*$/m,''),oldApp);
assert(!oldApp.window.GED_MEDIA);
for(const [i,l] of lessons.entries()){
 const old=oldApp.window.GED_LESSONS[i];
 assert.equal(l.id,old.id);
 const before=l.steps.map(({support,...step})=>step);
 assert.equal(JSON.stringify(before),JSON.stringify(old.steps),'Preserve all legacy steps and text '+l.id);
 const extras=l.steps.flatMap(s=>[s.resource,s.support].filter(Boolean));
 assert.equal(extras.filter(r=>r.videoId).length,1,l.id+' must have one main video');
 if(l.companion){
  const clip=l.companion;
  assert(clip.videoId&&nonempty(clip.focus)&&clip.example.length===2&&clip.example.every(nonempty),l.id);
  assert([undefined,true].includes(clip.first));
  extras.push(clip);
  companions++;
  pairedBySubject[l.unit[0]]++;
 }
 assert(extras.some(r=>!r.videoId&&!['Essential Education'].includes(r.provider)&&!r.provider.startsWith('labvfff')),l.id+' needs free practice');
 const stats=mediaBySubject[l.unit[0]]??={videos:0,other:0};
 for(const r of extras){
  assert(nonempty(r.task)&&nonempty(r.provider));
  assert.equal(new URL(r.url).protocol,'https:');
  assert(!allLinks.has(r.url),'Reused activity '+r.url);
  allLinks.add(r.url);
  assert(resourceIndex.includes('('+r.url.replaceAll('(','%28').replaceAll(')','%29')+')'),r.url);
  if(!r.videoId){stats.other++;continue;}
  stats.videos++;
  assert(!allVideos.has(r.videoId));
  assert(/^[a-zA-Z0-9_-]{11}$/.test(r.videoId));
  allVideos.add(r.videoId);
  const params=new URL(r.url).searchParams;
  assert.equal(params.get('v'),r.videoId);
  assert.equal(params.get('t'),r.start?r.start+'s':null);
  if(r.start!=null)assert(Number.isInteger(r.start)&&r.start>0);
  if(r.end!=null)assert(Number.isInteger(r.end)&&r.end>(r.start||0));
  assert.equal(metadata.get(r.videoId)?.title,r.sourceTitle);
  assert.equal(metadata.get(r.videoId)?.creator,r.provider);
 }
}
assert.equal(companions,55);
assert.deepEqual(pairedBySubject,{M:15,R:9,S:11,T:20});
assert.equal(allVideos.size,264);
assert.equal(allLinks.size,479);
assert.equal(lessons.find(l=>l.id==='guided-r10').steps[0].support.videoId,'J_LSXzgePRY');
assert.equal(lessons.find(l=>l.id==='k-t-c03-l01').steps[0].support.videoId,'Ca_kI948JUA');
assert(html.includes('https://www.epa.gov/ozone-layer-protection/frequently-asked-questions-about-ozone-layer'));
for(const retired of ['wWKTy1NlxZE','dgr2eeW9rOA','frequently-asked-questions-about-the-ozone-layer']){
 assert(!html.includes(retired)&&!resourceIndex.includes(retired));
}
assert.deepEqual([...allLinks].sort(),resourceList.sources);
assert.equal(allVideos.size,metadata.size);
assert.equal(JSON.stringify(app.GED_MEDIA),JSON.stringify(JSON.parse(read('data/lesson-media.json'))));
let screens=0,keys=0,questions=0,activities=0,figures=0;
for(const [code,total] of Object.entries(expected)){
 const path=byCode(code);
 assert.equal(path.filter(l=>l.kaplan).length,total);
 app.go('#/subject/'+code);
 assert.equal(startTarget(app.screen),url(path[0]));
 assert.equal((app.screen.match(/class="course-row"/g)||[]).length,path.length);
 assert(app.screen.includes('<details class="course-index">')&&!app.screen.includes('<details open'));
 assert(app.screen.includes('0 of '+total+' Kaplan lessons studied'));
 for(const other of lessons.filter(l=>l.unit[0]!==code))assert(!app.screen.includes(url(other)));
 app.go(startTarget(app.screen));
 for(const [i,l] of path.entries()){
  assert.equal(app.url,url(l));
  const qs=l.steps.filter(s=>s.kind==='quiz');
  assert(qs.length);
  let answered=0;
  for(const [n,s] of l.steps.entries()){
   assert.equal(app.url,url(l,n));
   assert(app.screen.includes('id="next-step"'));
   assert(!app.screen.includes('class="course-index"'));
   assert(!app.screen.includes('class="key-answer"'));
   if(l.companion&&(s.support?.videoId||s.resource?.videoId)){
    const companion=l.companion,primary=s.support||s.resource;
    const [first,last]=companion.first?[companion,primary]:[primary,companion];
    assert(!app.screen.includes('<iframe'));
    assert.equal((app.screen.match(/data-switch-clip=/g)||[]).length,2);
    assert.equal((app.screen.match(/class="video-part"/g)||[]).length,2);
    assert.equal((app.screen.match(/class="clip-example"/g)||[]).length,1);
    for(const v of [first,last]){
     assert(app.screen.includes(asText(v.task)));
     assert(app.screen.includes('href="'+asText(v.url)+'"'));
    }
    assert(app.screen.indexOf(asText(first.url))<app.screen.indexOf(asText(last.url)));
    for(const text of companion.example)assert(app.screen.includes(asText(text)));
    const blocks=Array.from(app.screen.matchAll(/data-block="(b\d+)"/g),m=>m[1]);
    assert.equal(new Set(blocks).size,blocks.length);
   }
   if(s.support){
    supplements++;
    assert.equal(s.kind,'learn');
    assert(!s.resource);
    assert(!app.screen.includes('<iframe'),'A collapsed video must not load YouTube');
    assert(app.screen.includes(asText(s.support.task)));
    assert(app.screen.includes('href="'+asText(s.support.url)+'" target="_blank" rel="noopener noreferrer"'));
    if(s.support.videoId){
     assert.equal(n,0);
     assert(app.screen.includes('Watch a video'));
    }else{
     assert(!l.kaplan||s.example);
     assert(app.screen.includes('Try free practice'));
    }
   }
   if(s.visual||app.screen.includes('<figure class="diagram">'))figures++;
   screens++;
   if(s.kind==='quiz'){
    questions++;
    assert(app.screen.includes('id="next-step" disabled'));
    app.click('#next-step');
    assert.equal(app.url,url(l,n));
    app.click('[data-choice]',s.answer);
    answered++;
    assert(!app.screen.includes('class="key-answer"'));
    assert(!app.screen.includes('id="next-step" disabled'));
   }
   if(s.kind==='resource')activities++;
   app.click(s.kind==='resource'&&activities%2?'#skip-activity':'#next-step');
   if(s.kind==='quiz'&&answered===qs.length){
    assert.equal(app.url,'#/answers/'+l.id);
    assert.equal((app.screen.match(/class="key-answer"/g)||[]).length,qs.length);
    assert(app.screen.includes(qs.length+' of '+qs.length+' correct'));
    keys++;
    app.click('#accept-answers');
   }
  }
  assert.equal(app.url,url(l,l.steps.length));
  assert(app.saved.completed.includes(l.id));
  const next=path[i+1];
  assert.equal(flow.after(lessons,l.id)?.id,next?.id);
  assert.equal(startTarget(app.screen),next?url(next):'#/home',l.id);
  if(next)assert(app.screen.includes('Continue to next lesson'));
  else assert(app.screen.includes('All lessons studied'));
  app.go(startTarget(app.screen));
 }
 app.go('#/subject/'+code);
 assert(app.screen.includes(total+' of '+total+' Kaplan lessons studied'));
 assert.equal(flow.next(app.saved,lessons,code),null);
}
assert.equal(keys,209);
assert.equal(activities,100);
assert.equal(supplements,324);
assert.equal(supplements+activities+companions,allLinks.size);
console.log(JSON.stringify({mediaBySubject,uniqueVideos:allVideos.size,uniqueOtherLinks:allLinks.size-allVideos.size,unchangedLessonSteps:true}));
assert.equal(questions,445);
assert.equal(app.saved.completed.length,209);
const restored=harness(app.saved);
restored.go('#/subject/T');
assert.equal(restored.saved.completed.length,209);
assert.equal(Object.keys(restored.saved.answers).length,445);
assert.equal(Object.keys(restored.saved.activities).length,100);

// Regression from the learner recording. Old progress must expose the new book content.
const old=lessons.filter(l=>!l.kaplan).map(l=>l.id);
const last=lessons.find(l=>l.id==='guided-t06');
const migration=harness({version:1,completed:old,last:{id:last.id,step:last.steps.length}});
for(const code of Object.keys(expected)){
 migration.go('#/pathway/'+code);
 assert.equal(startTarget(migration.screen),url(byCode(code).find(l=>l.kaplan)));
}
migration.go('#/unit/T01');
assert.equal(migration.url,'#/lesson/k-t-c01-l01/0');
migration.go('#/lesson/k-t-c01-l01/1');
migration.go('#/lesson/guided-t01/0');
migration.go('#/lesson/guided-t01/4');
assert.equal(startTarget(migration.screen),'#/lesson/k-t-c01-l01/1');
restored.go('#/lesson/guided-t01/4');
assert.equal(startTarget(restored.screen),'#/lesson/k-t-c01-l01/0','Review should still have an ordered next step');
for(const code of Object.keys(expected)){
 const path=byCode(code),tail=path.at(-1);
 const gap=harness({version:1,completed:[tail.id]});
 gap.go(url(tail,tail.steps.length));
 assert.equal(startTarget(gap.screen),url(path[0]));
}
console.log(JSON.stringify({expected,screens,keys,questions,standaloneActivitySteps:activities,figures,legacyMigration:true,orderedReview:true}));

// A learner who leaves on the answer key should resume there, even after a reload.
const partial=harness();
const t01=byCode('T').find(l=>l.kaplan);
for(const [i,s] of t01.steps.entries())if(s.kind==='quiz'){
 partial.go(url(t01,i));
 partial.click('[data-choice]',(s.answer+1)%s.choices.length);
 partial.click('#next-step');
}
assert(partial.screen.includes('0 of 3 correct'));
const resumed=harness(partial.saved);
resumed.go('#/subject/T');
assert.equal(startTarget(resumed.screen),'#/answers/'+t01.id);
resumed.go('#/unit/T01');
assert(resumed.screen.includes('Answer key'));
resumed.click('#accept-answers');
assert.equal(startTarget(resumed.screen),'#/lesson/k-t-c01-l02/0');
assert.equal((read('COVERAGE.md').match(/^\| \d+ \|/gm)||[]).length,160);
console.log('Wrong answers, answer-key resume and book index verified.');
