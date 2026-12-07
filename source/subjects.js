/* Subject choice and resume rules, shared by the app and regression checks. */
window.GED_SUBJECT_FLOW = (() => {
  const subjects = [
    {id:'M',name:'Math',description:'Numbers, patterns and problem solving',firstUnit:'M01'},
    {id:'R',name:'Language Arts',description:'Reading for meaning and writing clearly',firstUnit:'R01'},
    {id:'S',name:'Science',description:'Investigations, evidence and data',firstUnit:'S01'},
    {id:'T',name:'Social Studies',description:'Sources, government and the world',firstUnit:'T01'}
  ];
  const subject = id => subjects.find(s=>s.id===id);
  function restore(raw,lessons){
    const lastBySubject={};
    function point(value,code){
      const lesson=lessons.find(l=>l.id===value?.id);
      return lesson&&Number.isInteger(value.step)&&(!code||lesson.unit[0]===code)
        ? {id:lesson.id,step:Math.max(0,Math.min(value.step,lesson.steps.length))}:null;
    }
    for(const s of subjects){const p=point(raw.lastBySubject?.[s.id],s.id);if(p)lastBySubject[s.id]=p;}
    const legacy=point(raw.last);
    const legacySubject=legacy?lessons.find(l=>l.id===legacy.id).unit[0]:null;
    if(legacy&&!lastBySubject[legacySubject])lastBySubject[legacySubject]=legacy;
    const selectedSubject=subject(raw.selectedSubject)?raw.selectedSubject
      :raw.selectedSubject===undefined?legacySubject:null;
    return {selectedSubject,lastBySubject};
  }
  function next(state,lessons,code,excludeId){
    if(!subject(code))return null;
    const available=lessons.filter(l=>l.unit[0]===code&&l.id!==excludeId);
    const complete=new Set(state.completed||[]),saved=state.lastBySubject?.[code];
    return available.find(l=>l.id===saved?.id&&!complete.has(l.id))
      ||available.find(l=>!complete.has(l.id))||null;
  }
  return {subjects,subject,restore,next};
})();
