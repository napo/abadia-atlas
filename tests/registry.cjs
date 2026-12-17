// Consistency of the control-group registry (no browser): parity between workspaces, valid stages and levels,
// and every registered group really exists in the built page.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const sandbox={console,inLab:false,journeyCurrent:()=>'sections'};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('src/registry.js','utf8')+';this.controlGroups=controlGroups;this.registry=registry;this.registryFits=registryFits;this.registryStages=registryStages;',sandbox);
const {controlGroups,registryFits,registryStages}=sandbox;
const levels=['original','deduced','hypothetical','literary'],expert=['openings','bays','geometry','download','method','labguide','inspect'];
const ids=new Set();
for(const g of controlGroups){
 assert(!ids.has(g.id),'duplicate group '+g.id);ids.add(g.id);
 assert(g.title&&g.sel,'incomplete '+g.id);
 assert(g.stages==='*'||(Array.isArray(g.stages)&&g.stages.length&&g.stages.every(s=>registryStages.includes(s))),'bad stages '+g.id);
 assert(g.levels.every(l=>levels.includes(l)),'bad level '+g.id);
}
let parity=0;
for(const stage of registryStages)for(const g of controlGroups){
 // Rule 2: what Explore shows, the Laboratory shows too (except explicit links to the Laboratory).
 if(registryFits(g,stage,false)&&!g.link){assert(registryFits(g,stage,true),g.id+' is in Explore but not in the Laboratory at '+stage);parity++}
 // Rule 3: expert groups never appear in Explore.
 if(expert.includes(g.id))assert(!registryFits(g,stage,false),g.id+' must stay out of Explore');
 // "all tools" widens the Laboratory to every lab group.
 if(g.lab)assert(registryFits(g,stage,true,true),g.id+' missing with all tools');
}
// Every registered group exists in the built page.
const page=fs.readFileSync('docs/offline.html','utf8'),missing=[];
for(const g of controlGroups){
 const m=g.sel.match(/^#([\w-]+)$/)||g.sel.match(/^\[data-group=(\w+)\]$/);
 const needle=g.sel[0]==='#'?'id="'+m[1]+'"':'data-group="'+m[1]+'"';
 if(!page.includes(needle))missing.push(g.id)
}
assert.deepEqual(missing,[],'groups missing from the page: '+missing);
const perStage=Object.fromEntries(registryStages.map(s=>[s,{explore:controlGroups.filter(g=>registryFits(g,s,false)).length,lab:controlGroups.filter(g=>registryFits(g,s,true)).length}]));
console.log(JSON.stringify({groups:controlGroups.length,parityChecks:parity,perStage,tests:'registry invariants passed'}));
