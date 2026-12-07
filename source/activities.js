/* Keep starter lesson IDs and step indices unchanged: existing highlights and answers use them. */
(() => {
  const starters=window.GED_LESSONS;
  window.GED_LESSONS=window.GED_UNITS.flatMap(unit=>[
    ...starters.filter(lesson=>lesson.unit===unit.id),
    ...window.GED_GUIDED_LESSONS.filter(lesson=>lesson.unit===unit.id)
  ]);
})();
