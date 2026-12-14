const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const mobile=matchMedia('(max-width:899px)'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
const board=$('#board'),grid=$('#grid'),dialog=$('dialog'),live=$('#live')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const iso=d=>d.toISOString().slice(0,10),day=d=>new Date(d+'T00:00:00Z'),plus=(d,n)=>iso(new Date(+day(d)+n*86400000)),idx=d=>(day(d).getUTCDay()+6)%7,mon=d=>plus(d,-idx(d))
const fmt=(d,o)=>day(d).toLocaleDateString('ru-RU',{timeZone:'UTC',...o}),label=d=>fmt(d,{day:'numeric',month:'long'}),cap=s=>s[0].toUpperCase()+s.slice(1),title=d=>cap(fmt(d,{weekday:'long',day:'numeric',month:'long'}))
const pad=n=>String(n).padStart(2,'0'),tm=n=>pad(Math.floor(n/60))+':'+pad(n%60),duration=n=>(n>=60?Math.floor(n/60)+' ч ':'')+(n%60?n%60+' мин':'')
const week=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],colors=['#96c9b9','#b2bcec','#e2aaa2','#c6acd8','#d0bfa1','#8fb6ce','#bbce94','#d19db5','#99b1ee','#cbc6b4']
const names=['Компьютерные сети','Архитектура аппаратных средств','Информационные технологии','Основы алгоритмизации и программирования','История','Физическая культура','Элементы высшей математики','Иностранный язык в профессиональной деятельности','Дискретная математика с элементами математической логики','Операционные системы и среды']
const color=x=>colors[names.indexOf(x.name)]||'#aaa',range=x=>tm(x.start)+' – '+tm(x.end),short=s=>s.replace(/^(\S+) (\S)\S+ (\S)\S+$/,'$1 $2. $3.')
let data,today,now,date,month,mode=mobile.matches?'day':'week',offline=false,expanded=false,scale,origin,unit,period,anim,clickLock=0
function clock(){let d=new Date(Date.now()+10800000);today=iso(d);now=d.getUTCHours()*60+d.getUTCMinutes()}
clock();date=today;month=date.slice(0,7)
const rows=d=>data.rows.filter(x=>x.date===d),outside=d=>d<data.min||d>data.max,current=x=>valid(x)&&x.date===today&&x.start<=now&&now<x.end
const valid=x=>change(x)!=="Отменена"
const upcoming=()=>data.rows.filter(valid).find(x=>x.date>today||x.date===today&&x.start>now)
const updateText=()=>new Date(data.updated).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const source=()=>'<a target="_blank" rel="noopener" href="https://tulsu.ru/schedule/?search=2-090207">Расписание ТулГУ ↗</a><br>Обновлено '+updateText()+' МСК'
function change(x){return /cancel|отмен/i.test(x.flag)?'Отменена':/replace|замен/i.test(x.flag)?'Замена':x.changed?'Изменено':x.added?'Добавлено':x.flag!=='default'?'Уточните статус в ТулГУ':''}
function go(d,focus=true){date=d;month=d.slice(0,7);render(focus)}
function monthView(){
 const first=month+'-01',base=mon(first)
 $('#month').innerHTML='<div class="monthhead"><b>'+cap(fmt(first,{month:'long'}))+' '+month.slice(0,4)+'</b><button aria-label="Предыдущий месяц">‹</button><button aria-label="Следующий месяц">›</button></div><div class="days">'+week.map(s=>'<small>'+s+'</small>').join('')+Array.from({length:42},(_,i)=>{
 const d=plus(base,i)
 return '<button aria-label="'+label(d)+'" data-d="'+d+'" class="'+(d.startsWith(month)?'':'other ')+(mon(d)===mon(date)?'week ':'')+(d===date?'picked ':d===today?'real':'')+'">'+Number(d.slice(-2))+'</button>'}).join('')+'</div>'
 all('.monthhead button').forEach((el,i)=>el.onclick=()=>{month=plus(first,i?32:-1).slice(0,7);monthView()})
}
function liveView(){
 const x=data.rows.find(current),n=upcoming(),item=x||n
 let text=x?x.name:n?n.date===today?'Далее · '+n.name:rows(today).length?'Пары закончились':'Сегодня нет пар':outside(today)?'Нет данных на сегодня':'Больше пар нет'
 let tail=x?duration(x.end-now):n?n.date===today?tm(n.start):label(n.date):''
 live.innerHTML='<span>'+(item?'<i style="--c:'+color(item)+'"></i>':'')+'<em>'+esc(text)+'</em><b>'+tail+'</b><svg width="12" height="8" viewBox="0 0 12 8"><path d="M1 1l5 5 5-5" fill="none" stroke="#aaa" stroke-width="1.5"/></svg></span>'+(expanded?'<small>'+(x?esc(x.name)+' · '+esc(x.room)+'<br>':'')+(n?'Далее · '+label(n.date)+', '+range(n)+'<br>'+esc(n.name)+' · '+esc(n.room):'Следующая пара не опубликована')+'</small>':'')
 live.setAttribute('aria-expanded',expanded);live.setAttribute('aria-label',text+' '+tail+(expanded?' Свернуть':' Подробнее'))
 const list=rows(date).filter(valid),next=date===today?n:list[0],count=list.length
 const summary=outside(date)?'Нет данных':count?count+(count===1?' пара':count<5?' пары':' пар')+' · до '+tm(list.at(-1).end):'Нет пар'
 $('#mobile h2').textContent=title(date);$('#mobile h2').classList.toggle('long',title(date).length>20);$('#mobile p').textContent='ТулГУ  ·  2-090207  ·  '+summary
 $('#summary').innerHTML='<h3>'+title(date)+'</h3><p>'+summary+'</p>'+(next?'<small>'+(date===today?'Следующая пара':'Первая пара')+(next.date!==date?' · '+label(next.date):'')+'</small><h3>'+esc(next.name)+'</h3><p>'+range(next)+'<br>'+esc(next.room)+'<br>'+esc(short(next.teacher))+'</p>':'')
}
function caption(x,wide){
 if(wide)return x.name
 const k=names.indexOf(x.name)
 return (unit<130?['Комп. сети','Архитектура АС','Информ. технологии','Основы алгоритм.','История','Физкультура','Высшая математика','Ин. язык','Дискретная математика','ОС и среды']:['Компьютерные сети','Архитектура аппаратных средств','Информа­ционные технологии','Основы алгоритм. и програм.','','','Элементы высшей математики','Иностранный язык','Дискретная математика','Операционные системы'])[k]||x.name
}
let colKey=''
function syncColumns(){
 const i=Math.max(0,Math.min(5,Math.round(board.scrollLeft/unit)))
 if(mobile.matches&&mode==='week'&&data&&colKey!==mon(date)+i){
 colKey=mon(date)+i;tick()
 $('#columns').innerHTML=[i,i+1].map(n=>'<b>'+week[n]+', '+label(plus(mon(date),n))+'</b>').join('')
 }
}
function render(focus=true){
 if(!data)return
 cancelAnimationFrame(anim)
 const old=board.scrollTop,first=mon(date),last=plus(first,6),single=mode==='day',phone=mobile.matches
 const start=mon(data.min),num=1+(day(first)-day(start))/604800000
 $('nav strong').textContent=(first.slice(0,7)===last.slice(0,7)?Number(first.slice(-2)):label(first))+' – '+label(last)
 $('#parity').textContent=last<data.min||first>data.max?'Нет данных':(phone?'· ':num+'-я неделя  ·  ')+(num%2?'нечётная':'чётная')+'*'
 $('#notice').innerHTML=(offline||data.failed?'Сохранённая копия · '+updateText()+' <button id="retry">Обновить</button>':'')+(data.rows.some(x=>change(x).startsWith('Уточните'))?' Неизвестный статус в источнике.':'')
 $('#source').innerHTML=source()
 all('.switch').forEach(n=>n.innerHTML=['День','Неделя'].map((s,i)=>'<button data-mode="'+(i?'week':'day')+'" aria-pressed="'+(i===+!single)+'">'+s+'</button>').join(''))
 $('#strip').innerHTML='<small>МСК</small>'+week.map((s,i)=>{const d=plus(first,i);return '<button data-d="'+d+'" aria-label="'+title(d)+'" aria-pressed="'+(date===d)+'">'+s+'<b>'+Number(d.slice(-2))+'</b></button>'}).join('')
 monthView();liveView()
 const days=Array.from({length:single?1:7},(_,i)=>single?date:plus(first,i)),items=days.flatMap(rows)
 origin=Math.min(480,...items.map(x=>Math.floor(x.start/60)*60))
 $('#columns').hidden=!phone||single
 const finish=Math.max(1080,...items.map(x=>Math.ceil(x.end/60)*60))
 scale=single?1.82:phone?1.55:Math.max(1.26,(board.clientHeight-32)/(finish-origin))
 unit=(board.clientWidth-(phone?59:68))/(single?1:phone?2:7)
 grid.className=single?'single':'';grid.style.setProperty('--cw',unit+'px');grid.style.setProperty('--scale',scale+'px')
 const y=n=>(n-origin)*scale+14
 let html='<div class="axis" style="height:'+(y(finish)+12)+'px">'
 for(let n=origin;n<=finish;n+=60)html+='<span data-hour="'+n+'" style="top:'+y(n)+'px">'+tm(n)+'</span>'
 html+='</div>'
 for(const d of days){
 let a=rows(d)
 html+='<div class="col '+(date===d?'focus':'')+'" data-day="'+d+'" style="margin-top:14px">'+(!a.length?'<div class="empty">'+(outside(d)?'Нет данных':'Нет пар')+'</div>':'')
 a.forEach((x,i)=>{
 const gap=i?x.start-a[i-1].end:0
 if(gap>=40)html+='<span class="gap" style="top:'+((x.start-gap/2-origin)*scale)+'px">Окно '+duration(gap)+'</span>'
 const flag=change(x),note=x.sub?' · '+x.sub:''
 html+='<button class="event '+(flag?'changed':'')+'" data-id="'+data.rows.indexOf(x)+'" style="--c:'+color(x)+';top:'+((x.start-origin)*scale)+'px;height:'+((x.end-x.start)*scale)+'px">'+(flag?'<mark>'+flag+'</mark>':'')+'<strong>'+esc(caption(x,single)+note)+'</strong><small>'+range(x)+'</small>'+(single?'<small>'+esc(short(x.teacher))+'</small>':'')+'<small>'+esc(single?x.room:x.room.replace(/УПК 19 лит.А1-2-/,'УПК 19 · '))+'</small></button>'
 })
 html+='</div>'
 }
 grid.innerHTML=html;period=[origin,finish];tick()
 board.scrollLeft=phone&&!single?idx(date)*unit:0
 syncColumns()
 const listed=rows(date),target=date===today&&listed.some(current)?now:listed.find(x=>date!==today||x.start>=now)?.start??listed.at(-1)?.start??origin
 board.scrollTop=focus?(!phone&&!single&&items.length&&y(items.at(0).start)<board.clientHeight&&Math.max(...items.map(x=>y(x.end)))-Math.min(...items.map(x=>y(x.start)))<board.clientHeight-15)?Math.max(0,Math.min(...items.map(x=>y(x.start)))-12):Math.max(0,y(target)-(phone?Math.min(155,board.clientHeight*.31):board.clientHeight*.45)):old
}
function tick(){
 all('.now,.axis b').forEach(n=>n.remove())
 all('.event').forEach(n=>n.classList.toggle('active',current(data.rows[n.dataset.id])))
 const col=$('[data-day="'+today+'"]'),visible=col&&(!mobile.matches||mode==="day"||Math.abs(col.offsetLeft-board.scrollLeft-59)<unit*1.1)&&col.offsetLeft-board.scrollLeft>=0&&now>=origin&&now<=period[1]
 all('[data-hour]').forEach(n=>n.hidden=visible&&Math.abs(n.dataset.hour-now)*scale<21)
 if(visible){let top=(now-origin)*scale;col.insertAdjacentHTML('beforeend','<div class="now" style="top:'+top+'px"></div>');$('.axis').insertAdjacentHTML('beforeend','<b style="top:'+(top+14)+'px">'+tm(now)+'</b>')}
}

function show(content,from){
 $('#info').innerHTML=content;dialog.showModal()
 if(!reduce.matches&&from){const r=from.getBoundingClientRect(),to=dialog.getBoundingClientRect();dialog.animate([{transform:'translate('+(r.left-to.left)+'px,'+(r.top-to.top)+'px) scale('+r.width/to.width+','+r.height/to.height+')',transformOrigin:'0 0',opacity:.25},{transform:'none',transformOrigin:'0 0',opacity:1}],{duration:330,easing:'cubic-bezier(.2,.8,.2,1.04)'})}
}
function selectMode(m){mode=m;render()}
function shift(n){go(plus(date,n))}
all('.calendar').forEach(n=>{n.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="4"/><path d="M7 3v4m10-4v4M3 10h18"/></svg>';n.onclick=()=>{if(!data)return;show('<h2>Выбрать дату</h2><input aria-label="Дата" type="date" value="'+date+'"><button class="today" id="choose">Перейти</button><p>'+source()+'</p>');$('#choose').onclick=()=>{if($('input').value){go($('input').value);dialog.close()}}}})
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog&&e.clientY<dialog.getBoundingClientRect().top)dialog.close()}
let swipeY
dialog.addEventListener('touchstart',e=>swipeY=e.touches[0].clientY,{passive:true})
dialog.addEventListener('touchmove',e=>{let dy=e.touches[0].clientY-swipeY;if(!dialog.scrollTop&&dy>0&&!reduce.matches)dialog.style.translate='0 '+dy+'px'},{passive:true})
dialog.addEventListener('touchend',e=>{dialog.style.translate='';if(!dialog.scrollTop&&e.changedTouches[0].clientY-swipeY>75)dialog.close()})
document.addEventListener('click',e=>{
 let n=e.target.closest('button')
 if(n!==live&&expanded){expanded=false;liveView()}
 if(!n)return
 if(n.closest('#strip')&&performance.now()<clickLock)return
 if(n.id==='retry'){load();return}
 if(!data)return
 if(n===live){expanded=!expanded;liveView()}
 if(n.dataset.d)go(n.dataset.d)
 if(n.dataset.mode)selectMode(n.dataset.mode)
 if(n.classList.contains('today')&&n.id!=='choose'){clock();go(today)}
 if(n.classList.contains('prev'))shift(-7)
 if(n.classList.contains('next'))shift(7)
 if(n.id==='parity')show('<h2>Учебная неделя</h2><p>Чётность рассчитана с понедельника '+label(mon(data.min))+'. ТулГУ публикует пары по датам и отдельно чётность не указывает.</p><p>'+source()+'</p>')
 if(n.dataset.id&&performance.now()>clickLock){
 let x=data.rows[n.dataset.id]
 show('<small>'+title(x.date)+' · '+range(x)+' МСК</small><h2>'+esc(x.name)+'</h2><mark>'+change(x)+'</mark><p>'+esc(x.kind)+' '+esc(x.sub)+'</p><small>Аудитория</small><h3>'+esc(x.room)+'</h3><br><small>Преподаватель</small><h3>'+esc(x.teacher)+'</h3><br><p>'+source()+'</p>',n)
 }
})
const points=new Map()
let drag,pinch,blocked=false
const distance=()=>{let [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)}
board.onpointerdown=e=>{
 if(!data||e.button!==0)return
 cancelAnimationFrame(anim);points.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(points.size===2){pinch=distance();blocked=true;drag=null;return}
 drag={x:e.clientX,y:e.clientY,left:board.scrollLeft,top:board.scrollTop,last:e.timeStamp,v:0,pos:0}
}
window.addEventListener('pointermove',e=>{
 if(!points.has(e.pointerId))return
 points.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(points.size===2&&pinch){let r=distance()/pinch;if(r>1.22||r<.81){pinch=0;selectMode(r>1?'day':'week')}return}
 if(!drag||blocked)return
 let dx=drag.x-e.clientX,dy=drag.y-e.clientY
 if(!drag.axis&&Math.hypot(dx,dy)>7){drag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';board.setPointerCapture(e.pointerId)}
 if(!drag.axis)return
 let v=drag.axis==='x'?dx:dy
 drag.v=.45*drag.v+.55*(v-drag.pos)/Math.max(8,e.timeStamp-drag.last);drag.pos=v;drag.last=e.timeStamp
 if(drag.axis==='x')board.scrollLeft=drag.left+dx
 else board.scrollTop=drag.top+dy
})
function glide(axis,end,done){
 let start=board[axis],t=performance.now()
 function frame(time){let k=reduce.matches?1:Math.min(1,(time-t)/330);board[axis]=start+(end-start)*(1-(1-k)**3);if(k<1)anim=requestAnimationFrame(frame);else done?.()}
 anim=requestAnimationFrame(frame)
}
function release(e){
 if(!points.delete(e.pointerId))return
 if(blocked){clickLock=performance.now()+300;if(!points.size)blocked=false;return}
 const a=drag;drag=null;if(!a?.axis)return
 clickLock=performance.now()+250
 const speed=e.timeStamp-a.last>85?0:Math.min(2,Math.max(-2,a.v))
 if(a.axis==='y'){glide('scrollTop',board.scrollTop+speed*140);return}
 const dir=Math.sign(a.pos)
 if(mode==='day'||!mobile.matches){if(Math.abs(a.pos)>55)shift(dir*(mode==='day'?1:7));return}
 const max=board.scrollWidth-board.clientWidth
 if(Math.abs(a.pos)>65&&(dir<0&&a.left<2||dir>0&&a.left>=max-2)){shift(dir>0?7-idx(date):-1-idx(date));return}
 const i=Math.max(0,Math.min(5,Math.round((board.scrollLeft+speed*65)/unit)))
 glide('scrollLeft',i*unit,()=>{date=plus(mon(date),i);month=date.slice(0,7);liveView();all('#strip button').forEach(n=>n.setAttribute('aria-pressed',n.dataset.d===date));all('.col').forEach(n=>n.classList.toggle('focus',n.dataset.day===date))})
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
let stripX
$('#strip').onpointerdown=e=>stripX=e.clientX
$('#strip').onpointerup=e=>{if(stripX!=null&&Math.abs(stripX-e.clientX)>45){clickLock=performance.now()+300;shift(Math.sign(stripX-e.clientX)*7);stripX=null}}
let resize
window.onresize=()=>{clearTimeout(resize);resize=setTimeout(()=>render(false),120)}
mobile.onchange=()=>selectMode(mobile.matches?'day':'week')
let pending=false
async function load(){
 if(pending)return
 pending=true
 try{
 const r=await fetch('/api/schedule',{signal:AbortSignal.timeout(9000)})
 if(!r.ok)throw Error()
 const a=await r.json();if(!a.rows?.length)throw Error()
 offline=false
 const same=data&&JSON.stringify(data.rows)===JSON.stringify(a.rows)&&a.failed===data.failed&&a.min===data.min&&a.max===data.max
 data=a;try{localStorage.setItem('tulsu-2',JSON.stringify(data))}catch{}
 if(same&&!$('#notice').textContent)$('#source').innerHTML=source()
 else render(!grid.children.length)
 }catch(err){
 offline=true
 if(!data)try{data=JSON.parse(localStorage.getItem('tulsu-2'))}catch{}
 if(data)render(!grid.children.length)
 else{live.textContent='Нет связи';$('#notice').innerHTML='Не удалось загрузить расписание. <button id="retry">Повторить</button>'}
 }finally{pending=false}
}
function update(){const old=today;clock();if(!data)return;if(old!==today){if(date===old)go(today);else render(false)}else{tick();liveView()}}
setInterval(update,10000);setInterval(load,300000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){update();load()}})
load()
const canvas=$('canvas'),ctx=canvas.getContext('2d'),dust=Array.from({length:95},()=>[Math.random(),Math.random(),Math.random()])
let raf,offset=0
function draw(){
 if(reduce.matches||document.hidden)return
 if(canvas.width!==innerWidth||canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight}
 ctx.clearRect(0,0,innerWidth,innerHeight);offset+=(board.scrollTop-offset)*.15
 for(let [x,y,z] of dust){ctx.fillStyle='rgba(230,232,238,'+(.07+z*.15)+')';ctx.beginPath();ctx.arc(x*innerWidth,(y*innerHeight-offset*.035*(1+z)+innerHeight)%innerHeight,.4+z*.65,0,7);ctx.fill()}
 if(Math.abs(board.scrollTop-offset)>.5)raf=requestAnimationFrame(draw)
}
board.addEventListener("scroll",syncColumns)
function request(){cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)}
board.addEventListener('scroll',request);window.addEventListener('resize',request);reduce.onchange=request;document.addEventListener('visibilitychange',request);request()

