/* These drawings use only the values in the worked examples. */
window.GED_DIAGRAM = (() => {
 const green='#166a5a',ink='#203b3b',amber='#a04e22',pale='#e2f2ec',grid='#ccdeda';
 const point=(x,y,r=4,c=green)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
 const label=(x,y,t,c=ink,size=15)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'" text-anchor="middle">'+t+'</text>';
 const path=(d,c=green,fill='none',stroke=2)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+stroke+'" fill="'+fill+'"/>';
 const dashed=d=>'<g stroke-dasharray="5 5">'+path(d,amber)+'</g>';
 const array=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 function plot(x,y){
  let lines='';
  for(let i=x%22;i<=310;i+=22)lines+=path('M'+i+' 10V173',grid,'none',1);
  for(let i=y%22;i<=173;i+=22)lines+=path('M30 '+i+'H310',grid,'none',1);
  return lines+path('M30 '+y+'H315m-5 -4 5 4 -5 4M'+x+' 173V8m-4 5 4 -5 4 5',ink)+label(328,y+5,'x')+label(x-12,13,'y')+label(x-10,y+16,'0',ink,12);
 }
 function bars(a,b){
  return a.map((h,i)=>{
   const x=68+93*i;
   return path('M'+x+' 144v-'+(h*2.6)+'h24V144Z',green,green,0)+
    path('M'+(x+26)+' 144v-'+(b[i]*2.6)+'h24V144Z',amber,amber,0)+
    label(x+12,137-h*2.6,h,green)+label(x+38,137-b[i]*2.6,b[i],amber)+label(x+25,166,['Mon','Tue','Wed'][i]);
  }).join('');
 }
 const figs={
  615:['Deliveries per day. Route A is the left bar of each pair.',label(98,15,'Route A',green)+label(231,15,'Route B',amber)+bars([20,35,40],[30,30,35])+path('M42 144H320',ink)],
  624:['The two smaller slices together equal half the budget.',path('M99 90V16a74 74 0 0 1 0 148Z',green,pale)+path('M99 90v74a74 74 0 0 1 -70.378 -96.868Z',green,'#99cabb')+path('M99 90 28.622 67.132A74 74 0 0 1 99 16Z',green,'#ffdfb8')+label(136,96,'50%')+label(66,117,'30%')+label(74,57,'20%')+label(253,54,'Space  50%')+label(253,92,'Food  30%')+label(253,130,'Music  20%')],
  636:['Each dot represents one worker. The gap at 3 through 5 means no workers missed those numbers of days.',path('M26 111H315',ink)+array(7,i=>label(44+i*42,137,i)+array([2,3,2,0,0,0,1][i],j=>point(44+i*42,94-25*j,9)))+label(170,168,'Days missed')],
  641:['Each bar represents a range of waiting times. The bars touch because the ranges are consecutive.',[3,8,6,3].map((n,i)=>path('M'+(34+68*i)+' 134v-'+n*14+'h68V134Z',green,i===1?'#9bcdbe':pale)+label(68+68*i,128-n*14,n)+label(68+i*68,154,['0–4','5–9','10–14','15–19'][i])).join('')+label(170,177,'Wait in minutes')],
  778:['A filled point includes 3. The ray shows all greater numbers.',path('M22 90H318',ink)+array(7,i=>path('M'+(38+44*i)+' 84v12',ink)+label(38+44*i,120,i))+path('M170 90H319m-11 -10 11 10 -11 10',green,'none',5)+point(170,90,8)+label(226,59,'x ≥ 3',green,20)],
  794:['Both points have a height of 2. They are five units apart.',plot(170,108)+dashed('M104 108V64H214V108')+point(104,64)+point(214,64)+label(91,51,'A (−3, 2)')+label(229,51,'B (2, 2)')],
  801:['The line crosses the y-axis at 3 and the x-axis at 3.',plot(126,130)+path('M78 16 232 170',green,'none',3)+point(126,64)+point(192,130)+label(161,55,'(0, 3)')+label(219,119,'(3, 0)')],
  806:['A run of 4 and a rise of 2 give a slope of one half.',plot(170,86)+path('M36 153 304 19',green,'none',3)+dashed('M126 108H214V64')+point(126,108)+point(214,64)+label(172,133,'Run 4',amber)+label(253,106,'Rise 2',amber)+label(84,142,'(−2, −1)')+label(196,45,'(2, 1)')],
  825:['Both lines pass through (2, 3).',plot(106,142)+path('M59 167 207 19',green,'none',3)+path('M94 20 241 167',amber,'none',3)+point(150,76,5,ink)+label(202,80,'(2, 3)')+label(254,27,'y = x + 1',green)+label(269,131,'y = 5 − x',amber)],
  862:['Equal sides have equal angles opposite them.',path('M170 26 122 158H218Z',green,pale)+path('M139 88l16 6m30 0 16 -6',amber, 'none',3)+label(170,18,'A')+label(107,165,'B')+label(233,165,'C')+label(170,80,'40°')+label(149,149,'70°')+label(191,149,'70°')],
  868:['The 13-inch diagonal is the hypotenuse.',path('M48 33H288V133H48Z',green,pale)+path('M48 133 288 33',amber,'none',3)+path('M276 133v-12h12')+label(168,158,'12 in')+label(312,89,'5 in')+label(149,69,'13 in',amber)],
  873:['The 4 cm height is perpendicular to the base.',path('M38 138 110 42H302L230 138Z',green,pale)+dashed('M110 42V138')+path('M110 126h12v12',amber)+label(134,163,'8 cm')+label(46,83,'5 cm')+label(143,96,'4 cm',amber)],
  878:['Two radii make one diameter.',point(170,88,75,pale)+'<circle cx="170" cy="88" r="75" stroke="'+green+'" stroke-width="2"/>'+path('M95 88H245')+path('M170 88V13',amber,'none',3)+point(170,88)+label(195,61,'5 ft',amber)+label(170,111,'10 ft')],
  905:['Subtract the missing corner once. Its dashed sides are outside the floor.',path('M90 28h100v40h60v80H90Z',green,pale)+dashed('M190 28h60v40')+label(142,19,'5 m')+label(220,20,'3 m',amber)+label(276,53,'2 m',amber)+label(275,113,'4 m')+label(65,94,'6 m')+label(170,170,'8 m')],
  156:['The blocked road connects the falling tree to the detour.',array(3,i=>path('M'+(5+119*i)+' 55h92v70h-92Z',grid,pale)+label(51+i*119,84,['Tree','Road','Bus takes'][i])+label(51+i*119,105,['falls','blocked','detour'][i]))+path('M100 90h19l-6 -6m6 6 -6 6M219 90h19l-6 -6m6 6 -6 6')],
  1130:['The plant cell has a wall outside the membrane and a large compartment for water.',path('M22 19h149v142H22Z',green,pale,6)+path('M30 27h133v126H30Z',green,'white')+path('M46 42Q98 24 140 47V94Q83 118 46 99Z','#5a89a7','#ddecf7')+point(74,130,15,'#9b798e')+path('M172 21H208M163 36l45 17M130 77l78 10M74 130H208',ink)+label(264,25,'Cell wall')+label(264,58,'Membrane')+label(264,92,'Vacuole')+label(264,135,'Nucleus')],
  1157:['Arrows show energy traveling from food to its consumer.',label(43,95,'Grass')+label(155,28,'Rabbits')+label(113,155,'Grasshoppers')+label(237,155,'Birds')+label(301,95,'Hawks')+path('M56 74 109 30l-11 1m11 -1 -3 11M202 28l75 46 -4 -11m4 11 -12 1M52 104l38 31 -3 -12m3 12 -12 -1M175 150h34l-8 -6m8 6 -8 6M249 135l35 -30 -11 2m11 -2 -3 11')],
  1170:['New crust forms at the ridge and moves away on both sides.',path('M10 110H125L170 65 215 110H330V150H10Z',green,pale)+path('M145 110 170 85 195 110',amber,'none',4)+path('M125 81H36l9 -7m-9 7 9 7M215 81H304l-9 -7m9 7 -9 7')+label(170,48,'Youngest')+label(62,133,'Older')+label(278,133,'Older')],
  1007:['Both chambers must reach their own threshold to override the veto.',label(170,20,'Senate')+path('M24 42h292',grid,'none',13)+path('M24 42H225',green,'none',13)+path('M219 29v26',ink)+label(170,73,'62 votes · 60 needed')+label(170,110,'House')+path('M24 131h292',grid,'none',13)+path('M24 131H215',amber,'none',13)+path('M219 118v26',ink)+label(170,163,'255 votes · 260 needed')]
 };
 return page=>{
  if(!Object.hasOwn(figs,page))return '';
  const [caption,drawing]=figs[page];
  return '<figure class="diagram"><svg viewBox="0 0 340 180" role="img" aria-label="'+caption+'">'+drawing+'</svg><figcaption>'+caption+'</figcaption></figure>';
 };
})();
