
/* =====================================================================
   КСК по ТЗ v1.0, часть 1: обращения, инциденты, наряды, деньги дома,
   решения и платная работа после диагностики — сторона жителя
   ===================================================================== */
const KPLACES=[['apt','Квартира'],['entrance','Подъезд'],['lift','Лифт'],['yard','Двор'],['parking','Паркинг']];
const KPLACE=Object.fromEntries(KPLACES);
/* категория: [название, авария, часов на реакцию, часов на решение] */
const KCATS={leak:['Протечка, затопление',1,1,8],power:['Нет света',1,1,8],lift:['Лифт',1,1,24],heat:['Отопление',0,4,48],plumb:['Сантехника',0,4,48],
  door:['Двери, домофон',0,4,72],light:['Освещение',0,8,72],clean:['Уборка, мусор',0,8,48],other:['Другое',0,24,120]};
const kcat=k=>{const d=KCATS[k]||KCATS.other;const o=(zk()?.sla||{})[k]||{};return{name:d[0],emerg:!!d[1],react:Number(o.react??d[2]),resolve:Number(o.resolve??d[3])}};
const RQ={new:['Новое','new','Ждём реакции диспетчера'],accepted:['Принято','new','Диспетчер назначает исполнителя'],work:['В работе','new','Исполнитель занимается'],
  access:['Нужен доступ','wa','Выберите время, когда пустить мастера'],materials:['Ждём материалы','wa','Работа продолжится после поставки'],
  done:['Выполнено, проверьте','ok','Подтвердите результат или верните в работу'],reopened:['Открыто повторно','bad','Житель вернул в работу'],
  confirmed:['Закрыто','ok','Житель подтвердил'],autoclosed:['Закрыто без ответа','','Можно вернуть в течение 7 дней'],rejected:['Отклонено','bad',''],cancelled:['Отменено','','']};
const RQ_FINAL=['confirmed','autoclosed','rejected','cancelled'];
const AUTOCLOSE=3*86400000;
const rqStatus=r=>r.status==='done'&&r.doneAt&&now()-r.doneAt>AUTOCLOSE?'autoclosed':r.status;
const WO={assigned:['Назначен',''],work:['В работе','new'],access:['Нет доступа','wa'],materials:['Ждёт материалы','wa'],done:['Выполнен','ok'],cancelled:['Отменён','']};
const aptKey=(house,apt)=>slug(String(house||'0'))+'-'+slug(String(apt||''));
const myAptKey=()=>{const m=me();return m?aptKey(m.house,m.apt):''};
const kItems=k=>D[k]||[];
const reqsOf=uid=>kItems('reqs').filter(r=>r.by===uid);
const incOf=id=>kItems('incidents').find(i=>i.id===id);
const wosOf=(kind,id)=>kItems('wos').filter(w=>w.ref===id&&w.status!=='cancelled');
const nextNum=(k,base)=>String(Math.max(base,...kItems(k).map(x=>Number(x.num)||0))+1);
const hoursFrom=(t,h)=>t+h*3600000;
const dateIn=(t)=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const kev=(t,extra={})=>({t,at:now(),by:C.uid,...extra});
const dispPhone=()=>zk()?.dispPhone||'';
const fmtD=s=>{const m=String(s||'').match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);return m?(m[3]?m[3]+'.':'')+m[2]+'.'+m[1]:String(s||'')};
const addrLine=o=>[o.house?'Дом '+o.house:'',o.entrance?'подъезд '+o.entrance:'',o.apt?'кв. '+o.apt:''].filter(Boolean).join(', ');

/* ---------- новое обращение ---------- */
function openIncidentsFor(place,entrance){return kItems('incidents').filter(i=>i.status==='open'&&i.place===place&&(place==='yard'||place==='parking'||!i.entrance||String(i.entrance)===String(entrance)))}
S['req-new']=p=>{const m=me();if(!F.place)F.place=p.v||'entrance';if(!F.kc)F.kc=F.place==='lift'?'lift':'other';const c=kcat(F.kc);const incs=F.place==='apt'?[]:openIncidentsFor(F.place,m.entrance);
  const draft=kDraftGet();
  return SCRN({nav:NAVB('Сообщить о проблеме'),body:`
  ${draft?`<div class="card wa"><b class="s">Есть неотправленный черновик</b><p class="xs mut mt2">${esc(draft.text||'')}</p><div class="actions mt2">${BTN('Отправить сейчас','wm sm',ACT('kdraftsend'))}${BTN('Удалить','g sm',ACT('kdraftdel'))}</div></div>`:''}
  ${LB('Где проблема','first')}${PICK('place',KPLACES,{})}
  ${LB('Что случилось')}${PICK('kc',Object.entries(KCATS).map(([k,v])=>[k,v[0]]),{scroll:1})}
  ${c.emerg?`<div class="card" style="background:var(--danger-soft);margin-top:12px"><b class="s" style="color:var(--danger)">Авария? Звоните в диспетчерскую${dispPhone()?': '+esc(dispPhone()):''}</b><p class="xs mt2">Обращение тоже отправьте, чтобы видеть ход работ.</p>${dispPhone()?`<div class="mt2"><a class="btn d sm" href="tel:${esc(dispPhone().replace(/[^+\d]/g,''))}">${I('phone',16)}Позвонить</a></div>`:''}</div>`:''}
  ${incs.map(i=>`<div class="card wa mt"><div class="xs w b">Об этом уже сообщили</div><div class="b mt2">${esc(i.title)}</div><div class="xs mut">Инцидент №${esc(i.num)} · ${kItems('reqs').filter(r=>r.incident===i.id).length} обращений · ${i.status==='open'?'в работе':'решён'}</div>
    <div class="mt">${reqsOf(C.uid).some(r=>r.incident===i.id)?`<span class="xs g b">Вы уже подписаны</span>`:BTN('У меня то же, следить за ходом работ','wm sm',ACT('kmetoo',{id:i.id}))}</div></div>`).join('')}
  ${LB(incs.length?'Или опишите новую проблему':'Опишите проблему')}${FTA('ktext','Например: лифт застрял между 5 и 6 этажом',{max:800})}
  <div class="thumbs mt2">${(F.photos||[]).map((id,i)=>`<div class="thumb" style="background-image:url('${blob(id)}')"><button ${ACT('rmphoto',{v:i})} aria-label="Убрать фото">${I('close',12)}</button></div>`).join('')}${C.assets?`<button class="addph" ${ACT('addphotos')} aria-label="Добавить фото">${I('camera',20)}</button>`:''}</div>
  ${kExpressNewHint()}
  ${F.place==='apt'?`<p class="xs mut mt2">Если причина внутри квартиры, диспетчер скажет об этом и при желании предложит платную работу. Отказ не повлияет на обращение.</p>`:''}`,
  foot:BTN('Отправить обращение','p',ACT('kreqsend'))})};
function kReqBody(m,o){const c=kcat(o.cat);const t=now();
  return{num:nextNum('reqs',4500),by:o.by||C.uid,house:o.house??m.house??'',entrance:o.entrance??m.entrance??'',apt:o.apt??m.apt??'',floor:o.floor??m.floor??null,place:o.place,cat:o.cat,text:o.text||'',photos:o.photos||[],
    source:o.source||'app',caller:o.caller||'',status:'new',incident:o.incident||null,resp:null,reactBy:hoursFrom(t,c.react),dueOrig:hoursFrom(t,c.resolve),dueBy:hoursFrom(t,c.resolve),
    reschedules:[],events:[{t:o.source==='call'?'Обращение принято по телефону':'Обращение отправлено',at:t,by:C.uid}],at:t}}
async function kCreateReq(o){const m=me()||{};return W(()=>col('reqs').add(kReqBody(m,o)))}
A.kreqsend=async()=>{if(!needVerified())return;const text=fv('ktext');if(!text){toast('Опишите проблему');return}
  const o={place:F.place||'entrance',cat:F.kc||'other',text,photos:F.photos||[]};
  if(navigator.onLine===false){kDraftSet(o);toast('Нет сети. Черновик сохранён, отправим, когда сеть появится');return}
  const ex=!!F.kexp&&xcfg().on&&o.place==='apt'&&!kcat(o.cat).emerg;const ref=await kCreateReq(o);if(ref){F={};toast('Обращение отправлено. Ответим до '+hm(hoursFrom(now(),kcat(o.cat).react)));go('kreq',{id:ref.id},{replace:1});if(ex){await until(()=>kRq(ref.id));go('kcheckout',{v:'express',id:ref.id})}}};
A.kmetoo=async el=>{if(!needVerified())return;const i=incOf(el.dataset.id);
  const ref=await kCreateReq({place:i.place,cat:i.cat,text:'У меня то же: '+i.title,incident:i.id});if(ref){F={};toast('Вы подписаны на обновления инцидента');go('kinc',{id:i.id},{replace:1})}};
/* черновик без сети */
function kDraftGet(){try{return JSON.parse(localStorage.getItem('sosedi-req-draft')||'null')}catch(e){return null}}
function kDraftSet(o){try{localStorage.setItem('sosedi-req-draft',JSON.stringify(o))}catch(e){}}
A.kdraftdel=()=>{try{localStorage.removeItem('sosedi-req-draft')}catch(e){}R()};
A.kdraftsend=async()=>{const d=kDraftGet();if(!d)return;const ref=await kCreateReq(d);if(ref){A.kdraftdel();toast('Черновик отправлен');go('kreq',{id:ref.id})}};
try{addEventListener('online',()=>{if(kDraftGet()&&me()?.verified)A.kdraftsend()})}catch(e){}

/* ---------- моё обращение ---------- */
S['kreqs']=()=>{const mine=sortAt(reqsOf(C.uid));const tab=F.rt||'open';const list=mine.filter(r=>tab==='open'?!RQ_FINAL.includes(rqStatus(r)):RQ_FINAL.includes(rqStatus(r)));
  return SCRN({nav:NAVB('Мои обращения'),body:`${SEGF('rt',[['open','Открытые'],['closed','Закрытые']],{def:'open'})}
  ${list.length?list.map(r=>{const st=RQ[rqStatus(r)];return `<button class="card mt2 wfull" ${GO('kreq',{id:r.id})} style="text-align:left"><span class="flex between top-a"><span><b class="s" style="display:block">${esc(r.text.slice(0,70))}</b><span class="xs mut">№${esc(r.num)} · ${esc(KPLACE[r.place]||'')} · ${esc(kcat(r.cat).name)}</span></span><span class="status ${st[1]}" style="white-space:nowrap">${st[0]}</span></span></button>`}).join('')
   :EMPTY('wrench',tab==='open'?'Открытых обращений нет':'Закрытых обращений пока нет','Если что-то сломалось в доме, сообщите — диспетчер увидит сразу.',BTN('Сообщить о проблеме','p sm',GO('req-new')))}`})};
S['kreq']=p=>{const r=kItems('reqs').find(x=>x.id===p.id);if(!r)return SCRN({nav:NAVB(),body:EMPTY('alert','Обращение не найдено','Возможно, у вас нет к нему доступа.')});
  if(r.by!==C.uid&&!isOsi())return SCRN({nav:NAVB(),body:EMPTY('lock','Нет доступа','Это обращение другого жителя.')});
  const s=rqStatus(r);const st=RQ[s];const inc=r.incident?incOf(r.incident):null;const wos=wosOf('req',r.id);const up=kItems('upsell').filter(u=>u.req===r.id&&u.status!=='withdrawn');
  const resch=(r.reschedules||[]).at(-1);
  return SCRN({nav:NAVB(`Обращение №${esc(r.num)}`),body:`
  <span class="status ${st[1]}">${st[0]}</span><h1 class="h2 mt2">${esc(r.text.slice(0,120))}</h1><p class="xs mut">${esc(KPLACE[r.place]||'')} · ${esc(kcat(r.cat).name)} · ${dmy(r.at)}, ${hm(r.at)}${r.source==='call'?' · принято по телефону':''}</p>
  ${(r.photos||[]).length?`<div class="thumbs mt2">${r.photos.map(id=>`<div class="thumb" style="background-image:url('${blob(id)}')"></div>`).join('')}</div>`:''}
  ${inc?`<button class="card wa mt wfull" ${GO('kinc',{id:inc.id})} style="text-align:left"><b class="s">Общая проблема дома: ${esc(inc.title)}</b><span class="xs mut" style="display:block">Инцидент №${esc(inc.num)} · следующее обновление ${inc.nextUpdate?hm(inc.nextUpdate):'—'}</span></button>`:''}
  <div class="card f mt">${RW('Срок решения',`<b>${dmy(r.dueBy)}, ${hm(r.dueBy)}</b>`)}${resch?`<p class="xs mt2"><s class="mut">${dmy(resch.from)}</s> → ${dmy(resch.to)} · ${esc(resch.reason)}</p>`:''}${r.resp?RW('Ответственность',r.resp==='common'?'общее имущество':'работа внутри квартиры'):''}</div>
  ${kExpressOffer(r)}
  ${s==='access'?`<div class="card wa mt"><b class="s">Мастеру нужен доступ в квартиру</b><p class="xs mt2">Выберите удобное время.</p><div class="chips mt2">${kSlots().map(sl=>`<button class="chip${r.accessSlot===sl?' on':''}" ${ACT('kaccess',{id:r.id,v:sl})}>${esc(sl)}</button>`).join('')}</div></div>`:''}
  ${up.map(u=>`<button class="card mt wfull" ${GO('kup',{id:u.id})} style="text-align:left;border:1.5px solid var(--primary)"><span class="xs g b">${u.status==='sent'?'Предложение по желанию':u.status==='accepted'?'Платная работа согласована':u.status==='declined'?'Вы отказались от платной работы':'Платная работа выполнена'}</span><b class="s" style="display:block">${esc(u.title)} · ${money(u.price)}</b></button>`).join('')}
  ${LB('История')}${(r.events||[]).map(e=>`<div class="flex top-a mt2"><span class="xs mut" style="min-width:86px">${dmy(e.at)}, ${hm(e.at)}</span><span class="s">${esc(e.t)}</span></div>`).join('')}
  ${wos.filter(w=>(w.photos||[]).length).map(w=>`<div class="thumbs mt2">${w.photos.map(id=>`<div class="thumb" style="background-image:url('${blob(id)}')"></div>`).join('')}</div>`).join('')}
  ${s==='rejected'&&r.rejectReason?`<div class="card f mt"><b class="s">Причина</b><p class="s mt2">${esc(r.rejectReason)}</p></div>`:''}
  ${s==='done'?`<div class="card m mt"><b class="s">Проблема решена?</b><p class="xs mut mt2">Без ответа обращение закроется ${dmy(r.doneAt+AUTOCLOSE)} с отметкой «закрыто без ответа».</p></div>`:''}
  ${s==='confirmed'&&!r.rating?`<div class="card f mt"><b class="s">Оцените работу</b><div class="chips mt2">${[1,2,3,4,5].map(n=>`<button class="chip" ${ACT('krate',{id:r.id,v:n})} aria-label="Оценка ${n}">${n}</button>`).join('')}</div></div>`:''}
  ${r.rating?`<p class="xs mut mt">Ваша оценка: ${r.rating} из 5</p>`:''}
  ${F.reopen===r.id?`${LB('Что не так?')}${FTA('kreason','Например: снова капает через час после ремонта',{max:500})}`:''}`,
  foot:s==='done'||(s==='autoclosed'&&now()-r.doneAt<AUTOCLOSE+7*86400000)?(F.reopen===r.id?BTN('Вернуть в работу','d',ACT('kreopen',{id:r.id})):`<div class="two">${BTN('Не исправлено','o',ACT('pick',{f:'reopen',v:r.id}))}${s==='done'?BTN('Да, исправлено','p',ACT('kconfirm',{id:r.id})):''}</div>`)
    :['new','accepted'].includes(s)&&r.by===C.uid?BTN('Отменить обращение','g',ACT('kcancel',{id:r.id})):''})};
const kSlots=()=>{const t=new Date();const d1=new Date(t.getTime()+86400000);return [`Сегодня 18:00–20:00`,`${WD[d1.getDay()]} 10:00–12:00`,`${WD[d1.getDay()]} 18:00–20:00`]};
A.kaccess=async el=>{const r=kItems('reqs').find(x=>x.id===el.dataset.id);await W(()=>zdoc('reqs',r.id).update({accessSlot:el.dataset.v,events:[...(r.events||[]),kev('Житель выбрал время доступа: '+el.dataset.v)]}),'Мастер увидит время')};
A.kconfirm=async el=>{const r=kItems('reqs').find(x=>x.id===el.dataset.id);await W(()=>zdoc('reqs',r.id).update({status:'confirmed',closedAt:now(),events:[...(r.events||[]),kev('Житель подтвердил: исправлено')]}),'Спасибо! Оцените работу')};
A.kreopen=async el=>{const r=kItems('reqs').find(x=>x.id===el.dataset.id);const why=fv('kreason');if(!why){toast('Опишите, что не так');return}
  await W(()=>zdoc('reqs',r.id).update({status:'reopened',reopenAt:now(),reopenReason:why,reopens:(r.reopens||0)+1,events:[...(r.events||[]),kev('Возвращено в работу: '+why)]}),'Обращение снова в работе');F={};R()};
A.krate=async el=>{await W(()=>zdoc('reqs',el.dataset.id).update({rating:Number(el.dataset.v)}),'Оценка сохранена')};
A.kcancel=async el=>{if(!confirm('Отменить обращение?'))return;const r=kItems('reqs').find(x=>x.id===el.dataset.id);await W(()=>zdoc('reqs',r.id).update({status:'cancelled',closedAt:now(),events:[...(r.events||[]),kev('Отменено жителем')]}),'Обращение отменено')};

/* ---------- инцидент дома ---------- */
S['kinc']=p=>{const i=incOf(p.id);if(!i)return SCRN({nav:NAVB(),body:EMPTY('alert','Инцидент не найден')});const n=kItems('reqs').filter(r=>r.incident===i.id).length;const mine=reqsOf(C.uid).find(r=>r.incident===i.id);
  const late=i.status==='open'&&i.nextUpdate&&now()>i.nextUpdate;const wos=wosOf('inc',i.id);
  return SCRN({nav:NAVB(`Инцидент №${esc(i.num)}`),body:`<div class="flex" style="gap:6px;flex-wrap:wrap">${i.emergency?BD('Авария','bad'):''}${BD(i.status==='open'?'В работе':'Решён',i.status==='open'?'wa':'m')}</div>
  <h1 class="h2 mt2">${esc(i.title)}</h1>
  <div class="card f mt">${RW('Затронуто',esc(i.zones||KPLACE[i.place]||''))}${i.status==='open'?RW('Следующее обновление',i.nextUpdate?`<b>${late?'задерживается, ':''}${hm(i.nextUpdate)}</b>`:'—'):RW('Решён',dmy(i.resolvedAt)+', '+hm(i.resolvedAt))}${RW('Обращений',n+(mine?', включая ваше':''))}</div>
  ${(i.updates||[]).length?`${LB('Обновления')}${sortAt(i.updates).map(u=>`<div class="card f mt2"><span class="xs mut">${hm(u.at)}, ${dmy(u.at)}</span><p class="s mt2">${esc(u.t)}</p></div>`).join('')}`:''}
  ${wos.length?`${LB('Ход работ')}${wos.map(w=>`<div class="sel-row"><span><b class="s" style="display:block;font-weight:500">${esc(w.title)}</b><span class="xs mut">срок ${dmy(w.dueBy)}, ${hm(w.dueBy)}</span></span><span class="status ${WO[w.status][1]}">${WO[w.status][0]}</span></div>`).join('')}`:''}
  ${i.status==='resolved'&&mine&&rqStatus(mine)==='done'?`<div class="card m mt"><b class="s">Проблема решена. Подтвердите своё обращение</b><div class="mt2">${BTN('Открыть обращение','p sm',GO('kreq',{id:mine.id}))}</div></div>`:''}
  <p class="xs mut mt3">${I('lock',14)} Номера квартир, переписка и фото заявителей здесь не показываются.</p>`,
  foot:i.status==='open'?(mine?BTN('Вы подписаны на обновления','o',GO('kreq',{id:mine.id}),'check'):BTN('У меня то же','p',ACT('kmetoo',{id:i.id}))):''})};

/* ---------- платная работа после диагностики ---------- */
S['kup']=p=>{const u=kItems('upsell').find(x=>x.id===p.id);if(!u)return SCRN({nav:NAVB(),body:''});const r=kItems('reqs').find(x=>x.id===u.req);
  return SCRN({nav:NAVB(r?`Обращение №${esc(r.num)}`:'Предложение'),body:`
  <div class="card f">${I('info',18)} <b class="s">Ответственность: работа внутри квартиры</b><p class="xs mt2">${esc(r?.respNote||'Причина не в общем имуществе, это зафиксировано в обращении.')}</p></div>
  <div class="card mt" style="border:1.5px solid var(--primary)"><span class="xs g b">${u.status==='sent'?'Предложение по желанию':'Платная работа'}</span>
   <div class="flex between mt2"><b class="h3">${esc(u.title)}</b><b class="h3">${money(u.price)}</b></div>
   <p class="xs mt2">Исполнитель: ${esc(u.masterName||'мастер КСК')}${u.warranty?' · гарантия '+esc(u.warranty):''}</p>
   ${u.status==='sent'?`${LB('Когда удобно')}${PICK('uslot',(u.slots||[]).map(s=>[s,s]),{def:(u.slots||[])[0]})}`:u.slot?`<p class="s mt2">Время: <b>${esc(u.slot)}</b></p>`:''}
   <p class="xs mut mt2">${esc(u.cancel||'Отмена бесплатно до начала визита.')} Дополнительная работа появится отдельной строкой и потребует вашего согласия.</p></div>
  ${(u.extras||[]).map((x,i)=>`<div class="card wa mt"><b class="s">Мастер предлагает дополнительно</b><div class="flex between mt2"><span class="s">${esc(x.t)}</span><b>${money(x.price)}</b></div>
    ${x.status==='proposed'?`<div class="two mt2">${BTN('Не нужно','o sm',ACT('kupx',{id:u.id,i,v:'declined'}))}${BTN('Согласен','p sm',ACT('kupx',{id:u.id,i,v:'accepted'}))}</div>`:`<p class="xs b mt2">${x.status==='accepted'?'Вы согласились':'Вы отказались'}</p>`}</div>`).join('')}
  <div class="card m mt">${I('check',16)} <span class="xs">Отказ не меняет срок и статус вашего обращения.</span></div>
  ${u.status==='done'?`<div class="card f mt"><b class="s">Работа выполнена</b><div class="actions mt2">${u.accepted?`<span class="xs g b">Вы приняли работу</span>`:`${BTN('Принять работу','p sm',ACT('kupaccept',{id:u.id}))}${BTN('Есть замечания','o sm',GO('req-new',{v:'apt'}))}`}</div></div>`:''}`,
  foot:u.status==='sent'?`<div class="two">${BTN('Не нужно','o',ACT('kupans',{id:u.id,v:'declined'}))}${BTN('Согласен','p',ACT('kupans',{id:u.id,v:'accepted'}))}</div>`:u.status==='accepted'?(u.paid==='paid'?`<p class="xs g b center" style="margin-bottom:8px">Оплачено в приложении</p>`:u.paid==='pending'?`<p class="xs w b center" style="margin-bottom:8px">Оплата проверяется</p>`:BTN('Оплатить сейчас','p',GO('kcheckout',{v:'upsell',id:u.id})))+BTN('Отменить заказ','g',ACT('kupans',{id:u.id,v:'cancelled'})):''})};
A.kupans=async el=>{const u=kItems('upsell').find(x=>x.id===el.dataset.id);const v=el.dataset.v;const r=kItems('reqs').find(x=>x.id===u.req);
  if(v==='cancelled'&&!confirm('Отменить платную работу?'))return;
  const slot=F.uslot||(u.slots||[])[0]||'';
  await W(async()=>{await zdoc('upsell',u.id).update({status:v,slot:v==='accepted'?slot:u.slot||'',ansAt:now()});
    if(r)await zdoc('reqs',r.id).update({events:[...(r.events||[]),kev(v==='accepted'?`Житель согласовал платную работу: ${u.title}, ${slot}`:v==='declined'?'Житель отказался от платной работы':'Житель отменил платную работу')]});
    if(v==='accepted')await col('wos').add({num:nextNum('wos',100),kind:'paid',ref:u.id,refReq:u.req,title:u.title,assignee:u.master||null,assigneeName:u.masterName||'',dueBy:now()+86400000,slot,price:u.price,checklist:[],status:'assigned',photos:[],house:r?.house||'',entrance:r?.entrance||'',apt:r?.apt||'',place:'apt',at:now()});
    if(v==='cancelled'){const w=kItems('wos').find(x=>x.ref===u.id&&x.status!=='done');if(w)await zdoc('wos',w.id).update({status:'cancelled',reason:'Житель отменил заказ'})}
  },v==='accepted'?'Записали. Мастер придёт '+slot:v==='declined'?'Отказ сохранён. Обращение идёт как прежде':'Заказ отменён')};
A.kupx=async el=>{const u=kItems('upsell').find(x=>x.id===el.dataset.id);const ex=[...u.extras];ex[Number(el.dataset.i)]={...ex[Number(el.dataset.i)],status:el.dataset.v,ansAt:now()};await W(()=>zdoc('upsell',u.id).update({extras:ex}),'Мастер увидит ответ')};
A.kupaccept=async el=>{await W(()=>zdoc('upsell',el.dataset.id).update({accepted:true,acceptedAt:now()}),'Работа принята')};

/* ---------- лицевой счёт ---------- */
const hasAcct=()=>{const m=me();return !!m&&(m.owner||isOsi())};
function acctOf(key){const ch=kItems('charges').filter(c=>c.key===key);const pays=kItems('bank').filter(b=>b.key===key&&b.status==='matched');
  const due=ch.reduce((s,c)=>s+c.items.reduce((a,i)=>a+Number(i.sum||0),0)+(c.corrections||[]).reduce((a,i)=>a+Number(i.sum||0),0),0);const paid=pays.reduce((s,b)=>s+Number(b.sum||0),0);
  return{ch:[...ch].sort((a,b)=>String(b.period).localeCompare(String(a.period))),pays:[...pays].sort((a,b)=>String(b.date).localeCompare(String(a.date))),due,paid,bal:due-paid}}
S['kacct']=()=>{const m=me();if(!hasAcct())return SCRN({nav:NAVB('Лицевой счёт'),body:EMPTY('lock','Начисления видит собственник','Попросите собственника квартиры открыть вам доступ или подтвердите право собственности у председателя ОСИ.',BTN('Написать председателю','o sm',GO('osi-new')))});
  const key=myAptKey();const a=acctOf(key);const per=F.per||a.ch[0]?.period;const c=a.ch.find(x=>x.period===per);const rc=sortAt(kItems('receipts').filter(x=>x.key===key));const ds=sortAt(kItems('disputes').filter(x=>x.key===key));
  const upd=a.ch.length?Math.max(...a.ch.map(x=>x.at||0)):0;
  return SCRN({nav:NAVB('Лицевой счёт'),body:`<p class="xs mut">${m.house?'Дом '+esc(m.house)+', ':''}кв. ${esc(m.apt)}${upd?' · обновлено '+dmy(upd):''}</p>
  ${!a.ch.length?EMPTY('card','Начислений пока нет','Они появятся, когда бухгалтер КСК загрузит данные.'):`
  <div class="card ${a.bal>0?'dp':'m'} mt2" style="${a.bal>0?'background:var(--primary-strong,#1F8770);color:#fff':''}"><span class="xs">${a.bal>0?'Остаток к оплате':a.bal<0?'Переплата':'Долга нет'}</span><div style="font-size:28px;font-weight:700">${money(Math.abs(a.bal))}</div></div>
  ${a.ch.length>1?`<div class="mt">${PICK('per',a.ch.map(x=>[x.period,fmtD(x.period)]),{def:per,scroll:1})}</div>`:''}
  ${c?`${LB('Начислено за '+fmtD(per))}<div class="card">${c.items.map(i=>RW(esc(i.t),money(i.sum))).join('')}${(c.corrections||[]).map(i=>RW(`<span class="mut">Корректировка: ${esc(i.reason)}</span>`,money(i.sum))).join('')}</div>`:''}
  ${LB('Оплаты')}${a.pays.length||rc.length?`<div class="card">${a.pays.map(b=>RW(`${fmtD(b.date)} · ${b.source==='receipt'?'по квитанции':'сверено бухгалтером'}`,money(b.sum))).join('')}
   ${rc.filter(x=>x.status!=='accepted').map(x=>RW(`Квитанция ${fmtD(x.date)} · <b class="${x.status==='review'?'w':'bad'}">${x.status==='review'?'на проверке':'отклонена: '+esc(x.reason||'')}</b>`,money(x.sum))).join('')}</div>`:'<p class="s mut">Оплат пока нет.</p>'}
  ${ds.length?`${LB('Мои споры по начислениям')}${ds.map(d=>`<div class="card f mt2"><b class="s">${esc(d.item)} · ${fmtD(d.period)}</b><p class="xs mt2">${esc(d.text)}</p>${d.status==='answered'?`<p class="s mt2"><b>Ответ:</b> ${esc(d.answer)}${d.corr?' · корректировка '+money(d.corr):''}</p>`:'<p class="xs w b mt2">ждёт ответа бухгалтера</p>'}</div>`).join('')}`:''}
  <button class="link s mt" ${GO('kdisp',{v:per||''})}>Не согласен с начислением</button>`}`,
  foot:kAcctFoot()})};
A.ksheet=el=>{NAVS.sheet={k:el.dataset.v};R()};
SHEETS.kpay=()=>{const t=zk()?.payInfo||'';const m=me();const note=`Лицевой счёт: ${m?.house?'дом '+m.house+', ':''}кв. ${m?.apt}`;
  return `<div class="h3">Реквизиты для оплаты</div>${t?`<div class="card f mt" style="white-space:pre-wrap;font-size:14px">${esc(t)}</div><p class="s mt2">В назначении платежа укажите: <b>${esc(note)}</b></p><div class="mt">${BTN('Скопировать реквизиты','p',ACT('copytxt',{t:t+'\n'+note}),'copy')}</div>`:`<p class="s mut mt">КСК ещё не указал реквизиты. Спросите у председателя.</p>`}`};
S['krcpt']=()=>SCRN({nav:NAVB('Квитанция'),body:`<p class="sub">Бухгалтер сверит её с выпиской. До этого она будет «на проверке».</p>
  ${LB('Сумма, ₸')}${FIN('rsum','',{mode:'numeric',max:9})}${LB('Дата оплаты')}<input class="inp" type="date" data-f="rdate" value="${esc(F.rdate||dateIn(now()))}">
  ${LB('Фото или скан квитанции')}<div class="thumbs">${(F.photos||[]).map((id,i)=>`<div class="thumb" style="background-image:url('${blob(id)}')"><button ${ACT('rmphoto',{v:i})} aria-label="Убрать">${I('close',12)}</button></div>`).join('')}${(F.photos||[]).length?'':`<button class="addph" ${ACT('addphotos')} aria-label="Добавить фото">${I('camera',20)}</button>`}</div>`,
  foot:BTN('Отправить на проверку','p',ACT('krcptsend'))});
A.krcptsend=async()=>{const sum=num('rsum');if(!sum){toast('Укажите сумму');return}if(!(F.photos||[]).length){toast('Приложите фото квитанции');return}const m=me();
  const ok=await W(()=>col('receipts').add({by:C.uid,key:myAptKey(),house:m.house||'',apt:m.apt,sum,date:F.rdate||dateIn(now()),photo:F.photos[0],status:'review',at:now()}),'Квитанция на проверке у бухгалтера');if(ok){F={};back()}};
S['kdisp']=p=>{const a=acctOf(myAptKey());const per=F.dper||p.v||a.ch[0]?.period;const c=a.ch.find(x=>x.period===per);
  return SCRN({nav:NAVB('Спор по начислению'),body:`${LB('Период','first')}${PICK('dper',a.ch.map(x=>[x.period,fmtD(x.period)]),{def:per,scroll:1})}
  ${LB('Какая строка')}${PICK('ditem',(c?.items||[]).map(i=>[i.t,i.t]),{def:c?.items?.[0]?.t})}${LB('Что не так')}${FTA('dtext','Например: начислили уборку дважды',{max:600})}`,
  foot:BTN('Отправить бухгалтеру','p',ACT('kdispsend',{v:per}))})};
A.kdispsend=async el=>{const text=fv('dtext');if(!text){toast('Опишите, что не так');return}const m=me();
  const ok=await W(()=>col('disputes').add({by:C.uid,key:myAptKey(),house:m.house||'',apt:m.apt,period:F.dper||el.dataset.v,item:F.ditem||'',text,status:'open',at:now()}),'Спор отправлен бухгалтеру');if(ok){F={};back()}};

/* ---------- расходы дома ---------- */
S['kexp']=()=>{const pub=kItems('expenses').filter(e=>e.published);const pers=[...new Set(pub.map(e=>e.period))].sort().reverse();const per=F.eper||pers[0];const list=pub.filter(e=>e.period===per);
  const plan=list.reduce((s,e)=>s+Number(e.plan||0),0),fact=list.reduce((s,e)=>s+Number(e.fact||0),0);
  return SCRN({nav:NAVB('Расходы дома'),body:!pers.length?EMPTY('card','Отчёт пока не опубликован','Председатель публикует план, факт и основания расходов каждый месяц.'):`
  ${pers.length>1?PICK('eper',pers.map(p=>[p,fmtD(p)]),{def:per,scroll:1}):`<p class="xs mut">${fmtD(per)}</p>`}
  <div class="two mt">${STAT(money(plan),'План')}${STAT(money(fact),'Факт','m')}</div>
  ${LB('Расходы и основания')}${list.map(e=>`<div class="card mt2"><div class="flex between top-a"><b class="s">${esc(e.title)}</b><b class="s" style="white-space:nowrap">${money(e.fact)}</b></div>
   <div class="flex mt2" style="gap:6px;flex-wrap:wrap">${e.basis?.label?`<span class="badge m">${esc(e.basis.label)}</span>`:''}${e.basis?.file?`<a class="badge" href="${blob(e.basis.file)}" target="_blank" rel="noopener">Документ</a>`:''}${e.restricted?'<span class="badge">доступно совету дома</span>':''}</div>
   ${Number(e.fact)>Number(e.plan)&&e.note?`<p class="xs w mt2">Отклонение: ${esc(e.note)}</p>`:''}</div>`).join('')}`})};

/* ---------- решения дома ---------- */
const PROPST={open:['Собирает поддержку','new'],answered:['Есть ответ КСК','m'],poll:['Идёт опрос','wa'],rejected:['Отклонено','bad'],decided:['Решение принято','ok']};
S['kprops']=()=>{const ps=sortAt(kItems('props'));const ex=sortAt(kItems('execs'));
  return SCRN({nav:NAVB('Решения дома'),body:`${SEGF('pt',[['ex','Исполнение'],['pr','Предложения']],{def:ex.length?'ex':'pr'})}
  ${(F.pt||(ex.length?'ex':'pr'))==='ex'?(ex.length?ex.map(e=>`<button class="card mt2 wfull" ${GO('kexec',{id:e.id})} style="text-align:left"><b class="s" style="display:block">${esc(e.title)}</b><span class="xs mut">${e.status==='accepted'?'принято советом дома':'срок '+dmy(e.dueBy)} · бюджет ${money(e.budget)}</span></button>`).join(''):EMPTY('chart','Решений в исполнении пока нет','Здесь появятся решения собраний: этапы, бюджет и приёмка.'))
   :(ps.length?ps.map(p=>`<button class="card mt2 wfull" ${GO('kprop',{id:p.id})} style="text-align:left"><span class="flex between top-a"><b class="s">${esc(p.title)}</b><span class="status ${PROPST[p.status][1]}">${PROPST[p.status][0]}</span></span><span class="xs mut">${(p.support||[]).length} поддержали</span></button>`).join(''):EMPTY('flag','Предложений пока нет','Предложите улучшение для дома, соседи поддержат.'))}`,
  foot:BTN('Предложить улучшение','p',GO('kprop-new'))})};
S['kprop-new']=()=>SCRN({nav:NAVB('Предложение'),body:`${LB('Что предлагаете','first')}${FIN('ptitle','Например: освещение у 2 подъезда',{max:90})}${LB('Подробнее')}${FTA('ptext','Зачем это нужно и где',{max:1000})}`,foot:BTN('Опубликовать','p',ACT('kpropsend'))});
A.kpropsend=async()=>{if(!needVerified())return;const title=fv('ptitle');if(!title){toast('Назовите предложение');return}
  const ref=await W(()=>col('props').add({by:C.uid,title,text:fv('ptext'),support:[C.uid],status:'open',at:now()}),'Предложение опубликовано');if(ref){F={};go('kprop',{id:ref.id},{replace:1})}};
S['kprop']=p=>{const x=kItems('props').find(y=>y.id===p.id);if(!x)return SCRN({nav:NAVB(),body:''});const sup=(x.support||[]).includes(C.uid);const poll=x.poll?D.posts.find(q=>q.id===x.poll):null;
  return SCRN({nav:NAVB('Предложение'),body:`<span class="status ${PROPST[x.status][1]}">${PROPST[x.status][0]}</span><h1 class="h2 mt2">${esc(x.title)}</h1><p class="s mt2">${esc(x.text||'')}</p><p class="xs mut mt2">Предложил ${esc(whoOf(x.by))} · ${(x.support||[]).length} поддержали</p>
  ${x.answer?`<div class="card f mt"><b class="s">Ответ КСК</b><p class="s mt2">${esc(x.answer)}</p>${x.estimate?`<p class="xs mt2">Оценка стоимости: <b>${money(x.estimate)}</b></p>`:''}</div>`:''}
  ${poll?`<div class="card wa mt"><b class="s">Идёт опрос жителей</b><div class="mt2">${BTN('Перейти к опросу','wm sm',GO('post',{id:poll.id}))}</div></div>`:''}`,
  foot:x.status==='open'?BTN(sup?'Вы поддержали':'Поддерживаю',sup?'o':'p',ACT('kpropsup',{id:x.id})):''})};
A.kpropsup=async el=>{const x=kItems('props').find(y=>y.id===el.dataset.id);const s=new Set(x.support||[]);s.has(C.uid)?s.delete(C.uid):s.add(C.uid);await W(()=>zdoc('props',x.id).update({support:[...s]}))};
S['kexec']=p=>{const e=kItems('execs').find(y=>y.id===p.id);if(!e)return SCRN({nav:NAVB(),body:''});const over=Number(e.spent||0)>Number(e.budget||0);const late=e.status!=='accepted'&&now()>e.dueBy;
  return SCRN({nav:NAVB('Решение дома'),body:`<h1 class="h2">${esc(e.title)}</h1>
  <div class="card f mt">${RW('Ответственный',esc(e.owner||''))}${RW('Утверждённый бюджет',`<b>${money(e.budget)}</b>`)}${RW('Потрачено',`<b class="${over?'bad':''}">${money(e.spent||0)}</b>`)}${RW('Срок',`${e.dueOrig&&e.dueOrig!==e.dueBy?`<s class="mut">${dmy(e.dueOrig)}</s> → `:''}${dmy(e.dueBy)}${late?' · <b class="bad">просрочено</b>':''}`)}</div>
  ${e.dueNote?`<p class="xs mt2">Причина переноса: ${esc(e.dueNote)}</p>`:''}${over&&e.overNote?`<p class="xs w mt2">Перерасход: ${esc(e.overNote)}</p>`:''}
  ${LB('Этапы')}${(e.stages||[]).map(s=>`<div class="sel-row"><span class="s">${esc(s.t)}</span><span class="status ${s.st==='done'?'ok':s.st==='work'?'wa':''}">${s.st==='done'?'Готово':s.st==='work'?'В работе':'Ожидает'}</span></div>`).join('')}
  ${LB('Документы')}${e.protocol?`<a class="sel-row" href="${blob(e.protocol)}" target="_blank" rel="noopener"><span class="s">${I('doc',16)} Протокол собрания</span></a>`:''}${e.act?`<a class="sel-row" href="${blob(e.act)}" target="_blank" rel="noopener"><span class="s">${I('doc',16)} Акт приёмки</span></a>`:''}
  ${e.status==='accepted'?`<div class="card m mt"><b class="s">Принято советом дома ${dmy(e.acceptedAt)}</b></div>`:''}
  <p class="xs mut mt3">Официальные электронные собрания включатся отдельным релизом после правовой проверки. Сейчас здесь публикуется протокол собрания, проведённого вне приложения.</p>`})};

/* ---------- главная и сервисы жителя ---------- */
{const i=SERVICES.findIndex(s=>s[2]==='osi-new');if(i>=0)SERVICES.splice(i,1,['wrench','Сообщить о проблеме','req-new']);
 SERVICES.splice(4,0,['listic','Мои обращения','kreqs'],['card','Лицевой счёт','kacct'],['chart','Расходы дома','kexp'],['flag','Решения дома','kprops']);}
const _he1=homeExtras;
homeExtras=function(){let h='';const m=me();
  const myIncs=new Set(reqsOf(C.uid).map(r=>r.incident).filter(Boolean));
  kItems('incidents').filter(i=>i.status==='open'&&(myIncs.has(i.id)||i.emergency&&(!i.entrance||String(i.entrance)===String(m?.entrance)||i.place==='yard'||i.place==='parking'))).forEach(i=>{
    h+=`<button class="banner" ${GO('kinc',{id:i.id})} style="background:var(--warm-soft);margin-bottom:8px">${I('alert',20)}<span class="grow"><b class="s" style="display:block">${esc(i.title)}</b><span class="xs w">Авария · следующее обновление ${i.nextUpdate?hm(i.nextUpdate):'скоро'}</span></span>${I('fwd',18)}</button>`});
  const act=reqsOf(C.uid).filter(r=>['done','access'].includes(rqStatus(r)));
  act.forEach(r=>{h+=`<button class="banner" ${GO('kreq',{id:r.id})} style="background:var(--primary-soft);margin-bottom:8px">${I('wrench',20)}<span class="grow"><b class="s" style="display:block">${rqStatus(r)==='done'?'Проверьте работу по обращению №'+esc(r.num):'Мастеру нужен доступ: №'+esc(r.num)}</b><span class="xs mut">${esc(r.text.slice(0,50))}</span></span>${I('fwd',18)}</button>`});
  kItems('upsell').filter(u=>u.status==='sent'&&kItems('reqs').find(r=>r.id===u.req)?.by===C.uid).forEach(u=>{h+=`<button class="banner" ${GO('kup',{id:u.id})} style="background:var(--primary-soft);margin-bottom:8px">${I('bag',20)}<span class="grow"><b class="s" style="display:block">Предложение: ${esc(u.title)}</b><span class="xs mut">${money(u.price)} · по желанию</span></span>${I('fwd',18)}</button>`});
  return h+_he1()};
const _nf1=notifs;
notifs=function(){const base=_nf1();const seen=D.profile?.nseen||0;const add=[];
  reqsOf(C.uid).forEach(r=>(r.events||[]).filter(e=>e.by!==C.uid).forEach(e=>add.push({at:e.at,ic:'wrench',c:'m',t:`<b>Обращение №${esc(r.num)}:</b> ${esc(e.t)}`,s:RQ[rqStatus(r)][0],go:['kreq',r.id],topic:'osi'})));
  const myInc=new Set(reqsOf(C.uid).map(r=>r.incident).filter(Boolean));
  kItems('incidents').filter(i=>myInc.has(i.id)).forEach(i=>(i.updates||[]).forEach(u=>add.push({at:u.at,ic:'alert',c:'wa',t:`<b>${esc(i.title)}:</b> ${esc(u.t)}`,s:'Инцидент №'+i.num,go:['kinc',i.id],topic:'outages'})));
  kItems('upsell').filter(u=>kItems('reqs').find(r=>r.id===u.req)?.by===C.uid).forEach(u=>{add.push({at:u.at,ic:'bag',c:'m',t:`<b>Предложение после диагностики:</b> ${esc(u.title)}, ${money(u.price)}`,s:'По желанию',go:['kup',u.id],topic:'osi'});
    (u.extras||[]).filter(x=>x.status==='proposed').forEach(x=>add.push({at:x.at||u.at,ic:'bag',c:'wa',t:`<b>Мастер предлагает допработу:</b> ${esc(x.t)}, ${money(x.price)}`,s:'Нужно ваше согласие',go:['kup',u.id],topic:'osi'}))});
  kItems('receipts').filter(x=>x.by===C.uid&&x.status!=='review').forEach(x=>add.push({at:x.decAt||x.at,ic:'card',c:x.status==='accepted'?'m':'wa',t:x.status==='accepted'?`<b>Квитанция принята</b> на ${money(x.sum)}`:`<b>Квитанция отклонена:</b> ${esc(x.reason||'')}`,s:'Лицевой счёт',go:['kacct',''],topic:'osi'}));
  kItems('disputes').filter(x=>x.by===C.uid&&x.status==='answered').forEach(x=>add.push({at:x.ansAt||x.at,ic:'card',c:'m',t:`<b>Ответ по начислению:</b> ${esc(x.answer)}`,s:'Лицевой счёт',go:['kacct',''],topic:'osi'}));
  kItems('dunning').filter(x=>x.key===myAptKey()&&hasAcct()).forEach(x=>add.push({at:x.at,ic:'card',c:'wa',t:'<b>Напоминание об оплате.</b> Проверьте остаток по лицевому счёту',s:'КСК',go:['kacct',''],topic:'osi'}));
  kItems('props').filter(x=>x.by===C.uid&&x.answeredAt).forEach(x=>add.push({at:x.answeredAt,ic:'flag',c:'m',t:`<b>Ответ на ваше предложение:</b> ${esc(x.title)}`,s:PROPST[x.status][0],go:['kprop',x.id],topic:'osi'}));
  const n=ntf();const extra=add.filter(x=>n[x.topic]!==false).map(x=>({...x,un:x.at>seen&&!inQuiet()}));
  return [...base,...extra].sort((a,b)=>b.at-a.at)};
