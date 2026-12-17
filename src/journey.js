// Guided path of the Explore workspace: Fuori → Sezioni → Mappe → Stanze → Visita.
// Each stage opens one of the existing views (nothing is duplicated) and shows a card that says what the
// visitor is looking at and how much of it is original, deduced, hypothetical or literary.
// The Laboratory keeps the technical tabs; both act on the same scene and state.
const stageState={key:''};
const journeyStages=[
 {key:'outside',label:'Fuori',title:'L’abbazia sulla montagna',
  text:'Il luogo: un’abbazia benedettina isolata su un promontorio, in una giornata di tardo autunno del 1327. L’impronta e le quote dell’edificio vengono dal gioco; terreno, strada, bosco e mura sono ipotesi storiche.',
  levels:['original','hypothetical'],
  subs:()=>['Abbazia sulla montagna','Vista dalla valle','Sentiero di accesso','Porta dell’abbazia','Vista aerea','Bosco','Promontorio','Tramonto sulla valle'].map((name,i)=>[name,()=>landscapeView(i)])},
 {key:'sections',label:'Sezioni',title:'Dentro l’edificio, in sezione',
  text:'Togli i tetti, scegli un piano o taglia l’abbazia lungo un asse per vedere come si sovrappongono ambienti, scale e cortili. Piani, scale e porte vengono dai dati del gioco; facciate e volte sono dedotte.',
  levels:['original','deduced','hypothetical'],
  subs:()=>[['Con i tetti',0],['Biblioteca',1],['Scriptorium',2],['Piano terra',3]].map(([name,i])=>[name,()=>unityOpen(i,0),()=>united()&&$('#uLevel').selectedIndex===i])},
 {key:'maps',label:'Mappe',title:'Piante e ambienti',
  text:'Le schermate del gioco sulla loro griglia e gli ambienti dell’abbazia con i collegamenti. Clicca un numero per aprire la schermata, oppure scegli due punti per trovare un percorso.',
  levels:['original','deduced'],
  subs:()=>[['Mappa',()=>mode(0),()=>view===0],['Ambienti',()=>mode(5),()=>view===5]]},
 {key:'rooms',label:'Stanze',title:'Le singole stanze',
  text:'Una stanza alla volta, con superfici, aperture e arredi. Scorri le stanze con Avanti e Indietro oppure studia l’ingresso. Le funzioni degli ambienti sono ipotesi.',
  levels:['original','deduced','hypothetical'],
  subs:()=>[['Stanze',()=>mode(1),()=>view===1],['Ingresso',()=>mode(3),()=>view===3]]},
 {key:'visit',label:'Visita',title:'Visita con Guglielmo o Adso',
  text:'Cammina nell’abbazia con WASD o con i tasti freccia e guarda con il mouse. Con il tasto C passi dalla prima persona alla terza, all’isometria e alla vista dall’alto. Dal portale puoi uscire sul sentiero e nel bosco. Luce, polvere e fiamme seguono l’ora del giorno.',
  levels:['original','deduced','hypothetical','literary'],
  subs:()=>[]},
];
const journeyLevels={
 original:['Originale','dati del gioco'],deduced:['Dedotto','vincoli architettonici'],
 hypothetical:['Ipotetico','ricostruzione storica'],literary:['Letterario','lettura di Eco']
};
// Which stage the current view belongs to.
function journeyCurrent(){
 if(typeof tour!=='undefined'&&tour.open)return 'visit';
 if(view===0||view===5)return 'maps';
 if(view===1||view===2||view===3)return 'rooms';
 if(view===4)return (typeof landscapeActive==='function'&&landscapeActive())||outside()?'outside':'sections';
 return 'sections'
}
function journeyGo(key){
 if(typeof tour!=='undefined'&&tour.open&&key!=='visit')tourClose();
 if(inLab)workspace(false);
 if((key==='outside'||key==='sections')&&view!==4)mode(4);
 if(key==='outside')landscapeOpen();
 else if(key==='sections')unityOpen(0,0);
 else if(key==='maps')mode(0);
 else if(key==='rooms')mode(1);
 else if(key==='visit')tourOpen();
 journeyUpdate()
}
function journeyUpdate(){
 if(typeof registryApply==='function')registryApply();
 const bar=$('#journey');
 if(!bar||!bar.querySelectorAll)return;
 const key=journeyCurrent(),stage=journeyStages.find(s=>s.key===key);
 bar.querySelectorAll('button[data-stage]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.stage===key)));
 // Sub-choices of the stage (camera presets, floors, map kinds). Rebuilt only when the stage changes.
 const subs=$('#journeySub'),sub=stage.subs();
 if(stageState.key!==key){
  stageState.key=key;
  subs.replaceChildren(...sub.map(([name,run],i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>{run();journeyUpdate()};return b}));
  const card=$('#stageCard');
  card.innerHTML='<div class="kicker">Tappa '+(journeyStages.indexOf(stage)+1)+' di '+journeyStages.length+'</div><h3>'+stage.title+'</h3><p>'+stage.text+'</p>'+
   '<div class="levels" aria-label="Livelli di evidenza">'+stage.levels.map(l=>'<span class="lvl lvl-'+l+'" title="'+journeyLevels[l][1]+'">'+journeyLevels[l][0]+'</span>').join('')+'</div>'+
   '<div class="bridge"><button class="inline exploreOnly" onclick="workspace(true)">Strumenti avanzati · Laboratorio</button>'+
   '<button class="inline labOnly" onclick="workspace(false)">Torna a Esplora</button>'+
   '<label class="labOnly"><input type="checkbox" onchange="registry.all=this.checked;registryApply()"> Mostra gli strumenti di tutte le tappe</label></div>'
 }
 registryApply();
 [...subs.children].forEach((b,i)=>{const test=sub[i]?.[2];b.setAttribute('aria-pressed',String(!!test&&!!test()))})
}
// Runs synchronously at the end of the page script, before the first paint: the opening
// stage is set up directly, so the default section view is never drawn first. Returns
// false when the caller should open the default view instead (automated browsers without
// an explicit stage keep the historical start).
function journeyStart(){
 try{
  if(typeof location==='undefined'||!$('#journey'))return false;
  const asked=new URLSearchParams(location.search).get('stage');
  if(!asked&&navigator.webdriver)return false;
  journeyGo(journeyStages.some(s=>s.key===asked&&s.key!=='visit')?asked:'outside');
  return true
 }catch(e){return false}
}
if(typeof MutationObserver!=='undefined'&&typeof document!=='undefined'&&document.querySelector?.('#heading')){
 new MutationObserver(()=>requestAnimationFrame(journeyUpdate)).observe(document.querySelector('#heading'),{childList:true,characterData:true,subtree:true})
}

