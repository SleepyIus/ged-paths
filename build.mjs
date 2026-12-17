import fs from 'node:fs';
import {resourceIndex} from './resource-index.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const read=p=>fs.readFileSync(path.join(dir,p),'utf8');
const data=file=>JSON.stringify(JSON.parse(read('data/'+file+'.json'))).replaceAll('<','\\u003c');
const scripts=[
 'window.GED_UNITS='+data('curriculum')+';',
 'window.GED_GUIDED_LESSONS='+data('guided-lessons')+';',
 'window.GED_KAPLAN='+data('kaplan-lessons')+';',
 'window.GED_MEDIA='+data('lesson-media')+';',
 ...['lessons','activities','subjects','diagrams'].map(f=>read('source/'+f+'.js'))
].join('\n');
fs.writeFileSync(path.join(dir,'RESOURCES.md'),resourceIndex(scripts));
const html=read('source/index.html')
 .replace('/* APP_STYLES */',()=>read('source/styles.css'))
 .replace('/* APP_DATA */',()=>scripts)
 .replace('/* APP_CODE */',()=>read('source/app.js'));
fs.mkdirSync(path.join(dir,'dist'),{recursive:true});
for(const file of ['index.html','dist/index.html'])fs.writeFileSync(path.join(dir,file),html);
console.log('Built standalone app ('+Buffer.byteLength(html)+' bytes).');
