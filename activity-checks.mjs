import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const units=JSON.parse(fs.readFileSync('data/curriculum.json','utf8'));
const guided=JSON.parse(fs.readFileSync('data/guided-lessons.json','utf8'));
const review=JSON.parse(fs.readFileSync('data/resource-review.json','utf8'));
const ctx={window:{GED_UNITS:units,GED_GUIDED_LESSONS:guided}};
vm.runInNewContext(fs.readFileSync('source/lessons.js','utf8'),ctx);
const old=JSON.stringify(ctx.window.GED_LESSONS);
vm.runInNewContext(fs.readFileSync('source/activities.js','utf8'),ctx);
vm.runInNewContext(fs.readFileSync('source/subjects.js','utf8'),ctx);
const lessons=ctx.window.GED_LESSONS,flow=ctx.window.GED_SUBJECT_FLOW;
assert.equal(lessons.length,49);
assert.equal(new Set(lessons.map(l=>l.id)).size,49);
assert.equal(JSON.stringify(lessons.filter(l=>!l.guided)),old,'Never shift starter step indices or change existing highlight text.');
let activities=0,videos=0,checks=0;
for(const unit of units){
 const l=guided.find(l=>l.unit===unit.id);
 assert(l,`Missing guided session: ${unit.id}`);
 assert(l.steps.some(s=>s.kind==='resource'));
 assert(l.steps.some(s=>s.kind==='quiz'));
 for(const s of l.steps){
  assert(s.title);
  if(s.kind==='resource'){
   activities++;
   const r=s.resource;
   assert(r.provider&&r.task&&r.stop);
   assert.equal(new URL(r.url).protocol,'https:');
   assert(!/^https:\/\/classroom.usahello.org\/classes\/[^/]+\/$/.test(r.url),'Core activities must target a topic, not a course index.');
   if(r.videoId){videos++;assert(review.youtube.some(v=>v.id===r.videoId));assert(/^[\w-]{11}$/.test(r.videoId));assert.equal(new URL(r.url).searchParams.get('v'),r.videoId);}
  }else if(s.kind==='quiz'){
   checks++;assert(s.question&&s.hint&&s.explanation);assert(s.answer>=0&&s.answer<s.choices.length);assert.equal(new Set(s.choices).size,s.choices.length);
  }else assert.equal(s.kind,'learn');
 }
}
const state={completed:[],lastBySubject:{},selectedSubject:null};
assert.equal(flow.next(state,lessons,null),null);
assert.equal(flow.next(state,lessons,'S').id,'guided-s01');
assert.equal(flow.next(state,lessons,'T').id,'guided-t01');
assert.equal(flow.next({...state,completed:['main-idea']},lessons,'R').id,'guided-r01');
assert.equal(flow.next({...state,completed:['guided-s01']},lessons,'S').id,'guided-s02');
// Exercise the production backup sanitizer without a browser DOM.
const source=fs.readFileSync('source/app.js','utf8');
vm.runInNewContext(source.slice(source.indexOf('const blank='),source.indexOf('try{const stored=')),Object.assign(ctx,{
 lessons,units,subjectFlow:flow,
}));
// The declarations above stay scoped to the context; clean is a function declaration.
const backup={version:1,completed:['counting'],last:{id:'main-idea',step:3},selectedSubject:'S',lastBySubject:{M:{id:'counting',step:2},S:{id:'guided-s01',step:2}},answers:{'main-idea/3':{selected:1,checked:true}},highlights:{'counting/0':[{block:'b0',start:0,end:1,quote:'A'}]},activities:{'guided-s01/1':'skipped','guided-s01/2':'done','counting/0':'done','guided-s01/0':'done','missing/0':'done'}};
const restored=ctx.clean(JSON.parse(JSON.stringify(backup)));
assert.equal(restored.lastBySubject.M.step,2);
assert.equal(restored.lastBySubject.S.step,2);
assert.equal(restored.selectedSubject,'S');
assert.equal(restored.answers['main-idea/3'].selected,1);
assert.equal(restored.highlights['counting/0'][0].quote,'A');
assert.equal(restored.activities['guided-s01/1'],'skipped');
assert.equal(restored.activities['guided-s01/2'],'done');
assert.equal(Object.keys(restored.activities).length,2,'Reject activity records on ordinary lesson screens and missing IDs.');
assert.deepEqual(JSON.parse(JSON.stringify(ctx.clean(JSON.parse(JSON.stringify(restored))))),JSON.parse(JSON.stringify(restored)),'Activity progress survives a JSON backup round trip.');
assert.equal(ctx.clean({version:1,last:{id:'main-idea',step:3}}).lastBySubject.R.step,3,'Legacy backups still restore.');
console.log(JSON.stringify({guidedSessions:guided.length,integratedActivities:activities,inlineVideos:videos,newChecks:checks,legacyProgressPreserved:true}));
