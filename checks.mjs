import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync('source/lessons.js','utf8'),sandbox);
const lessons=sandbox.window.GED_LESSONS;
const units=JSON.parse(fs.readFileSync('data/curriculum.json','utf8'));
const ids=new Set(units.map(x=>x.id));
assert.equal(lessons.length,8);assert.equal(new Set(lessons.map(l=>l.id)).size,8);
let questions=0,illustrations=0;
for(const l of lessons){
 assert(ids.has(l.unit));assert(l.steps.length>=4);assert(l.book>0&&l.book<=1641);
 for(const s of l.steps){
  assert(s.title);assert(['learn','quiz'].includes(s.kind));
  if(s.kind==='quiz'){questions++;assert(s.question&&s.explanation&&s.hint);assert(s.choices.length>=2);assert(Number.isInteger(s.answer)&&s.answer>=0&&s.answer<s.choices.length);assert.equal(new Set(s.choices).size,s.choices.length);}
  if(s.visual){illustrations++;assert(['dots','line','place','take','groups'].includes(s.visual.type));}
 }
}
for(const u of units)for(const r of u.resources)assert.equal(new URL(r.url).protocol,'https:');
const html=fs.readFileSync('dist/index.html','utf8');
assert(!html.includes('/* APP_'));assert(!html.includes('/Users/'));assert(!/<script\s+src=/.test(html));assert(!/<link[^>]*stylesheet/.test(html));
assert(html.includes('name="viewport"'));assert(html.includes('id="reading-guide"'));
console.log(JSON.stringify({starterLessons:lessons.length,questions,illustrations,mappedUnits:units.length,selfContainedHTML:true}));

assert.equal(fs.readFileSync('index.html','utf8'),html,'Root and dist HTML must match');
