(()=>{
'use strict';
const $=i=>document.getElementById(i),all=(q,e=document)=>[...e.querySelectorAll(q)];
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('escalada-'+k))??d}catch{return d}};
const set=(k,v)=>{try{localStorage.setItem('escalada-'+k,JSON.stringify(v))}catch{}};
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const num=(n,s)=>(s&&n>0?'+':n<0?'−':'')+Math.abs(n).toLocaleString('es-ES',{maximumFractionDigits:1});
const date=t=>{const[a,m,d]=t.split('-').map(Number);return new Date(a,m-1,d)};
const plus=(t,n)=>{const d=date(t);return iso(new Date(d.getFullYear(),d.getMonth(),d.getDate()+n))};
const sunday=t=>plus(t,-date(t).getDay()); // la semana va de domingo a sábado
const weeks=(a,b)=>Math.round((date(b)-date(a))/6048e5);
const today=iso(new Date()),cur=sunday(today);

// ---------- Datos guardados ----------
// S: Mis datos. W: una entrada por semana {on, lock, hard, kg}
const F=['obj','proy','peso','lastre','dom','fon','face','ini'],KG=['lastre','dom','fon','face'];
const old=get('hangs',null);
let S=get('datos',{peso:old?.p,lastre:old?.l,ini:get('inicio','')});
let W=get('semanas',null);
if(!W){ // versión anterior: semanas de lunes a domingo
  W={};const at=k=>W[k]??={on:{},lock:{},kg:{}},m=get('marcas',null),reg=get('registro',{});
  if(m?.wk)at(sunday(m.wk)).on=m.on||{};
  get('fuerte',[]).forEach(d=>at(sunday(d)).hard=true);
  if(S.ini)for(const n in reg)Object.assign(at(plus(sunday(S.ini),(n-1)*7)).kg,{peso:reg[n].p,lastre:reg[n].l});
}
let view=cur;
const wk=(k=view)=>W[k]||{on:{},lock:{},kg:{}};
const edit=f=>{f(W[view]??={on:{},lock:{},kg:{}});set('semanas',W)};
const value=x=>{const n=parseFloat(x);return isFinite(n)?n:null};
const past=()=>view<cur,future=()=>view>cur;

// ---------- Grados y estimación ----------
// Semanas orientativas para pasar del grado anterior a cada uno, entrenando con constancia.
// Es una estimación propia: parte de medias de registros de 8a.nu (primer 7a a los 4-5 años,
// 7b a los 6, 8a a los 8-9) y crece con el grado, porque esas medias solo cuentan a quien lo logra.
const STEPS={'4a':4,'4b':4,'4c':5,'5a':5,'5b':6,'5c':8,'6a':10,'6a+':8,'6b':10,'6b+':12,'6c':14,'6c+':16,'7a':20,'7a+':24,'7b':28,'7b+':30,'7c':33,'7c+':37,'8a':42,'8a+':46,'8b':52,'8b+':58,'8c':66,'8c+':76,'9a':88,'9a+':104,'9b':124,'9b+':150,'9c':180};
const G=Object.keys(STEPS);
$('proy').innerHTML=$('obj').innerHTML='<option value="">Sin elegir</option>'+G.map(g=>`<option>${g}</option>`).join('');
// f: parte que falta del proyecto actual (la mitad si ya estaba en marcha, entera si se acaba de empezar)
const cost=(a,b,f=.5)=>G.slice(G.indexOf(a),G.indexOf(b)+1).reduce((t,g,i)=>t+STEPS[g]*(i?1:f),0);
const span=w=>{if(w<14)return`${Math.max(1,Math.round(w))} semanas`;const m=Math.round(w/4.35);if(m<22)return m+' meses';const y=Math.round(m/6)/2;return num(y)+' años'};
const month=t=>date(t).toLocaleDateString('es-ES',{month:'long',year:'numeric'});
const rebase=(d,f)=>({d,f,x:0});
if(S.proy&&S.obj&&!S.ini)S.ini=cur;
if(S.proy&&S.ini&&!S.base)S.base=rebase(sunday(S.ini),.5);
// Hitos desde el proyecto actual hasta el objetivo. Si el primero va con retraso, los demás se mueven.
const path=()=>{if(!S.proy||!S.obj||!S.base||S.done)return null;const a=G.indexOf(S.proy),b=G.indexOf(S.obj);if(a<0||b<a)return null;
  const B=S.base;let t=0;return G.slice(a,b+1).map((g,i)=>{t+=i?STEPS[g]:STEPS[g]*B.f+(B.x||0);const at=plus(B.d,(Math.max(1,Math.ceil(t))-1)*7);
    if(!i)t=Math.max(t,weeks(B.d,cur)+1);return{g,at}})};
const save=()=>set('datos',S);
const sent=()=>{const{proy,base}=S;S.log=[...(S.log||[]),{g:proy,d:today,base}];
  if(proy===S.obj)S.done=true;else{S.proy=G[G.indexOf(proy)+1];S.base=rebase(cur,1)}save();render()};
const unsent=()=>{const l=S.log?.at(-1);if(!l)return;S.log=S.log.slice(0,-1);S.proy=l.g;S.base=l.base;S.done=false;save();render()};
const later=()=>{S.base={...S.base,x:Math.ceil(weeks(S.base.d,cur)+1+4-STEPS[S.proy]*S.base.f)};save();render()};
addEventListener('click',e=>{const k=e.target.closest('[data-g]')?.dataset.g;if(k)({sent,unsent,later})[k]()});
const estimate=(p,o)=>{const a=G.indexOf(p),b=G.indexOf(o);if(a<0||b<0)return'';
  if(b<a)return`<strong>${o} está por debajo de tu proyecto actual.</strong> Elige un objetivo igual o más alto.`;
  const w=cost(p,o),n=Math.ceil(w/8);let h=`<strong>De ${p} a ${o}: unas ${n*8} semanas</strong>. Según la persona, entre ${span(w*.7)} y ${span(w*1.5)}.`;
  if(w>104){let k=a;while(k<b&&cost(p,G[k+1])<=52)k++;h+=` Es un objetivo a largo plazo: en un año, ${k>a?G[k]:'consolidar '+p} es más realista.`}
  if(b>=G.indexOf('7c'))h+=' A partir de 7c, tres días por semana suelen quedarse cortos.';
  if(a<G.indexOf('6a'))h+=' En tu grado actual, escalar más te dará más que los hangs: hazlos muy suaves o cámbialos por bloque fácil.';
  return h};

// ---------- Días ----------
const D=[['domingo','Domingo','Dom','#b9cbce'],['lunes','Lunes','Lun','#2fb457'],['martes','Martes','Mar','#b9cbce'],['miercoles','Miércoles','Mié','#ffd000'],['jueves','Jueves','Jue','#e07bea'],['viernes','Viernes','Vie','#b9cbce'],['sabado','Sábado','Sáb','#ff7a3d']];
const hold='M-19 2C-20-12-6-17 6-14S21-4 18 6 4 16-6 14-18 12-19 2Z';
$('tabs').innerHTML='<svg class="rope" viewBox="0 0 700 56" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40Q50 12 100 30T200 30 300 30 400 30 500 30 600 30 700 20" fill="none" stroke="#fff" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>'+D.map(([id,l,c,k],i)=>`<button role="tab" id="t-${id}" aria-controls="${id}"><svg viewBox="-24 -24 48 48" aria-hidden="true"><g transform="rotate(${i*47})"><path d="${hold}" fill="#064a57" transform="translate(2 3)"/><path class="k" d="${hold}" fill="${k}"/><circle r="3.4" fill="#064a57"/></g></svg><span><b class="long">${l}</b><b class="short">${c}</b></span></button>`).join('');
let sel;
const pick=i=>{sel=i;D.forEach(([id],j)=>{const b=$('t-'+id);b.setAttribute('aria-selected',j===i);b.tabIndex=j===i?0:-1;$(id).hidden=j!==i})};
const daysY=()=>document.querySelector('header').offsetHeight-(parseFloat(getComputedStyle(document.querySelector('nav')).top)||0);
const toTop=()=>{const y=daysY();if(scrollY>y)scrollTo(0,y)};
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){pick(D.findIndex(d=>'t-'+d[0]===b.id));toTop()}};
$('tabs').onkeydown=e=>{const m={ArrowRight:(sel+1)%7,ArrowLeft:(sel+6)%7,Home:0,End:6}[e.key];if(m!=null){e.preventDefault();pick(m);$('t-'+D[m][0]).focus()}};
const go=id=>{const i=D.findIndex(d=>d[0]===id),d=$(id);if(i>=0){pick(i);toTop()}else if(d?.tagName==='DETAILS'){d.open=true;document.body.classList.add('up');d.scrollIntoView()}};
addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();go(a.getAttribute('href').slice(1))}});
addEventListener('hashchange',()=>go(location.hash.slice(1)));

// Cada día: contenido intercambiable (slot) y botón de guardar
const slot={};
const ICONS='<svg viewBox="0 0 24 24" aria-hidden="true"><g class="disk"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H16l4 4v10.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M8 4v5h7V4M7.5 20v-6.5h9V20"/></g><path class="pen" d="M4 20l1-4.5L16.5 4a1.8 1.8 0 0 1 2.6 0l.9.9a1.8 1.8 0 0 1 0 2.6L8.5 19zM14.5 6l3.5 3.5"/></svg>';
D.forEach(([id])=>{const s=$(id),v=slot[id]=document.createElement('div'),b=document.createElement('button');
  v.append(...s.childNodes);b.className='save';b.type='button';b.innerHTML=ICONS;s.append(v,b);
  b.onclick=()=>{const l=!locked(id);edit(w=>w.lock[id]=l);render()}});
// Sin decisión previa, las semanas pasadas están protegidas
const locked=id=>future()||(wk().lock[id]??past());

// ---------- Casillas ----------
all('.ex').forEach(u=>{const day=u.closest('.day').id;[...u.children].forEach((li,i)=>{
  const l=document.createElement('label'),c=document.createElement('input'),t=document.createElement('span');
  c.type='checkbox';c.id=day+'-'+i;t.append(...li.childNodes);l.append(c,t);li.append(l);
  c.onchange=()=>{edit(w=>{
      if(u.matches('.one'))[...u.children].forEach((_,j)=>delete w.on[day+'-'+j]);
      if(c.checked)w.on[c.id]=true;else delete w.on[c.id];
      if(day==='domingo')w.hard=c.checked;
      const k=li.dataset.kg;if(k&&!c.checked&&!past())delete w.kg[k]});
    remember();render()}})});
all('.ex:not(.plain)').forEach(u=>{const sm=u.closest('.day').querySelector('small');sm.dataset.t=sm.textContent});

// ---------- Contadores de kg ----------
const STEP={lastre:1,dom:2.5,fon:2.5,face:2.5},row=Object.fromEntries(KG.map(k=>[k,document.querySelector(`[data-kg="${k}"]`)]));
const done=k=>row[k].querySelector('input').checked;
const dayOf=k=>row[k].closest('.day')?.id;
// Esta semana usa Mis datos; un día guardado y las semanas pasadas, lo que se apuntó
const kg=k=>{const a=value(wk().kg[k]),b=value(S[k]);return past()?a:future()?b:dayOf(k)&&locked(dayOf(k))?a??b:b};
const remember=()=>{if(view!==cur)return;edit(w=>KG.forEach(k=>{const d=dayOf(k);
  if(d&&!locked(d)&&w.on[row[k].querySelector('input').id]&&value(S[k])!==null){w.kg[k]=value(S[k]);if(k==='lastre'&&value(S.peso))w.kg.peso=value(S.peso)}}))};
KG.forEach(k=>{const e=document.createElement('div');e.className='step';
  e.innerHTML=`<button type="button" data-s="-1" aria-label="Quitar ${num(STEP[k])} kg">−</button><output aria-live="polite"></output><button type="button" data-s="1" aria-label="Añadir ${num(STEP[k])} kg">+</button><small></small>`;
  row[k].append(e);
  e.onclick=x=>{const d=+x.target.dataset?.s;if(!d||locked(dayOf(k)))return;
    const v=kg(k)??value(S[k]);let n=v===null?0:v+d*STEP[k];if(k==='face')n=Math.max(0,n);
    if(past())edit(w=>{w.kg[k]=n;if(k==='lastre')w.kg.peso??=value(S.peso)});
    else{S={...S,[k]:n};set('datos',S);remember()}
    render()}});
const extra=n=>n>0?num(n,1)+' kg de lastre':n<0?'quita '+num(-n)+' kg':'sin lastre';
const load=(k=view)=>{const w=wk(k).kg,l=value(w.lastre)??(k<cur?null:value(S.lastre)),p=value(w.peso)??value(S.peso);return p>0&&l!==null&&p+l>0?{p,l,t:p+l}:null};

// ---------- Semanas ----------
const TXT=['','apunta el peso de tus hangs','sube 1–2 kg si los 5 hangs salen limpios','sube 1–2 kg si los 5 hangs salen limpios','mitad de volumen, sin proyectos','sigue subiendo','sigue subiendo','sigue subiendo','descarga, y test el jueves'];
const first=()=>S.ini?sunday(S.ini):null;
// El plan dura los bloques de 8 semanas que hagan falta para el objetivo
const total=()=>{const f=first();if(!f)return 0;if(S.free)return Infinity;const p=path(),g=p?weeks(f,p.at(-1).at)+1:0;return Math.max(1,Math.ceil(Math.max(g,weeks(f,cur)+1)/8))*8};
const range=()=>{const f=first(),k=Object.keys(W).concat(cur,f||[]).sort();return[k[0],S.free?'9999':f?plus(f,(total()-1)*7):plus(cur,49)]};
const move=n=>{const[a,b]=range(),t=plus(view,n*7);if(t>=a&&t<=b){view=t;render()}};
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('today').onclick=()=>{view=cur;render()};

// ---------- Pintar ----------
const names=['lunes','martes','miercoles'],box=names.map(i=>[...slot[i].childNodes]),rest=[0,1].map(()=>box[1].map(n=>n.cloneNode(true)));
const put=(k,v)=>all(`[data-v="${k}"]`).forEach(e=>e.textContent=v);
const short=t=>date(t).toLocaleDateString('es-ES',{day:'numeric',month:'short'});
// Avisos de grado: qué tocaría encadenar en la semana que se está viendo, y el camino completo
const goals=(P,N,T,block,n)=>{
  const box=$('goal'),m=P?.[0],yes=m&&`<button type="button" class="go" data-g="sent">He encadenado ${m.g}</button>`;let h='';
  if(S.done)h=view===cur?`<p><strong>¡Objetivo conseguido: ${S.obj}!</strong> Elige el siguiente en Proyecto.</p>`:'';
  else if(P){const hit=P.filter(p=>p.at===view).at(-1),left=weeks(view,m.at),end=g=>g===S.obj?': es tu objetivo.':` para cumplir con tu objetivo de ${S.obj}.`;
    if(view===cur&&left<=0)h=`<p><strong>A estas alturas ya deberías poder encadenar un ${m.g}</strong>${end(m.g)} ¿Lo has conseguido?</p><div class="acts">${yes}<button type="button" data-g="later">Todavía no</button></div>`;
    else if(hit)h=`<p><strong>Esta semana ya deberías poder encadenar un ${hit.g}</strong>${end(hit.g)}</p>`;
    else if(view===cur&&left<=2)h=`<p><strong>En ${left} ${left>1?'semanas':'semana'} deberías poder encadenar un ${m.g}.</strong> Pruébalo en roca este sábado.</p>`}
  box.innerHTML=h;box.hidden=!h;
  $('camino').hidden=!!S.free;$('camino-t').textContent=S.obj?'Mi camino al '+S.obj:'Mi camino';$('camino-s').textContent=N>=1&&!S.free?`bloque ${block} de ${T/8}`:'';
  const log=(S.log||[]).map(l=>`<li class="got"><strong>${l.g}</strong> encadenado · ${short(l.d)}</li>`).join(''),undo=S.log?.length?'<button type="button" data-g="unsent">Deshacer el último</button>':'';
  $('camino-b').innerHTML=P||S.done?`<p>${S.done?'Objetivo conseguido.':estimate2(P)}</p><ol class="way">${log}${(P||[]).map((p,i)=>`<li><strong>${p.g}</strong> hacia ${month(p.at<cur?cur:p.at)}${i?'':' · proyecto actual'}</li>`).join('')}</ol><div class="acts">${P?yes:''}${undo}</div><p class="note">Fechas orientativas para quien entrena con constancia y sale a roca. Es una estimación propia a partir de <a href="https://www.alessandromasullo.com/blog/analysis-of-4-million-climbing-ascents/" target="_blank" rel="noopener">registros de 8a.nu</a>. Se recalculan cada vez que marcas un grado.</p>`:`<p>${S.proy&&S.obj&&!S.done?estimate(S.proy,S.obj):'Elige tu proyecto actual y tu objetivo en Proyecto para ver las semanas estimadas y los grados intermedios.'}</p>`};
const estimate2=P=>{const w=Math.max(1,weeks(cur,P.at(-1).at)+1);return`Te ${w>1?'quedan unas':'queda'} <strong>${w} ${w>1?'semanas':'semana'}</strong> para el ${S.obj}, hacia ${month(P.at(-1).at<cur?cur:P.at(-1).at)}.`};
const render=()=>{
  const w=wk(),hard=!!w.hard,f=first(),N=f?weeks(f,view)+1:0,inBlock=N>=1,n=inBlock?(N-1)%8+1:0,T=total(),block=Math.ceil(N/8),P=path(),x=load();
  // cabecera
  $('wname').textContent=inBlock?`Semana ${N}${S.free?'':' de '+T}`:view===cur?'Esta semana':f?'Antes del plan':'Semana';
  $('wdates').textContent=short(view)+' – '+short(plus(view,6));
  const[a,b]=range();$('prev').disabled=view<=a;$('next').disabled=view>=b;$('today').hidden=view===cur;
  $('now').textContent=[S.free?'Sin plan':S.proy&&S.obj?`De ${S.proy} a ${S.obj}`:S.obj&&'Objetivo: '+S.obj,inBlock&&`Bloque ${block}${S.free?'':' de '+T/8}, semana ${n}: ${TXT[n]}`].filter(Boolean).join(' · ')||'Crea tu plan en Proyecto';
  // orden de la semana según el domingo
  (hard?[rest[0],box[0],rest[1]]:box).forEach((nodes,i)=>{slot[names[i]].replaceChildren(...nodes);slot[names[i]].querySelector('.d').textContent=D[i+1][1];
    $('t-'+names[i]).querySelector('.k').setAttribute('fill',D[hard?[2,1,2][i]:i+1][3])});
  $('swap').hidden=!hard;$('tip').hidden=n!==4&&n!==8;$('tip').textContent=inBlock?`Semana ${n} del bloque: ${TXT[n]}.`:'';goals(P,N,T,block,n);$('future').hidden=!future();
  $('fuerte-txt').innerHTML=hard?'<strong>Esta semana queda así:</strong> lunes, descanso. Martes, la sesión del lunes. Miércoles, descanso. Jueves, técnica.':'Si la marcas, esta semana se adapta sola para que tus dedos descansen.';
  // textos
  put('proy',S.proy?' de '+S.proy:' a tu límite');
  const m=x&&Math.round((x.t*.9-x.p)*2)/2;put('mie',x?': '+extra(m)+(m<0?' con polea, o sin lastre 6–7 s':''):'');
  // casillas, contadores y bloqueo
  let ok=0,tot=0;
  D.forEach(([id,l],i)=>{const s=$(id),c=all('input',slot[id]),lk=locked(id),t=$('t-'+id),isNow=plus(view,i)===today;
    c.forEach(e=>{e.checked=id==='domingo'?hard:!!w.on[e.id];e.disabled=lk});
    const u=slot[id].querySelector('.ex:not(.plain)');
    if(u){const q=c.filter(e=>e.checked).length,sm=slot[id].querySelector('small');ok+=q;tot+=c.length;sm.textContent=`${sm.dataset.t} · ${q} de ${c.length} completados`}
    s.classList.toggle('locked',lk);
    const bt=s.lastElementChild;bt.hidden=!c.length||future();bt.title=lk?'Modificar':'Guardar día';bt.setAttribute('aria-label',bt.title);
    const saved=w.lock[id]===true&&c.length>0;t.classList.toggle('ok',saved);t.classList.toggle('now',isNow);
    t.setAttribute('aria-label',l+(isNow?', hoy':'')+(saved?', guardado':''))});
  $('bar').style.width=tot?ok/tot*100+'%':0;$('prog').textContent=`${ok} de ${tot}`;$('prog').setAttribute('aria-label',`${ok} de ${tot} completados esta semana`);
  const b0=f&&n>1?plus(view,(1-n)*7):null,one=b0&&wk(b0).kg.lastre!=null?load(b0):null;
  KG.forEach(k=>{const v=kg(k),e=row[k].querySelector('.step');
    e.querySelector('output').textContent=v===null?(past()?'Sin apuntar':'Elige kg'):k==='face'?num(v)+' kg':v===0?'Sin lastre':num(v,1)+' kg';
    e.querySelector('small').textContent=past()&&v===null?'':k==='lastre'?(one&&x?`Inicio del bloque: ${num(one.t)} kg en total. ${past()?'Esta':'Ahora'}: ${num(x.t)} kg (${x.t===one.t?'igual':num((x.t/one.t-1)*100,1)+' %'}).`:v<0?'En negativo: kg que quitas con polea.':'Sube 1–2 kg si la última vez salieron limpios los 5.'):past()?'':'Sube 2,5 kg si en la última serie te quedaban 2–3 repeticiones.'})};

// ---------- Guías ----------
const ds=all('#plan details'),sync=()=>{const o=ds.every(d=>d.open),t=o?'Cerrar todo':'Abrir todo',b=$('all');b.classList.toggle('on',o);b.setAttribute('aria-label',t);b.title=t};
ds.forEach(d=>d.addEventListener('toggle',sync));
$('all').onclick=()=>{const o=!ds.every(d=>d.open);ds.forEach(d=>d.open=o);sync()};

// ---------- Proyecto: Plan y Mis datos ----------
const DATA=['peso','lastre','dom','fon','face'],dlg=$('datos');
const planned=()=>!!(S.free||S.proy&&S.obj&&S.ini);
const tab=t=>['plan','mis'].forEach(k=>{$('p-'+k).hidden=k!==t;$('s-'+k).setAttribute('aria-selected',k===t)});
$('s-plan').onclick=()=>tab('plan');$('s-mis').onclick=()=>tab('mis');
const fill=()=>{F.forEach(i=>{$(i).value=i==='ini'&&S.free?'':S[i]??'';if($(i).selectedIndex<0)$(i).value=''});guess()};
const guess=()=>{const h=estimate($('proy').value,$('obj').value);$('est').innerHTML=h;$('est').hidden=!h};
$('proy').onchange=$('obj').onchange=guess;
const valid=()=>{const a=G.indexOf($('proy').value),b=G.indexOf($('obj').value);return a>=0&&b>=a};
const open=t=>{fill();warn('');tab(t||'plan');if(!dlg.open){$('help').open=false;dlg.showModal()}dlg.scrollTop=0};
// Guarda siempre los datos; mode: 'plan' = con objetivo, 'free' = sin límite ni objetivo, '' = sin tocar el plan
const commit=mode=>{const v=k=>$(k).value;S={...S,...Object.fromEntries(DATA.map(k=>[k,v(k)]))};
  if(mode==='free')S={...S,free:true,proy:'',obj:'',base:null,log:[],done:false,ini:S.ini||cur};
  if(mode==='plan'){S={...S,free:false,proy:v('proy'),obj:v('obj'),ini:v('ini')||cur};
    S.base=rebase(sunday(S.ini),.5);S.log=[];S.done=false}
  save();view=cur;remember();render()};
// Tras crear el plan por primera vez se pasa a Mis datos, si aún están vacíos
const after=()=>{if(DATA.some(k=>S[k]!=null&&S[k]!==''))dlg.close();else{open('mis')}};
const changed=()=>['proy','obj','ini'].some(k=>$(k).value!==(k==='ini'&&S.free?'':S[k]??''));
const exists=()=>!!(S.proy&&S.obj&&!S.free);
// Si ya hay un plan, crear otro o quitarlo pide confirmación antes de borrarlo
let want='';
const warn=mode=>{want=mode;$('warn').hidden=!mode;$('plan-btns').hidden=!!mode;if(!mode)return;
  const ini=$('ini').value||cur;
  $('warn-t').innerHTML=`<strong>Se reseteará tu plan actual de ${S.proy} a ${S.obj}.</strong> Perderás sus fechas y los grados que hayas marcado. `+(mode==='plan'?`El nuevo, de ${$('proy').value} a ${$('obj').value}, empieza el ${short(ini)}.`:'Seguirás entrenando sin límite de semanas ni objetivo.')+' Tus kg y los días entrenados se conservan.';
  $('warn').scrollIntoView({block:'end'})};
$('warn-no').onclick=()=>warn('');$('warn-yes').onclick=()=>{commit(want);dlg.close()};
['proy','obj','ini'].forEach(k=>$(k).addEventListener('change',()=>warn('')));
$('form').onsubmit=e=>{e.preventDefault();const edited=changed()&&valid();
  if(!$('p-mis').hidden){if(exists()&&edited){commit('');tab('plan');warn('plan');return}commit(edited?'plan':'');dlg.close();return}
  if(!valid()){if(!$('proy').value||!$('obj').value)$('est').innerHTML='Elige tu proyecto actual y tu objetivo, o continúa sin plan.';$('est').hidden=false;return}
  if(!exists()){commit('plan');after()}else if(edited)warn('plan');else dlg.close()};
$('free').onclick=()=>{if(exists())warn('free');else{commit('free');after()}};
$('edit').onclick=()=>open();
$('x').onclick=()=>dlg.close();
dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
const ask=on=>{$('sure').hidden=!on;$('reset').hidden=on;if(on)$('sure').scrollIntoView({block:'end'})};
$('reset').onclick=()=>ask(true);$('no').onclick=()=>ask(false);
// Cerrar sin haber elegido equivale a continuar sin plan (lo escrito sin guardar se descarta)
dlg.addEventListener('close',()=>{ask(false);warn('');if(!planned()){fill();commit('free')}});
$('yes').onclick=()=>{try{Object.keys(localStorage).filter(k=>k.startsWith('escalada-')).forEach(k=>localStorage.removeItem(k))}catch{}
  S={};W={};view=cur;pick(new Date().getDay());render();ask(false);scrollTo(0,0);open()};

pick(new Date().getDay());render();
// ---------- Cabecera plegable (móvil) ----------
// Plegada, la página empieza en la barra de días. Un gesto la abre o la cierra y se
// gasta en eso; para seguir desplazándose hace falta otro.
const phone=matchMedia('(max-width:600px)'),body=document.body;
const fold=on=>body.classList.toggle('up',on),folded=()=>body.classList.contains('up');
history.scrollRestoration='manual';
fold(true); // siempre se abre con los días arriba
// iPhone conserva la página al salir de la app: se pliega al irse, para encontrarla plegada al volver
const tuck=()=>{if(!$('datos').open)fold(true)};
document.addEventListener('visibilitychange',()=>{if(document.hidden)tuck()});
addEventListener('pagehide',tuck);addEventListener('pageshow',tuck);
body.offsetHeight;body.classList.add('ready'); // sin animación al abrir
let touch=null;
// dir: 1 = bajar por la página, -1 = subir
const takes=dir=>phone.matches&&scrollY<=2&&(folded()?dir<0:dir>0);
addEventListener('touchstart',e=>{const t=e.touches[0];touch=e.touches.length===1&&!e.target.closest('dialog')?{x:t.clientX,y:t.clientY,mode:''}:null},{passive:true});
addEventListener('touchmove',e=>{if(!touch)return;const t=e.touches[0],dx=t.clientX-touch.x,dy=touch.y-t.clientY;
  if(!touch.mode){if(!dx&&!dy)return;touch.mode=Math.abs(dy)>Math.abs(dx)&&takes(Math.sign(dy))?'fold':'scroll';touch.to=!folded()}
  if(touch.mode==='fold'){if(e.cancelable)e.preventDefault();if(Math.abs(dy)>12)fold(touch.to)}},{passive:false});
let quiet=0;
addEventListener('wheel',e=>{if(e.target.closest('dialog')||e.ctrlKey)return;const now=Date.now();
  if(now<quiet){e.preventDefault();quiet=Math.max(quiet,now+120)}
  else if(e.deltaY&&takes(Math.sign(e.deltaY))){e.preventDefault();fold(!folded());quiet=now+350}},{passive:false});
document.querySelector('header').addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))fold(false)});
if(location.hash)go(location.hash.slice(1));
if(!planned())open(); // sin plan elegido, se pide al abrir
// si la app se queda abierta y cambia el día, se recarga
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&iso(new Date())!==today)location.reload()});

// ---------- Cronómetro de descanso ----------
let end=0,iv,ac,wake;
const timer=c=>{$('timer').classList.remove('on','fin');if(c)$('timer').classList.add(c)};
// Pantalla encendida mientras cuenta: con el móvil bloqueado la web no puede avisar
const awake=async()=>{try{wake=await navigator.wakeLock?.request('screen');if(!end)sleep()}catch{}};
const sleep=()=>{wake?.release().catch(()=>{});wake=null};
// Vibra donde el navegador lo permite (en iPhone no existe esta función) y pita tres veces
const alarm=()=>{navigator.vibrate?.([300,150,300,150,500]);
  try{[0,.3,.6].forEach(d=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+d;g.gain.value=.3;o.frequency.value=880;o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.18)})}catch{}};
const tick=()=>{const r=Math.max(0,Math.ceil((end-Date.now())/1000));$('clock').textContent=Math.floor(r/60)+':'+pad(r%60);
  if(!r){clearInterval(iv);end=0;timer('fin');$('clock').textContent='¡Ya!';sleep();alarm()}};
const halt=()=>{clearInterval(iv);end=0;timer();sleep();navigator.vibrate?.(0);$('clock').textContent='0:00'};
all('[data-m]').forEach(b=>b.onclick=()=>{halt();try{ac??=new AudioContext();ac.resume()}catch{}
  end=Date.now()+b.dataset.m*6e4;timer('on');tick();iv=setInterval(tick,250);awake()});
$('stop').onclick=halt;
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&end){tick();if(end)awake()}});

// ---------- Sin zoom ----------
// iOS ignora user-scalable=no, así que los gestos se cancelan también aquí.
// Los controles se dejan aparte: touch-action ya evita su zoom y no deben perder toques.
let lastTouch=0;
document.addEventListener('touchend',e=>{const t=Date.now();if(t-lastTouch<350&&!e.target.closest('button,a,label,summary,input,select'))e.preventDefault();lastTouch=t},{passive:false});
['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
document.addEventListener('dblclick',e=>e.preventDefault());
})();
