// Interface language (Italian / English).
//
// Italian is the source language of every string in the code, the tests and the generated pages.
// English is applied by looking up the exact (whitespace-normalised) text in `i18nEnglish`
// (src/i18n-en.js). Three lookup forms exist:
//   1. exact text            "Esplora"                      -> "Explore"
//   2. pattern with {0} {1}  "Porte · {0} / {1}"            -> "Doors · {0} / {1}"
//   3. numbers abstracted   "{#} istanze" matches "12 istanze"; the numbers are copied in order
//   4. " · " / " → " segments  "A · B" is translated part by part when the whole string is unknown
//   5. sentences             "Frase uno. Frase due." is translated sentence by sentence when still unknown
// A MutationObserver keeps text generated later by the application translated. Original Italian
// text is remembered per node, so switching back restores it exactly. While the language is Italian
// nothing is observed and nothing changes, so Italian pages behave exactly as before.
// Text drawn on a <canvas> is not part of the DOM: call t() for it.
const i18n={lang:'it',cache:new Map(),patterns:null,store:new WeakMap(),attrStore:new WeakMap(),observers:new Map(),missing:new Set(),queue:new Set(),timer:0};
const I18N_SEPARATORS=/( · | → )/,I18N_SENTENCES=/(?<=[.!?]) +(?=\S)/;
const I18N_ATTRIBUTES=['title','aria-label','placeholder','alt','aria-description'];
function i18nNormalise(text){return text.replace(/\s+/g,' ').trim()}
function i18nPatterns(){
 if(i18n.patterns)return i18n.patterns;
 i18n.patterns=Object.keys(i18nEnglish).filter(key=>/\{\d+\}/.test(key)).map(key=>{
  const source=key.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/\{\d+\}/g,'(.+?)');
  return [new RegExp('^'+source+'$'),i18nEnglish[key]]
 });
 return i18n.patterns
}
function i18nHas(key){return typeof i18nEnglish!=='undefined'&&Object.prototype.hasOwnProperty.call(i18nEnglish,key)}
// Entry for the text with its numbers replaced by {#}; the numbers are put back in order.
function i18nNumeric(core){
 const numbers=[],abstract=core.replace(/\d+(?:[.,]\d+)?/g,n=>{numbers.push(n);return '{#}'});
 if(!numbers.length||!i18nHas(abstract))return null;
 let k=0;
 return i18nEnglish[abstract].replace(/\{#\}/g,()=>numbers[k++]??'')
}
function i18nLookup(core){
 if(i18nHas(core))return i18nEnglish[core];
 for(const [pattern,value] of i18nPatterns()){
  const match=core.match(pattern);
  if(match)return value.replace(/\{(\d+)\}/g,(_,i)=>i18nText(match[+i+1]))
 }
 const numeric=i18nNumeric(core);
 if(numeric!==null)return numeric;
 if(I18N_SEPARATORS.test(core)){
  const parts=core.split(I18N_SEPARATORS),translated=parts.map((part,i)=>{if(i%2)return part;const found=i18nLookup(part);return found===null?part:found});
  if(translated.some((part,i)=>part!==parts[i]))return translated.join('')
 }
 if(I18N_SENTENCES.test(core)){
  const parts=core.split(I18N_SENTENCES),translated=parts.map(part=>{const found=i18nLookup(part);return found===null?part:found});
  if(translated.some((part,i)=>part!==parts[i]))return translated.join(' ')
 }
 return null
}
// Italian source text -> text in the current language. Leading and trailing whitespace is preserved.
function i18nText(text){
 if(i18n.lang==='it'||typeof text!=='string')return text;
 const core=i18nNormalise(text);
 if(!core)return text;
 let out=i18n.cache.get(core);
 if(out===undefined){out=i18nLookup(core);i18n.cache.set(core,out)}
 if(out===null){
  if(/[A-Za-zÀ-ÿ]{3,}/.test(core))i18n.missing.add(core);
  return text
 }
 return text.match(/^\s*/)[0]+out+text.match(/\s*$/)[0]
}
// Development aid: the pieces of an Italian text that still have no English entry (numbers abstracted).
function i18nGaps(text){
 const core=i18nNormalise(text);
 if(!/[A-Za-zÀ-ÿ]{3,}/.test(core)||i18nLookupQuiet(core))return [];
 if(I18N_SEPARATORS.test(core))return core.split(I18N_SEPARATORS).filter((_,i)=>i%2===0).flatMap(i18nGaps);
 if(I18N_SENTENCES.test(core))return core.split(I18N_SENTENCES).flatMap(i18nGaps);
 return [core.replace(/\d+(?:[.,]\d+)?/g,'{#}')]
}
function i18nLookupQuiet(core){
 if(i18nHas(core)||i18nNumeric(core)!==null)return true;
 return i18nPatterns().some(([pattern])=>pattern.test(core))
}
// Translate a string used by code (canvas labels, dynamic messages); {0}, {1}… are filled from the arguments.
function t(text,...values){
 const out=i18nText(text);
 return values.length?out.replace(/\{(\d+)\}/g,(_,i)=>values[+i]??''):out
}
function i18nSkipped(element){
 for(let e=element;e&&e.nodeType===1;e=e.parentNode){
  const tag=e.tagName;
  if(tag==='SCRIPT'||tag==='STYLE'||tag==='TEXTAREA'||tag==='CANVAS'||e.getAttribute?.('translate')==='no')return true
 }
 return false
}
function i18nTextNode(node){
 if(!node.parentNode||i18nSkipped(node.parentNode))return;
 const record=i18n.store.get(node),now=node.nodeValue;
 if(i18n.lang==='it'&&!record)return;
 if(record&&now===record.shown){
  const want=i18nText(record.source);
  if(want!==now){node.nodeValue=want;record.shown=want}
  return
 }
 // New node, or the application wrote fresh Italian text into it.
 const shown=i18nText(now);
 i18n.store.set(node,{source:now,shown});
 if(shown!==now)node.nodeValue=shown
}
function i18nElementAttributes(element){
 if(i18nSkipped(element))return;
 let records=i18n.attrStore.get(element);
 if(i18n.lang==='it'&&!records)return;
 for(const name of I18N_ATTRIBUTES){
  const now=element.getAttribute(name);
  if(now===null)continue;
  if(!records)i18n.attrStore.set(element,records={});
  const record=records[name];
  if(record&&now===record.shown){
   const want=i18nText(record.source);
   if(want!==now){element.setAttribute(name,want);record.shown=want}
   continue
  }
  const shown=i18nText(now);
  records[name]={source:now,shown};
  if(shown!==now)element.setAttribute(name,shown)
 }
}
function i18nWalk(root){
 if(!root)return;
 if(root.nodeType===3){i18nTextNode(root);return}
 if(root.nodeType!==1&&root.nodeType!==9)return;
 const doc=root.nodeType===9?root:root.ownerDocument;
 if(root.nodeType===1)i18nElementAttributes(root);
 const walker=doc.createTreeWalker(root,5);
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  if(node.nodeType===3)i18nTextNode(node);else i18nElementAttributes(node)
 }
}
function i18nFlush(){
 i18n.timer=0;
 const batch=[...i18n.queue];i18n.queue.clear();
 for(const item of batch){
  if(item.nodeType===1&&!item.isConnected)continue;
  if(item.nodeType===3)i18nTextNode(item);else i18nWalk(item)
 }
}
function i18nObserve(doc){
 if(!doc||typeof MutationObserver==='undefined'||i18n.observers.has(doc))return;
 const observer=new MutationObserver(records=>{
  for(const record of records){
   if(record.type==='childList')record.addedNodes.forEach(n=>i18n.queue.add(n));
   else if(record.type==='characterData')i18n.queue.add(record.target);
   else if(record.type==='attributes')i18n.queue.add(record.target)
  }
  if(!i18n.timer)i18n.timer=setTimeout(i18nFlush,0)
 });
 observer.observe(doc.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:I18N_ATTRIBUTES});
 i18n.observers.set(doc,observer)
}
function i18nRelease(){
 for(const [doc,observer] of i18n.observers)if(!doc.defaultView||i18n.lang==='it'){observer.disconnect();i18n.observers.delete(doc)}
}
function i18nDocuments(){
 const docs=[document];
 for(const frame of document.querySelectorAll?.('iframe')||[]){try{if(frame.contentDocument?.documentElement)docs.push(frame.contentDocument)}catch(e){}}
 return docs
}
function i18nApply(){
 for(const doc of i18nDocuments()){
  i18nWalk(doc.documentElement);
  if(i18n.lang!=='it')i18nObserve(doc)
 }
 i18nRelease()
}
function setLanguage(lang){
 if(lang!=='it'&&lang!=='en')lang='it';
 if(lang==='en'&&typeof i18nEnglish==='undefined'&&typeof atlasLoadChunk==='function'){
  atlasLoadChunk('i18n-en').then(()=>setLanguage('en'));return}
 i18n.lang=lang;
 try{localStorage.setItem('atlas.lang',lang)}catch(e){}
 document.documentElement.setAttribute('lang',lang);
 i18nApply();
 for(const code of ['it','en'])document.getElementById?.('lang'+code[0].toUpperCase()+code[1])?.setAttribute('aria-pressed',String(code===lang));
 if(typeof render==='function')try{render()}catch(e){}
 document.dispatchEvent?.(new CustomEvent('atlaslanguage',{detail:lang}))
}
// Preferred language: ?lang=, then the saved choice; Italian otherwise (the welcome dialog offers English
// to visitors whose browser is not Italian).
function i18nInit(){
 try{
  if(typeof document==='undefined'||!document.documentElement||!document.documentElement.setAttribute)return;
  const asked=new URLSearchParams(location.search).get('lang');
  let saved=null;try{saved=localStorage.getItem('atlas.lang')}catch(e){}
  // First visit: follow the browser language (English unless it is Italian); automated browsers stay Italian.
  const browser=/^it\b/i.test(navigator.language||'it')||navigator.webdriver?'it':'en';
  const lang=asked||saved||browser;
  // Frames are rebuilt when the view changes: translate each new document as soon as it loads.
  for(const frame of document.querySelectorAll('iframe'))frame.addEventListener('load',()=>{if(i18n.lang!=='it')i18nApply()});
  setLanguage(lang)
 }catch(e){}
}
setTimeout(i18nInit,0);
