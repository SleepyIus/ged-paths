// Build a reviewable list from the same assembled lessons the learner sees.
import vm from 'node:vm';
export function resourceIndex(scripts){
 const window={};
 vm.runInNewContext(scripts,{window});
 const rows=['# Videos and free activities','',
  'All 209 lessons have a video and a free activity. In 55 lessons, a second video and a worked example cover another part of the skill. The 264 videos appear in viewing order. Timed links jump to the relevant section. The app also gives a suggested stopping point for longer videos.','',
  'Use your browser’s Find command to locate a topic. The [book index](COVERAGE.md) has chapter and PDF page references.',''];
 const plain=s=>s.replaceAll('|','&#124;').replaceAll('[','&#91;').replaceAll(']','&#93;').replaceAll('<','&lt;');
 const link=(text,url)=>'['+plain(text)+']('+url.replaceAll('(','%28').replaceAll(')','%29')+')';
 for(const subject of window.GED_SUBJECT_FLOW.subjects){
  const lessons=window.GED_LESSONS.filter(l=>l.unit[0]===subject.id);
  rows.push('## '+subject.name,'','| Lesson | Videos in order | Free learning and practice |','|---|---|---|');
  for(const lesson of lessons){
   const activities=lesson.steps.flatMap(s=>[s.resource,s.support].filter(Boolean));
   const video=activities.find(a=>a.videoId);
   const pair=lesson.companion;
   const videos=!pair?[video]:pair.first?[pair,video]:[video,pair];
   const view=videos.map(v=>link(v.focus||v.sourceTitle,v.url)+' · '+plain(v.provider)).join('<br>Then → ');
   const label=lesson.kaplan?'Ch. '+lesson.chapter+' · '+lesson.number:lesson.guided?'Intro':'Foundation';
   const other=activities.filter(a=>!a.videoId).map(a=>link(a.provider,a.url)).join(' · ');
   rows.push('| '+label+' · '+plain(lesson.title)+' | '+view+' | '+other+' |');
  }
  rows.push('');
 }
 return rows.join('\n');
}
