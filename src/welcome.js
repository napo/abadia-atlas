// First-visit welcome (three short steps) and the "Il progetto" page. The welcome shows once; the choice is
// kept in localStorage ("atlas.welcome"). Automated browsers skip it unless the address has ?welcome=1.
const welcome={step:0,count:3};
function welcomeOpen(){
 welcome.step=-1;welcomeStep(1);
 for(const code of ['It','En'])$('#welcome'+code)?.setAttribute('aria-pressed',String((i18n?.lang||'it')===code.toLowerCase()));
 $('#welcome').showModal()
}
function welcomeStep(delta){
 const step=Math.max(0,Math.min(welcome.count-1,welcome.step+delta));
 if(delta>0&&welcome.step===welcome.count-1){welcomeClose();return}
 welcome.step=step;
 document.querySelectorAll('#welcome .step').forEach(s=>{s.hidden=Number(s.dataset.step)!==step});
 document.querySelectorAll('#welcome .dots i').forEach((dot,i)=>dot.classList.toggle('on',i===step));
 $('#welcomeBack').hidden=step===0;
 $('#welcomeNext').textContent=step===welcome.count-1?'Inizia':'Avanti'
}
function welcomeSave(){try{if($('#welcomeSkip').checked)localStorage.setItem('atlas.welcome','1')}catch(e){}}
function welcomeClose(){$('#welcome').close()}
function aboutOpen(){$('#aboutDialog').showModal()}
function welcomeStart(){
 try{
  if(typeof location==='undefined'||!$('#welcome')?.showModal)return;
  const forced=new URLSearchParams(location.search).get('welcome')==='1';
  if(!forced&&navigator.webdriver)return;
  let seen=null;try{seen=localStorage.getItem('atlas.welcome')}catch(e){}
  if(seen&&!forced)return;
  welcomeOpen()
 }catch(e){}
}
document.addEventListener?.('atlaslanguage',()=>{for(const code of ['It','En'])$('#welcome'+code)?.setAttribute('aria-pressed',String(i18n.lang===code.toLowerCase()))});
setTimeout(welcomeStart,1200);
