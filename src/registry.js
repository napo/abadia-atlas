// Registry of control groups: the single declaration of what each side-panel group is, where it belongs and who sees it.
//
//  stages    journey stages the group belongs to ('*' = every stage); see journey.js
//  explore   shown in the guided Explore workspace (only the groups of the current stage)
//  lab       shown in the Laboratory (the groups of the current stage, or every group with "all tools")
//  link      Explore-only pointer to the Laboratory (exempt from the parity rule)
//  levels    evidence levels the controls act on: original, deduced, hypothetical, literary
//
// Rules, enforced by tests/registry.cjs and tests/registry-firefox.py:
//  1. every control in the side panel lives inside a registered group (no orphans);
//  2. whatever Explore shows for a stage the Laboratory shows too (explore implies lab), plus the expert groups;
//  3. Explore never shows an expert group (openings, bays, geometry, downloads, method notes).
// Both workspaces act on one scene; only which groups are visible changes.
const controlGroups=[
 {id:'stage',title:'Tappa',sel:'#stageCard',stages:'*',explore:true,lab:true,levels:[]},
 {id:'labguide',title:'Strumenti di analisi',sel:'#labGuide',stages:'*',explore:false,lab:true,levels:[]},
 {id:'entrance',title:'Studio dell’ingresso',sel:'#entranceHelp',stages:['rooms'],explore:true,lab:true,levels:['original','deduced']},
 {id:'selectors',title:'Schermate',sel:'#selectors',stages:['rooms'],explore:true,lab:true,levels:['original']},
 {id:'parts',title:'Schermata',sel:'#parts',stages:['rooms'],explore:true,lab:true,levels:['original','deduced']},
 {id:'roomHelp',title:'Analizza questa stanza',sel:'#roomHelp',stages:['rooms'],explore:true,lab:false,link:true,levels:[]},
 {id:'inspect',title:'Blocchi',sel:'#inspect',stages:['rooms'],explore:false,lab:true,levels:['original']},
 {id:'route',title:'Trova un percorso',sel:'#routePanel',stages:['sections'],explore:true,lab:true,levels:['deduced']},
 {id:'landscape',title:'Paesaggio',sel:'#landscapePanel',stages:['outside'],explore:true,lab:true,levels:['hypothetical']},
 {id:'exterior',title:'Abbazia dall’esterno',sel:'#exteriorPanel',stages:['outside'],explore:true,lab:true,levels:['deduced','hypothetical','literary']},
 {id:'exteriorLink',title:'Esterno · abbazia completa',sel:'#outsideBtn',stages:['sections'],explore:true,lab:true,levels:['hypothetical']},
 {id:'unityOpen',title:'Abbazia unificata · sezioni 3D',sel:'#unityBtn',stages:['sections'],explore:true,lab:true,levels:['original','deduced','hypothetical']},
 {id:'unity',title:'Abbazia unificata',sel:'#unityPanel',stages:['sections'],explore:true,lab:true,levels:['original','deduced','hypothetical']},
 {id:'where',title:'Dove vuoi andare?',sel:'[data-group=where]',stages:['sections'],explore:true,lab:true,levels:['original']},
 {id:'planes',title:'Vista e piani',sel:'[data-group=planes]',stages:['sections'],explore:true,lab:true,levels:['original','deduced']},
 {id:'layers',title:'Elementi e livelli',sel:'[data-group=layers]',stages:['sections'],explore:true,lab:true,levels:['original','deduced','hypothetical','literary']},
 {id:'studies',title:'Studi',sel:'[data-group=studies]',stages:['outside','sections'],explore:true,lab:true,levels:['literary','hypothetical']},
 {id:'openings',title:'Facciate interne · aperture',sel:'[data-group=openings]',stages:['sections'],explore:false,lab:true,levels:['hypothetical']},
 {id:'bays',title:'Soffitti e volte · sezioni',sel:'[data-group=bays]',stages:['sections'],explore:false,lab:true,levels:['hypothetical']},
 {id:'geometry',title:'Geometria e controlli',sel:'[data-group=geometry]',stages:['sections'],explore:false,lab:true,levels:['original','deduced']},
 {id:'download',title:'Scarica modello',sel:'[data-group=download]',stages:['outside','sections'],explore:false,lab:true,levels:[]},
 {id:'method',title:'Metodo e fonti',sel:'[data-group=method]',stages:'*',explore:false,lab:true,levels:[]},
];
const registry={all:false};
const registryStages=['outside','sections','maps','rooms','visit'];
// Is the group offered in this workspace at this stage? (also used by the tests, without a DOM)
function registryFits(group,stage,lab,all=false){
 const here=group.stages==='*'||group.stages.includes(stage);
 if(lab)return group.lab&&(here||all);
 return group.explore&&here
}
function registryApply(){
 try{
  if(typeof document==='undefined'||typeof document.querySelector!=='function')return;
  const stage=journeyCurrent();
  for(const group of controlGroups){
   const el=group.el||(group.el=document.querySelector(group.sel));
   if(!el||typeof el.toggleAttribute!=='function')continue;
   if(!el.dataset.group)el.dataset.group=group.id;
   el.toggleAttribute('data-nofit',!registryFits(group,stage,inLab,registry.all))
  }
 }catch(e){}
}
