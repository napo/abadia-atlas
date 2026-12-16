// Pure-function tests for the language module and dictionary hygiene (no browser needed).
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const sandbox={console,setTimeout:()=>0,URLSearchParams,document:undefined,location:{search:''}};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('src/i18n-en.js','utf8')+'\n'+fs.readFileSync('src/i18n.js','utf8')+'\nthis.i18n=i18n;this.i18nText=i18nText;this.t=t;this.i18nGaps=i18nGaps;this.dict=i18nEnglish;',sandbox);
const {i18n,i18nText,t,i18nGaps,dict}=sandbox;

// Italian is a strict pass-through.
assert.equal(i18nText('Esplora'),'Esplora');
assert.equal(t('Stanza {0}',5),'Stanza 5');

i18n.lang='en';i18n.cache.clear();
assert.equal(i18nText('Esplora'),'Explore');                                   // exact
assert.equal(i18nText('  Esplora \n'),'  Explore \n');                         // whitespace preserved
assert.equal(i18nText('12 istanze'),'12 instances');                           // numbers abstracted
assert.equal(i18nText('Stanza 114'),'Room 114');
assert.equal(i18nText('12-34 · stanza · sch. 5'),'12-34 · room · scr. 5');      // segments
assert.equal(i18nText('Esplora · nome sconosciuto'),'Explore · nome sconosciuto'); // partial: unknown part kept
assert.equal(i18nText('Testo del tutto sconosciuto'),'Testo del tutto sconosciuto');
assert(i18n.missing.has('Testo del tutto sconosciuto'));
assert.equal(i18nText('3 / 5'),'3 / 5');                                       // numbers need no entry
assert.equal(JSON.stringify(i18nGaps('Esplora · 7 istanze')),'[]');
assert.equal(JSON.stringify(i18nGaps('Frase ignota 12')),'["Frase ignota {#}"]');
dict['Pagina {0} di {1}']='Page {0} of {1}';i18n.patterns=null;i18n.cache.clear();   // {0} patterns, as used by code
assert.equal(i18nText('Pagina 2 di 9'),'Page 2 of 9');
assert.equal(t('Pagina {0} di {1}',2,9),'Page 2 of 9');
assert.equal(i18nText('Canvas attivo. Prova grafica non riuscita.'),'Canvas is active. The graphics test failed.'); // sentences
delete dict['Pagina {0} di {1}'];i18n.patterns=null;i18n.cache.clear();

// Dictionary hygiene: placeholders must agree between key and value; no blank or identical-by-accident entries.
const holes=s=>(s.match(/\{#\}/g)||[]).length,indexed=s=>(s.match(/\{\d+\}/g)||[]).length;
for(const [key,value] of Object.entries(dict)){
 assert(typeof value==='string'&&value.trim(),'empty English for '+key);
 assert.equal(holes(key),holes(value),'{#} count differs: '+key);
 assert.equal(indexed(key),indexed(value),'{n} count differs: '+key);
 assert.equal(key,key.replace(/\s+/g,' ').trim(),'key not normalised: '+key);
}
console.log(JSON.stringify({entries:Object.keys(dict).length,tests:'i18n invariants passed'}));
