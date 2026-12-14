const { getStore } = require('@netlify/blobs')
const group = '2-090207'
const base = 'https://tulsu.ru/schedule/queries/'
let memory
const parseDate = s => s.split('.').reverse().join('-')
function normalize(items,min,max){
 if(!Array.isArray(items)||!items.length) throw Error('Empty schedule')
 return items.map(x=>{
  const date=parseDate(x.DATE_Z), m=x.TIME_Z?.match(/^(\d\d):(\d\d)\s*[-–]\s*(\d\d):(\d\d)$/)
  if(!m) throw Error('Unknown time format')
  const start=+m[1]*60 + +m[2], end=+m[3]*60 + +m[4]
  const sub=x.GROUPS?.find(g=>g.GROUP_P===group)
  if(!sub||!x.DISCIP||date<min||date>max||new Date(date).toISOString().slice(0,10)!==date||end<=start||end>1440||+m[2]>59||+m[4]>59) throw Error('Unknown schedule format')
  return {date,start,end,name:x.DISCIP,room:x.AUD||'Аудитория не указана',teacher:x.PREP||'Преподаватель не указан',kind:x.KOW,sub:sub.PRIM||'',flag:x.CLASS||'default'}
 }).sort((a,b)=>a.date.localeCompare(b.date)||a.start-b.start)
}
async function query(route,options={}){
 const r=await fetch(base+route,{...options,signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error('TulGU HTTP '+r.status)
 return r.json()
}
async function previous(){
 if(memory)return memory
 try{memory=await getStore('tulgu-schedule').get('last.json',{type:'json'})}catch{}
 if(memory)return memory
 try{memory=require('../../schedule.json')}catch{}
 return memory
}
async function handler(){
 let old=await previous(),failed=false,state=old
 try{
  const {MIN_DATE:min,MAX_DATE:max,SEARCH_FIELD:field}=await query('GetDates.php',{method:'POST',body:new URLSearchParams({search_value:group})})
  if(field!=='GROUP_P'||!min||!max||min>max)throw Error('Unknown schedule range')
  const rows=normalize(await query('GetSchedule.php?search_field=GROUP_P&search_value='+group),min,max)
  const key=x=>[x.date,x.start,x.sub].join('|'),updated=new Date().toISOString()
  for(const x of rows){const o=old?.rows?.find(y=>key(y)===key(x));if(o&&['name','teacher','room','end','kind'].some(k=>x[k]!==o[k]))x.changed=updated;else if(o?.changed)x.changed=o.changed;else if(!o&&x.date>=old.min&&x.date<=old.max)x.added=updated;else if(o?.added)x.added=o.added}
  state={rows,min,max,updated};memory=state
  try{await getStore('tulgu-schedule').setJSON('last.json',state)}catch(e){console.error('Cache write',e.message)}
 }catch(e){failed=true;console.error('TulGU refresh',e.message)}
 if(!state)return {statusCode:503,headers:{'content-type':'application/json','cache-control':'no-store'},body:JSON.stringify({failed:true,error:'Расписание ТулГУ недоступно, сохранённой копии пока нет'})}
 return {statusCode:200,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'},body:JSON.stringify({...state,failed})}
}
exports.handler=async()=>handler()


