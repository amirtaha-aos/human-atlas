import assert from 'node:assert/strict';
import fs from 'node:fs';
import {organDestination,destinationForRecord} from '../dist/organ-navigation.js';
const root=new URL('../dist/',import.meta.url);
const read=name=>fs.readFileSync(new URL(name,root),'utf8');
const catalog=JSON.parse(read('organ-catalog.json'));
const body=JSON.parse(read('assets/body/manifest.json'));
const brain=JSON.parse(read('assets/manifest.json'));
const brainContent=JSON.parse(read('anatomy.json'));
const dictionary=new Map(brainContent.map(row=>[row.en.toLowerCase(),row]));
const brainOrgan=catalog.organs.find(o=>o.id==='brain');
assert.equal(brainOrgan.viewer,'brain');
assert.equal(organDestination(brainOrgan),'organ.html?organ=brain');
assert.equal(brain.nodes.length,437);
for(const part of brain.nodes){
  const description=dictionary.get(part.label.toLowerCase());
  assert(description,'Missing brain content: '+part.label);
  for(const key of ['fa','en','descriptionFa','descriptionEn','functionFa','functionEn'])assert(description[key]?.trim(),part.label+' '+key);
}
let brainRoutes=0;
for(const part of body.nodes){
  if(catalog.recordToOrgan[part.id]==='brain'){
    assert.equal(destinationForRecord(part,catalog),'organ.html?organ=brain');brainRoutes++;
  }
}
for(const page of ['index.html','organ.html','brain-view.html','dissection.html']){
  const html=read(page);
  assert(!/<header>[\s\S]*?href="brain\.html"[\s\S]*?<\/header>/.test(html),'Separate brain header link remains');
  assert(html.includes('HUMAN<span'),'Shared brand missing: '+page);
  for(const match of html.matchAll(/<[^>]*\bdata-fa="([^"]*)"[^>]*>/g)){
    assert(match[1].trim(),'Empty Persian UI copy: '+page);
    assert(/\bdata-en="[^"]+"/.test(match[0]),'Missing English UI copy: '+page);
  }
}
assert(read('brain-view.html').includes('aria-current="page"'));
assert(read('brain.html').includes("query.set('organ','brain')"),'Legacy bookmark must enter organ route');
assert(read('organ.html').includes('organ-entry.js'));
// Check local assets referenced by all application HTML and ES modules.
const missing=[];
for(const name of fs.readdirSync(root).filter(n=>/\.(js|html)$/.test(n))){
  for(const match of read(name).matchAll(/(?:src|href)="([^"?#]+)(?:[^"\s]*)"/g)){
    const target=match[1];
    if(/^(?:https?:|#|data:|mailto:)/.test(target)||target==='./'||target.includes('${'))continue;
    if(!fs.existsSync(new URL(target,root)))missing.push(name+': '+target);
  }
}
assert.deepEqual(missing,[]);
const report={date:'2026-10-27',passed:true,organPages:catalog.organs.length,bodyStructureRoutes:body.nodes.length,bodyBrainRoutes:brainRoutes,brainStructures:brain.nodes.length,brainBilingualRecords:brainContent.length,legacyBrainBookmarks:true,sharedBrand:true,missingLocalAssets:missing,browserVisualQA:'See integration-qa-status.json for observed interactions and remaining browser limitations.'};
fs.writeFileSync(new URL('../integration-validation.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
