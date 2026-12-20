(()=>{
'use strict';
const $=i=>document.getElementById(i),all=q=>[...document.querySelectorAll(q)];
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('escalada-'+k))??d}catch{return d}};
const set=(k,v)=>{try{localStorage.setItem('escalada-'+k,JSON.stringify(v))}catch{}};
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const num=(n,s)=>(s&&n>0?'+':n<0?'−':'')+Math.abs(n).toLocaleString('es-ES',{maximumFractionDigits:1});
const monday=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+6)%7);
const now=new Date(),today=(now.getDay()+6)%7;

// Navegación por días: cada pestaña es una presa
const D=[['lunes','Lunes','Lun','#2fb457'],['martes','Martes','Mar','#b9cbce'],['miercoles','Miércoles','Mié','#ffd000'],['jueves','Jueves','Jue','#e07bea'],['viernes','Viernes','Vie','#b9cbce'],['sabado','Sábado','Sáb','#ff7a3d'],['domingo','Domingo','Dom','#b9cbce']];
const hold='M-19 2C-20-12-6-17 6-14S21-4 18 6 4 16-6 14-18 12-19 2Z';
$('tabs').innerHTML='<svg class="rope" viewBox="0 0 700 56" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40Q50 12 100 30T200 30 300 30 400 30 500 30 600 30 700 20" fill="none" stroke="#fff" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>'+D.map(([id,l,c,k],i)=>`<button role="tab" id="t-${id}" aria-controls="${id}" aria-label="${l}${i===today?', hoy':''}"${i===today?' class="now"':''}><svg viewBox="-24 -24 48 48" aria-hidden="true"><g transform="rotate(${i*47})"><path d="${hold}" fill="#064a57" transform="translate(2 3)"/><path class="k" d="${hold}" fill="${k}"/><circle r="3.4" fill="#064a57"/></g></svg><span><b class="long">${l}</b><b class="short">${c}</b></span></button>`).join('');
let cur;
const pick=i=>{cur=i;D.forEach(([id],j)=>{const b=$('t-'+id);b.setAttribute('aria-selected',j===i);b.tabIndex=j===i?0:-1;$(id).hidden=j!==i})};
const top=()=>{const y=document.querySelector('header').offsetHeight;if(scrollY>y)scrollTo(0,y)};
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){pick(D.findIndex(d=>'t-'+d[0]===b.id));top()}};
$('tabs').onkeydown=e=>{const m={ArrowRight:(cur+1)%7,ArrowLeft:(cur+6)%7,Home:0,End:6}[e.key];if(m!=null){e.preventDefault();pick(m);$('t-'+D[m][0]).focus()}};
const go=id=>{const i=D.findIndex(d=>d[0]===id),d=$(id);if(i>=0){pick(i);top()}else if(d?.tagName==='DETAILS'){d.open=true;d.scrollIntoView()}else d?.scrollIntoView()};
pick(today);
addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();go(a.getAttribute('href').slice(1))}});
addEventListener('hashchange',()=>go(location.hash.slice(1)));if(location.hash)go(location.hash.slice(1));
const ds=all('details'),sync=()=>{const o=ds.every(d=>d.open),t=o?'Cerrar todo':'Abrir todo',b=$('all');b.classList.toggle('on',o);b.setAttribute('aria-label',t);b.title=t};
ds.forEach(d=>d.addEventListener('toggle',sync));
$('all').onclick=()=>{const o=!ds.every(d=>d.open);ds.forEach(d=>d.open=o);sync()};

// Ejercicios marcados, por semana natural
const wk=iso(monday(now));let T=get('marcas',{});if(T.wk!==wk)T={wk,on:{}};
all('.ex:not(.plain)').forEach(u=>{const d=u.closest('.day'),sm=d.querySelector('small'),base=sm.textContent;
const count=()=>{const n=u.querySelectorAll(':checked').length;sm.textContent=base+' · '+n+' de '+u.children.length+' completados'};
[...u.children].forEach((li,i)=>{const id=d.id+'-'+i,l=document.createElement('label'),c=document.createElement('input'),t=document.createElement('span');
c.type='checkbox';c.id=id;c.checked=!!T.on[id];t.append(...li.childNodes);l.append(c,t);li.append(l);
c.onchange=()=>{T.on[id]=c.checked;set('marcas',T);count();if(li.id==='hangs')record()}});count()});

// Datos de quien lo usa
const F=['obj','proy','peso','lastre','dom','fon','face','ini'],old=get('hangs',null);
const V=get('datos',{peso:old?.p,lastre:old?.l,ini:get('inicio','')});
let S=V;const fill=()=>F.forEach(i=>{$(i).value=S[i]??'';if($(i).selectedIndex<0)$(i).value=''});fill();
const val=i=>{const n=parseFloat($(i).value);return isFinite(n)?n:null};
const load=()=>{const p=val('peso'),l=val('lastre');return p>0&&l!==null&&p+l>0?{p,l,t:p+l}:null};
const extra=n=>n>0?num(n,1)+' kg de lastre':n<0?'quita '+num(-n)+' kg':'sin lastre';
const W=['','apunta el peso de tus hangs','sube 1–2 kg si los 5 hangs salen limpios','sube 1–2 kg si los 5 hangs salen limpios','mitad de volumen, sin proyectos','sigue subiendo','sigue subiendo','sigue subiendo','descarga, y test el jueves'];
let L=get('registro',{});
const put=(k,v)=>all(`[data-v="${k}"]`).forEach(e=>e.textContent=v);
const week=()=>{const v=$('ini').value;if(!v)return 0;const[a,m,d]=v.split('-').map(Number);return Math.round((monday(now)-monday(new Date(a,m-1,d)))/6048e5)+1};
const paint=()=>{const x=load(),o=$('obj').value.trim(),p=$('proy').value.trim(),n=week();
put('proy',p?' de '+p:' a tu límite');
const w=x&&Math.round((x.t*.9-x.p)*2)/2;
put('mie',x?': '+extra(w)+(w<0?' con polea, o sin lastre 6–7 s':''):'');
for(const k of['dom','fon']){const g=val(k);put(k,g===null?', con 2 repeticiones de margen':' ('+extra(g)+')')}
const fp=val('face');put('face',fp===null?', con 2 repeticiones de margen':' ('+num(fp)+' kg)');
const st=n<1&&$('ini').value?'El bloque aún no ha empezado':n>8?'Bloque de 8 semanas terminado':n?'Semana '+n+' de 8: '+W[n]:'';
$('now').textContent=[o&&'Objetivo: '+o,st].filter(Boolean).join(' · ')||'Añade tu objetivo, tu peso y la fecha de inicio para adaptar el plan.'};
const keep=()=>{S=Object.fromEntries(F.map(k=>[k,$(k).value]));set('datos',S);paint();step()};
$('edit').onclick=()=>{fill();$('datos').showModal()};
$('x').onclick=()=>$('datos').close();
$('datos').onclick=e=>{if(e.target===$('datos'))$('datos').close()};
$('datos').addEventListener('close',fill);
$('form').onsubmit=e=>{e.preventDefault();keep();$('datos').close()};
// Contador de lastre en los hangs del lunes: cambia el mismo valor que Mis datos
const st=document.createElement('div');st.className='step';
st.innerHTML='<button type="button" data-s="-1" aria-label="Quitar 1 kg">−</button><output aria-live="polite"></output><button type="button" data-s="1" aria-label="Añadir 1 kg">+</button><small></small>';
$('hangs').append(st);
const step=()=>{const x=load(),l=val('lastre'),n=week(),a=L[1];
st.querySelector('output').textContent=l===null?'Elige lastre':l===0?'Sin lastre':num(l,1)+' kg';
st.querySelector('small').textContent=x&&a&&n>1?`Semana 1: ${num(a.t)} kg en total. Ahora: ${num(x.t)} kg (${x.t===a.t?'igual':num((x.t/a.t-1)*100,1)+' %'}).`:l<0?'En negativo: kg que quitas con polea.':'Sube 1–2 kg si la última vez salieron limpios los 5.'};
// Al completar los hangs se recuerda la carga de esa semana, para comparar con la semana 1
const record=()=>{const x=load(),n=week();if(x&&n>=1&&n<=8&&$('lunes-1').checked){L[n]=x;set('registro',L)}step()};
st.onclick=e=>{const d=+e.target.dataset.s;if(!d)return;const l=val('lastre');$('lastre').value=l===null?0:l+d;keep();record()};

// Domingo fuerte: adapta la semana siguiente
const next=iso(new Date(monday(now).getFullYear(),monday(now).getMonth(),monday(now).getDate()+7));
let X=get('fuerte',[]).filter(d=>d>=wk);
const names=['lunes','martes','miercoles'],box=names.map(i=>[...$(i).childNodes]),rest=box[1].map(n=>n.cloneNode(true)),rest2=box[1].map(n=>n.cloneNode(true));
const arrange=()=>{const on=X.includes(wk);
(on?[rest,box[0],rest2]:box).forEach((nodes,i)=>{$(names[i]).replaceChildren(...nodes);$(names[i]).querySelector('.d').textContent=D[i][1];
$('t-'+names[i]).querySelector('.k').setAttribute('fill',D[on?[1,0,1][i]:i][3])});
paint();$('swap').hidden=!on;$('ayer').hidden=on||today!==0;
const f=$('fuerte').checked=X.includes(next);
$('fuerte-txt').innerHTML=f?'<strong>La semana que viene queda así:</strong> lunes, descanso. Martes, la sesión del lunes. Miércoles, descanso. Jueves, técnica.':'Si la marcas, la semana que viene se adapta sola para que tus dedos descansen.'};
const mark=(w,on)=>{X=X.filter(d=>d!==w);if(on)X.push(w);set('fuerte',X);arrange()};
$('fuerte').onchange=e=>mark(next,e.target.checked);
$('unswap').onclick=()=>mark(wk,false);$('ayer').onclick=()=>mark(wk,true);

let ask;$('reset').onclick=e=>{const b=e.currentTarget;clearTimeout(ask);
if(b.dataset.ok){delete b.dataset.ok;b.textContent='Empezar un bloque nuevo';L={};set('registro',L);$('ini').value=iso(monday(now));keep();$('datos').close()}
else{b.dataset.ok=1;b.textContent='Se borrará el progreso. Toca otra vez';ask=setTimeout(()=>{delete b.dataset.ok;b.textContent='Empezar un bloque nuevo'},4000)}};
paint();step();arrange();

// Descanso
let end=0,iv,ac;const tick=()=>{const r=Math.max(0,Math.ceil((end-Date.now())/1000));$('clock').textContent=Math.floor(r/60)+':'+pad(r%60);
if(!r){clearInterval(iv);$('timer').classList.add('fin');$('clock').textContent='¡Ya!';navigator.vibrate?.(400);try{const o=ac.createOscillator(),g=ac.createGain();g.gain.value=.2;o.frequency.value=880;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.5)}catch{}}};
const halt=()=>{clearInterval(iv);$('timer').classList.remove('fin');$('clock').textContent='0:00'};
all('[data-m]').forEach(b=>b.onclick=()=>{halt();try{ac??=new AudioContext();ac.resume()}catch{}end=Date.now()+b.dataset.m*6e4;tick();iv=setInterval(tick,250)});
$('stop').onclick=halt;
})();
