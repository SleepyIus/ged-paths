/* Each new lesson owns its own ID. Keep every legacy step at its original index. */
(() => {
 const starters=window.GED_LESSONS;
 const guided=window.GED_GUIDED_LESSONS;
 const course=window.GED_KAPLAN || [];
 function chunks(paragraphs){
  const screens=[];
  for(const p of paragraphs){
   const last=screens.at(-1);
   if(last && last.length<2 && last.join(' ').length+p.length<=470) last.push(p);
   else screens.push([p]);
  }
  return screens;
 }
 function lesson(record){
  const {id,unit,start:book,end,chapter,number,title,teach,example,table,practice,tip,activity}=record;
  const steps=chunks(teach).map((text,i)=>({kind:'learn',title:i?'How it works':title,text}));
  steps.push({kind:'learn',title:'A worked example',text:example,table,diagram:book,example:true});
  if(activity)steps.push({kind:'resource',title:activity.title,resource:activity});
  for(const [i,item] of practice.entries()){
   steps.push({kind:'quiz',title:'Question '+(i+1)+' of '+practice.length,
    question:item.q,choices:item.choices,answer:item.a,explanation:item.why});
  }
  return {id,unit,book,end,chapter,number,title,kaplan:true,steps,tip,sources:record.sources};
 }
 // Use the first explanation and final worked example. No new step numbers.
 function withMedia(l){
  const media=window.GED_MEDIA?.[l.id];
  if(!media)return l;
  const steps=l.steps.slice();
  if(media.video)steps[0]={...steps[0],support:media.video};
  if(media.practice){
   let i=steps.findIndex(s=>s.example);
   if(i<0)i=steps.map(s=>s.kind).lastIndexOf('learn');
   steps[i]={...steps[i],support:media.practice};
  }
  return {...l,steps,companion:media.companion};
 }
 window.GED_LESSONS=window.GED_UNITS.flatMap(u=>[
  ...starters.filter(l=>l.unit===u.id),
  ...guided.filter(l=>l.unit===u.id),
  ...course.filter(l=>l.unit===u.id).map(lesson)
 ]).map(withMedia);
})();
