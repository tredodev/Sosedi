
/* =====================================================================
   КСК по ТЗ v1.0, часть 2: кабинет диспетчера, бухгалтера, руководителя
   и режим сотрудника
   ===================================================================== */
const KSEC={kqueue:'Очередь обращений',kinc:'Инциденты',kwo:'Наряды и план',kstaff:'Сотрудники и доступы',kprices:'Услуги и цены',ksla:'Сроки и настройки',
  kcharges:'Начисления',krecon:'Сверка оплат',kdebt:'Должники',kexp:'Расходы дома',kprops:'Предложения и решения',kdash:'Метрики пилота'};
const ROLESEC={disp:['kqueue','kinc','kwo','kprices','kprops','kdash'],acc:['krecon','kcharges','kdebt','kexp','kdash']};
const myRole=()=>C.admin?'admin':me()?.role||'';
function kNav(){const late=kItems('reqs').filter(r=>!RQ_FINAL.includes(rqStatus(r))&&(r.status==='new'||r.status==='reopened'));
  const rec=kItems('bank').filter(b=>b.status==='unknown').length+kItems('receipts').filter(x=>x.status==='review').length+kItems('disputes').filter(x=>x.status==='open').length;
  return Object.entries(KSEC).map(([k,l])=>[k,l,k==='kqueue'?late.length:k==='krecon'?rec:undefined])}
function navForRole(nav){const r=myRole();if(!ROLESEC[r])return nav;const allow=ROLESEC[r];const out=nav.filter(n=>allow.includes(n[0]));if(!allow.includes(OSEC))OSEC=allow[0];return out}
const staffList=()=>D.members.filter(m=>m.role==='staff');
const kDue=t=>t?`${dmy(t)}, ${hm(t)}`:'—';
const kInput=(f,t)=>{if(F[f]===undefined&&t)F[f]=new Date(t-new Date(t).getTimezoneOffset()*60000).toISOString().slice(0,16);return `<input class="inp" type="datetime-local" data-f="${f}" value="${esc(F[f]??'')}">`};
const kTs=f=>F[f]?new Date(F[f]).getTime():null;
const kStatusChip=r=>{const s=rqStatus(r);return `<span class="status ${RQ[s][1]}">${RQ[s][0]}</span>`};
function kSla(r){const s=rqStatus(r);if(RQ_FINAL.includes(s)||s==='done')return'';const t=now();
  if((s==='new'||s==='reopened')&&!r.acceptedAt&&t>r.reactBy)return `<span class="xs bad b">реакция просрочена на ${Math.max(1,Math.round((t-r.reactBy)/60000))} мин</span>`;
  if(t>r.dueBy)return `<span class="xs bad b">срок решения прошёл ${dmy(r.dueBy)}</span>`;
  return `<span class="xs mut">решение до ${kDue(r.dueBy)}</span>`}
const CHECKS={leak:'Перекрыть стояк\nНайти место течи\nУстранить\nПроверить',lift:'Диагностика\nЗамена или ремонт\nПуск и проверка',heat:'Проверить радиатор\nСпустить воздух\nПроверить прогрев',plumb:'Диагностика\nУстранить\nПроверить',power:'Найти причину\nВосстановить питание\nПроверить'};
/* автозакрытие подтверждения через 3 дня — записываем при открытии кабинета */
let kAutoDone=false;
function kAutoClose(){if(kAutoDone||!isOsi())return;kAutoDone=true;kItems('reqs').filter(r=>r.status==='done'&&r.doneAt&&now()-r.doneAt>AUTOCLOSE).forEach(r=>{
  zdoc('reqs',r.id).update({status:'autoclosed',closedAt:r.doneAt+AUTOCLOSE,events:[...(r.events||[]),{t:'Закрыто автоматически: житель не ответил 3 дня',at:now(),by:'system'}]}).catch(()=>{})})}

/* ---------- очередь обращений ---------- */
OS.kqueue=()=>{postDraw.push(kAutoClose);if(F.kreq)return kReqCab(F.kreq);const houses=[...new Set(kItems('reqs').map(r=>r.house||''))];const hf=F.khf||'',cf=F.kcf||'',late=F.klate;
  const open=kItems('reqs').filter(r=>!RQ_FINAL.includes(rqStatus(r))&&(!hf||r.house===hf)&&(!cf||r.cat===cf)&&(!late||kSla(r).includes('bad')));
  const cols=[['Новые',r=>['new','reopened'].includes(r.status)],['Приняты и в работе',r=>['accepted','work'].includes(r.status)],['Ждут доступа или материалов',r=>['access','materials'].includes(r.status)],['Выполнены, ждут жителя',r=>rqStatus(r)==='done']];
  const card=r=>{const inc=r.incident?incOf(r.incident):null;return `<button class="card wfull" style="text-align:left;margin-bottom:8px;${kSla(r).includes('bad')?'border:2px solid var(--danger)':''}" ${ACT('pick',{f:'kreq',v:r.id})}>
    ${kSla(r)}${kExpressBadge(r)}<b class="s" style="display:block;margin-top:4px">${esc(r.text.slice(0,60))}</b><span class="xs mut">№${esc(r.num)} · ${r.house?'д. '+esc(r.house)+', ':''}${esc(KPLACE[r.place]||'')}${r.place==='apt'?' '+esc(r.apt):''} · ${r.source==='call'?'звонок':'приложение'}</span>
    ${inc?`<span class="badge wa" style="margin-top:6px;display:inline-block">инцидент №${esc(inc.num)}</span>`:''}${r.status==='reopened'?`<span class="badge bad" style="margin-top:6px;display:inline-block">«не исправлено»</span>`:''}</button>`};
  return `<div class="flex between" style="flex-wrap:wrap;gap:10px"><h1 style="margin:0">Очередь обращений</h1><div class="actions"><button class="btn s2" ${ACT('pick',{f:'kcall',v:F.kcall?'':'1'})}>Внести звонок</button></div></div>
  ${F.kcall?kCallForm():''}
  <div class="flex mt" style="gap:8px;flex-wrap:wrap">${houses.length>1?FSEL('khf',[['','Все дома'],...houses.map(h=>[h,'Дом '+h])]):''}${FSEL('kcf',[['','Все категории'],...Object.entries(KCATS).map(([k,v])=>[k,v[0]])])}<button class="btn ${late?'d':'s2'} sm2" ${ACT('pick',{f:'klate',v:late?'':'1'})}>Только просроченные</button></div>
  ${open.length?`<div style="overflow-x:auto;margin-top:12px"><div style="display:grid;grid-template-columns:repeat(4,minmax(230px,1fr));gap:12px;min-width:960px">${cols.map(([t,fn])=>{const l=kQueueSort(open.filter(fn));return `<div><div class="xs b mut" style="margin-bottom:8px">${t} · ${l.length}</div>${l.map(card).join('')}</div>`}).join('')}</div></div>`
   :`<div class="panel mt"><p class="s mut">Открытых обращений нет.</p></div>`}`};
function kCallForm(){const z=zk();return `<div class="panel mt"><h3>Обращение по телефону</h3><div class="frm">
  <div class="row2">${L('Кто звонит',FIN('ccaller','Имя',{max:40}))}${L('Дом',(z.houses||[]).length?FSEL('chouse',z.houses.map(h=>[h,h])):FIN('chouse','',{max:10}))}</div>
  <div class="row2">${L('Подъезд',FIN('cent','',{mode:'numeric',max:3}))}${L('Квартира',FIN('capt','',{max:6}))}</div>
  ${L('Где',PICK('cplace',KPLACES,{def:'entrance'}))}${L('Категория',FSEL('ccat',Object.entries(KCATS).map(([k,v])=>[k,v[0]])))}${L('Что случилось',FTA('ctext','',{max:800}))}
  <div class="actions"><button class="btn p" ${ACT('kcallsave')}>Сохранить обращение</button></div></div></div>`}
A.kcallsave=async()=>{const text=fv('ctext');if(!text){toast('Опишите проблему','err');return}
  const ref=await kCreateReq({source:'call',caller:fv('ccaller'),house:fv('chouse')||F.chouse||'',entrance:fv('cent'),apt:fv('capt'),place:F.cplace||'entrance',cat:F.ccat||'other',text,by:'call'});
  if(ref){F={kreq:ref.id};toast('Обращение сохранено');R()}};

function kReqCab(id){const r=kItems('reqs').find(x=>x.id===id);if(!r)return `<button class="link s" ${ACT('pick',{f:'kreq',v:''})}>← Очередь</button><p class="s mt">Обращение не найдено.</p>`;
  const s=rqStatus(r);const inc=r.incident?incOf(r.incident):null;const wos=wosOf('req',r.id);const ups=kItems('upsell').filter(u=>u.req===r.id);
  const sameInc=kItems('incidents').filter(i=>i.status==='open'&&i.place===r.place&&(!i.entrance||String(i.entrance)===String(r.entrance))&&i.id!==r.incident);
  const twins=kItems('reqs').filter(x=>x.id!==r.id&&!x.incident&&!RQ_FINAL.includes(rqStatus(x))&&x.place===r.place&&x.cat===r.cat&&String(x.entrance)===String(r.entrance)&&r.place!=='apt');
  const final=RQ_FINAL.includes(s);
  return `<button class="link s" ${ACT('pick',{f:'kreq',v:''})}>← Очередь</button>
  <div class="flex between mt" style="flex-wrap:wrap;gap:10px"><h1 style="margin:0">№${esc(r.num)} · ${esc(kcat(r.cat).name)}</h1>${kStatusChip(r)}</div>
  <div class="grid2 mt"><div class="panel" style="margin-top:0"><p class="s">${esc(r.text)}</p>
   ${(r.photos||[]).length?`<div class="thumbs mt2">${r.photos.map(p=>`<a class="thumb" href="${blob(p)}" target="_blank" rel="noopener" style="background-image:url('${blob(p)}')"></a>`).join('')}</div>`:''}
   <p class="xs mut mt2">${r.house?'Дом '+esc(r.house)+', ':''}${r.entrance?'подъезд '+esc(r.entrance)+', ':''}${r.apt?'кв. '+esc(r.apt)+', ':''}${esc(KPLACE[r.place]||'')} · ${r.source==='call'?'звонок, '+esc(r.caller||''):'приложение, '+esc(nameOf(r.by))}</p>
   <div class="mt2">${kSla(r)}</div>${kExpressCab(r)}
   ${(r.reschedules||[]).map(x=>`<p class="xs mt2">Перенос: <s>${kDue(x.from)}</s> → ${kDue(x.to)} · ${esc(x.reason)}</p>`).join('')}
   ${r.reopenReason?`<p class="xs bad mt2">Житель: «${esc(r.reopenReason)}»</p>`:''}
   <h3 class="mt">История</h3>${(r.events||[]).map(e=>`<p class="xs"><b>${dmy(e.at)} ${hm(e.at)}</b> ${esc(e.t)}</p>`).join('')}</div>
  <div class="panel" style="margin-top:0">${final?`<p class="s mut">Обращение закрыто.</p>`:`
   ${['new','reopened'].includes(r.status)&&!r.acceptedAt?`<div class="actions"><button class="btn p" ${ACT('kaccept',{id:r.id})}>Принять</button></div>`:''}
   <h3 class="mt">Ответственность</h3>${SEGF('kresp',[['common','Общее имущество'],['apt','Работа в квартире']],{def:r.resp||''})}${FIN('krn_'+r.id,'Основание: что проверили',{v:r.respNote||'',max:200})}<div class="actions mt2"><button class="btn s2 sm2" ${ACT('kresp',{id:r.id})}>Сохранить</button></div>
   ${inc?`<p class="s mt">Привязано к <b>инциденту №${esc(inc.num)}</b>. <button class="link s" ${ACT('kunlink',{id:r.id})}>Отвязать</button></p>`:`
    ${sameInc.map(i=>`<div class="card wa mt2"><span class="s">Похоже на инцидент №${esc(i.num)}: ${esc(i.title)}</span> <button class="btn s2 sm2" ${ACT('klink',{id:r.id,inc:i.id})}>Привязать</button></div>`).join('')}
    ${twins.length?`<div class="card wa mt2"><span class="s">Ещё ${twins.length} похожих обращения по этому месту</span> <button class="btn s2 sm2" ${ACT('kmkinc',{id:r.id})}>Объединить в инцидент</button></div>`:''}`}
   ${!inc?`<h3 class="mt">Наряд</h3><div class="frm">${L('Исполнитель',FSEL('wass',[['','Выберите сотрудника'],...staffList().map(m=>[m.id,m.name])]))}${L('Срок',kInput('wdue_'+r.id,r.dueBy))}${L('Чек-лист, по строке',FTA('wchk_'+r.id,'',{v:CHECKS[r.cat]||'',max:600}))}<div class="actions"><button class="btn p sm2" ${ACT('kwonew',{kind:'req',id:r.id})}>Назначить</button></div></div>
    ${wos.map(w=>`<div class="sel-row"><span class="s">№${esc(w.num)} ${esc(w.assigneeName||'')}</span><span class="status ${WO[w.status][1]}">${WO[w.status][0]}</span></div>`).join('')}`:''}
   <h3 class="mt">Перенос срока</h3><div class="frm"><div class="row2">${L('Новый срок',kInput('rdue_'+r.id,r.dueBy))}${L('Причина',FIN('rwhy_'+r.id,'Ждём запчасть',{max:120}))}</div><div class="actions"><button class="btn s2 sm2" ${ACT('kresched',{id:r.id})}>Перенести</button></div></div>
   ${r.resp==='apt'?`<h3 class="mt">Платная работа по желанию</h3>${ups.length?ups.map(u=>`<p class="s">${esc(u.title)} · ${money(u.price)} · <b>${{sent:'отправлено',accepted:'согласовано',declined:'отказ',cancelled:'отменено',done:'выполнено'}[u.status]||u.status}</b></p>`).join(''):''}
    <div class="frm">${(zk().prices||[]).length?L('Из прайса',FSEL('uprice',[['','Своя услуга'],...zk().prices.map((p,i)=>[String(i),p.t+' · '+money(p.price)])])):''}
     ${F.uprice?'':`<div class="row2">${L('Услуга',FIN('ut','Замена подводки смесителя',{max:80}))}${L('Цена, ₸',FIN('up','',{mode:'numeric',max:8}))}</div>`}
     ${L('Мастер',FSEL('um',[['','Выберите'],...staffList().map(m=>[m.id,m.name])]))}<div class="actions"><button class="btn s2 sm2" ${ACT('kupsend',{id:r.id})}>Отправить жителю</button></div></div>`:''}
   <h3 class="mt">Закрыть</h3><div class="frm"><div class="row2">${L('Причина отклонения',FSEL('rjw',[['Не по адресу','Не по адресу'],['Вне ответственности КСК','Вне ответственности КСК'],['Дубль','Дубль'],['Другое','Другое']]))}${L('Пояснение жителю',FIN('rjt','',{max:200}))}</div>
    <div class="actions"><button class="btn d sm2" ${ACT('kreject',{id:r.id})}>Отклонить</button>${!wos.length?`<button class="btn s2 sm2" ${ACT('kdone',{id:r.id})}>Отметить выполненным</button>`:''}</div></div>`}</div></div>`}
const kRq=id=>kItems('reqs').find(x=>x.id===id);
const kUpd=(id,body,ev,msg)=>{const r=kRq(id);return W(()=>zdoc('reqs',id).update({...body,events:[...(r.events||[]),...(ev?[kev(ev)]:[])]}),msg)};
A.kaccept=el=>kUpd(el.dataset.id,{status:'accepted',acceptedAt:now()},'Принято диспетчером','Принято');
A.kresp=el=>{const v=F.kresp;if(!v){toast('Выберите ответственность','err');return}kUpd(el.dataset.id,{resp:v,respNote:fv('krn_'+el.dataset.id)},v==='common'?'Ответственность: общее имущество':'Ответственность: работа внутри квартиры. '+fv('krn_'+el.dataset.id),'Сохранено')};
A.kresched=el=>{const r=kRq(el.dataset.id);const to=kTs('rdue_'+r.id);const why=fv('rwhy_'+r.id);if(!to||!why){toast('Новый срок и причина обязательны','err');return}if(to===r.dueBy){toast('Выберите новый срок','err');return}
  kUpd(r.id,{dueBy:to,reschedules:[...(r.reschedules||[]),{from:r.dueBy,to,reason:why,at:now(),by:C.uid}]},`Срок перенесён на ${kDue(to)}: ${why}`,'Срок перенесён, житель увидит причину')};
A.kreject=el=>{const why=(F.rjw||'Не по адресу')+(fv('rjt')?': '+fv('rjt'):'');kUpd(el.dataset.id,{status:'rejected',rejectReason:why,closedAt:now()},'Отклонено: '+why,'Обращение отклонено')};
A.kdone=el=>kUpd(el.dataset.id,{status:'done',doneAt:now()},'Работа выполнена, проверьте результат','Житель получит просьбу подтвердить');
A.klink=el=>{const i=incOf(el.dataset.inc);kUpd(el.dataset.id,{incident:i.id,status:'work'},`Привязано к общей проблеме: инцидент №${i.num}`,'Привязано к инциденту')};
A.kunlink=el=>kUpd(el.dataset.id,{incident:null},'Отвязано от инцидента, обращение снова отдельное','Отвязано');
A.kmkinc=async el=>{const r=kRq(el.dataset.id);const twins=kItems('reqs').filter(x=>!x.incident&&!RQ_FINAL.includes(rqStatus(x))&&x.place===r.place&&x.cat===r.cat&&String(x.entrance)===String(r.entrance));
  const c=kcat(r.cat);const ref=await W(()=>col('incidents').add({num:nextNum('incidents',100),title:`${c.name}: ${KPLACE[r.place]||''}${r.entrance?', '+r.entrance+' подъезд':''}`,place:r.place,house:r.house||'',entrance:r.entrance||'',cat:r.cat,emergency:c.emerg,zones:`${r.entrance?r.entrance+' подъезд, ':''}${(KPLACE[r.place]||'').toLowerCase()}`,nextUpdate:now()+2*3600000,updates:[],status:'open',at:now()}));
  if(!ref)return;for(const x of twins)await zdoc('reqs',x.id).update({incident:ref.id,status:x.status==='new'?'accepted':x.status,acceptedAt:x.acceptedAt||now(),events:[...(x.events||[]),kev('Объединено в общую проблему дома')]});
  toast(`Создан инцидент, привязано обращений: ${twins.length}`);F={};OSEC='kinc';F.kincid=ref.id;R()};
A.kwonew=async el=>{const kind=el.dataset.kind,id=el.dataset.id;const ass=F.wass;if(!ass){toast('Выберите исполнителя','err');return}const m=mem(ass);
  const src=kind==='req'?kRq(id):incOf(id);const due=kTs('wdue_'+id)||src.dueBy||now()+86400000;
  const ok=await W(async()=>{await col('wos').add({num:nextNum('wos',100),kind,ref:id,title:fv('wtitle')||(kind==='req'?src.text.slice(0,60):src.title),assignee:ass,assigneeName:m?.name||'',dueBy:due,
     checklist:fv('wchk_'+id).split('\n').map(t=>t.trim()).filter(Boolean).map(t=>({t,d:false})),status:'assigned',photos:[],house:src.house||'',entrance:src.entrance||'',apt:kind==='req'?src.apt||'':'',place:src.place,at:now()});
    if(kind==='req')await zdoc('reqs',id).update({status:'work',acceptedAt:src.acceptedAt||now(),events:[...(src.events||[]),kev(`Назначен исполнитель: ${m?.name||''}`)]})},'Наряд назначен');
  if(ok){['wass','wdue_'+id,'wchk_'+id,'wtitle'].forEach(k=>delete F[k]);R()}};
A.kupsend=async el=>{const r=kRq(el.dataset.id);const p=F.uprice?zk().prices[Number(F.uprice)]:{t:fv('ut'),price:num('up'),warranty:''};if(!p.t||!p.price){toast('Название и цена обязательны','err');return}
  if(!F.um){toast('Выберите мастера','err');return}
  const ok=await W(async()=>{await col('upsell').add({req:r.id,title:p.t,price:Number(p.price),warranty:p.warranty||'',master:F.um,masterName:mem(F.um)?.name||'',slots:kSlots(),cancel:'Отмена бесплатно до начала визита.',status:'sent',extras:[],at:now()});
    await zdoc('reqs',r.id).update({events:[...(r.events||[]),kev(`Предложена платная работа по желанию: ${p.t}`)]})},'Предложение отправлено жителю');if(ok){delete F.uprice;R()}};

/* ---------- инциденты ---------- */
OS.kinc=()=>{if(F.kincid)return kIncCab(F.kincid);const list=sortAt(kItems('incidents'));
  return `<div class="flex between" style="flex-wrap:wrap;gap:10px"><h1 style="margin:0">Инциденты</h1><button class="btn s2" ${ACT('pick',{f:'kinew',v:F.kinew?'':'1'})}>Новый инцидент</button></div>
  ${F.kinew?`<div class="panel mt"><div class="frm">${L('Название',FIN('it','Не работает лифт, 2 подъезд',{max:90}))}<div class="row2">${L('Где',FSEL('ip',KPLACES.filter(p=>p[0]!=='apt')))}${L('Подъезд',FIN('ie','',{mode:'numeric',max:3}))}</div>
   <div class="row2">${L('Категория',FSEL('ic',Object.entries(KCATS).map(([k,v])=>[k,v[0]])))}${L('Затронуто',FIN('iz','2 подъезд, лифт',{max:90}))}</div><div class="actions"><button class="btn p" ${ACT('kincnew')}>Создать</button></div></div></div>`:''}
  <div class="panel mt tblw"><table class="tbl2"><thead><tr><th>№</th><th>Проблема</th><th>Обращений</th><th>Следующее обновление</th><th>Статус</th></tr></thead><tbody>
  ${list.map(i=>`<tr><td>${esc(i.num)}</td><td><button class="link s" ${ACT('pick',{f:'kincid',v:i.id})}>${esc(i.title)}</button>${i.emergency?' <span class="status bad">авария</span>':''}</td><td>${kItems('reqs').filter(r=>r.incident===i.id).length}</td><td>${i.status==='open'?(i.nextUpdate?`<span class="${now()>i.nextUpdate?'bad b':''}">${kDue(i.nextUpdate)}</span>`:'—'):'—'}</td><td><span class="status ${i.status==='open'?'wa':'ok'}">${i.status==='open'?'в работе':'решён'}</span></td></tr>`).join('')||'<tr><td colspan="5" class="s mut">Инцидентов нет</td></tr>'}</tbody></table></div>`};
A.kincnew=async()=>{const title=fv('it');if(!title){toast('Название?','err');return}const c=kcat(F.ic||'other');
  const ref=await W(()=>col('incidents').add({num:nextNum('incidents',100),title,place:F.ip||'entrance',house:'',entrance:fv('ie'),cat:F.ic||'other',emergency:c.emerg,zones:fv('iz'),nextUpdate:now()+2*3600000,updates:[],status:'open',at:now()}),'Инцидент создан');
  if(ref){F={kincid:ref.id};R()}};
function kIncCab(id){const i=incOf(id);if(!i)return '';const linked=kItems('reqs').filter(r=>r.incident===i.id);const wos=wosOf('inc',i.id);
  return `<button class="link s" ${ACT('pick',{f:'kincid',v:''})}>← Инциденты</button>
  <div class="flex between mt" style="flex-wrap:wrap;gap:10px"><h1 style="margin:0">Инцидент №${esc(i.num)} · ${esc(i.title)}</h1>${i.status==='open'?`<button class="btn p" ${ACT('kincresolve',{id:i.id})}>Проблема решена</button>`:'<span class="status ok">решён</span>'}</div>
  <div class="grid2 mt"><div class="panel" style="margin-top:0"><h3>Наряды</h3><table class="tbl2"><thead><tr><th>Работа</th><th>Исполнитель</th><th>Срок</th><th>Статус</th></tr></thead><tbody>
   ${wos.map(w=>`<tr><td>№${esc(w.num)} ${esc(w.title)}</td><td>${esc(w.assigneeName||'')}</td><td>${kDue(w.dueBy)}</td><td><span class="status ${WO[w.status][1]}">${WO[w.status][0]}</span></td></tr>`).join('')||'<tr><td colspan="4" class="s mut">Нарядов нет</td></tr>'}</tbody></table>
   ${i.status==='open'?`<div class="frm mt">${L('Работа',FIN('wtitle','Замена платы управления',{max:80}))}<div class="row2">${L('Исполнитель',FSEL('wass',[['','Выберите'],...staffList().map(m=>[m.id,m.name])]))}${L('Срок',kInput('wdue_'+i.id,now()+8*3600000))}</div>${L('Чек-лист',FTA('wchk_'+i.id,'',{v:CHECKS[i.cat]||'',max:600}))}<div class="actions"><button class="btn s2 sm2" ${ACT('kwonew',{kind:'inc',id:i.id})}>Добавить наряд</button></div></div>`:''}</div>
  <div class="panel" style="margin-top:0"><h3>Что видят жители</h3>${i.status==='open'?`<div class="frm">${L('Следующее обновление',kInput('inx_'+i.id,i.nextUpdate))}${L('Затронуто',FIN('iz_'+i.id,'',{v:i.zones||'',max:90}))}${L('Текст обновления',FTA('iupd','Например: плата заказана, замена сегодня до 18:00',{max:400}))}<div class="actions"><button class="btn p sm2" ${ACT('kincupd',{id:i.id})}>Обновить жителям</button></div></div>`:''}
   <p class="xs mut mt2">Номера квартир, контакты и переписка заявителей в публичную карточку не попадают.</p>
   <h3 class="mt">Связанные обращения · ${linked.length}</h3>${linked.map(r=>`<div class="sel-row"><span class="s">№${esc(r.num)} · ${r.apt?'кв. '+esc(r.apt):'—'} · ${r.source==='call'?'звонок':'приложение'}</span><button class="link s" ${ACT('kunlink',{id:r.id})}>Отвязать</button></div>`).join('')}
   <h3 class="mt">Обновления</h3>${sortAt(i.updates||[]).map(u=>`<p class="xs"><b>${dmy(u.at)} ${hm(u.at)}</b> ${esc(u.t)}</p>`).join('')||'<p class="xs mut">Пока не было</p>'}</div></div>`}
A.kincupd=async el=>{const i=incOf(el.dataset.id);const t=fv('iupd');const nx=kTs('inx_'+i.id);if(!t){toast('Текст обновления?','err');return}
  const ok=await W(()=>zdoc('incidents',i.id).update({updates:[...(i.updates||[]),{t,at:now(),by:C.uid}],nextUpdate:nx||i.nextUpdate,zones:fv('iz_'+i.id)||i.zones}),'Жители получили обновление');if(ok){delete F.iupd;delete F['inx_'+i.id];R()}};
A.kincresolve=async el=>{const i=incOf(el.dataset.id);if(!confirm('Отметить проблему решённой? Все связанные обращения перейдут в «Выполнено, проверьте».'))return;await kResolveInc(i)};
async function kResolveInc(i){await W(async()=>{await zdoc('incidents',i.id).update({status:'resolved',resolvedAt:now(),updates:[...(i.updates||[]),{t:'Проблема решена',at:now(),by:C.uid}]});
  for(const r of kItems('reqs').filter(x=>x.incident===i.id&&!RQ_FINAL.includes(rqStatus(x))&&x.status!=='done'))await zdoc('reqs',r.id).update({status:'done',doneAt:now(),events:[...(r.events||[]),kev('Общая проблема решена, проверьте у себя')]})},'Инцидент закрыт, жители получат просьбу подтвердить')}

/* ---------- наряды и план ---------- */
OS.kwo=()=>{const st=F.kwst||'open';const list=sortAt(kItems('wos').filter(w=>st==='open'?!['done','cancelled'].includes(w.status):w.status===st),'dueBy').reverse();
  return `<h1>Наряды и плановые работы</h1>${SEGF('kwst',[['open','Открытые'],['done','Выполненные'],['cancelled','Отменённые']],{def:'open'})}
  <div class="panel mt tblw"><table class="tbl2"><thead><tr><th>№</th><th>Работа</th><th>Тип</th><th>Исполнитель</th><th>Срок</th><th>Статус</th></tr></thead><tbody>
  ${list.map(w=>`<tr><td>${esc(w.num)}</td><td>${esc(w.title)}${w.reason?`<div class="xs mut">${esc(w.reason)}</div>`:''}</td><td>${{req:'обращение',inc:'инцидент',plan:'плановая',paid:'платная'}[w.kind]}</td><td>${esc(w.assigneeName||'')}</td><td class="${!['done','cancelled'].includes(w.status)&&now()>w.dueBy?'bad b':''}">${kDue(w.dueBy)}</td><td><span class="status ${WO[w.status][1]}">${WO[w.status][0]}</span></td></tr>`).join('')||'<tr><td colspan="6" class="s mut">Пусто</td></tr>'}</tbody></table></div>
  <div class="panel"><h3>Плановая работа</h3><div class="frm">${L('Что сделать',FIN('wtitle','Осмотр насосной',{max:80}))}<div class="row2">${L('Исполнитель',FSEL('wass',[['','Выберите'],...staffList().map(m=>[m.id,m.name])]))}${L('Когда',kInput('wdue',now()+86400000))}</div>
   <div class="row2">${L('Повтор',FSEL('wrep',[['','Не повторять'],['7','Каждую неделю'],['30','Каждый месяц']]))}${L('Дом',FIN('whouse','',{max:10}))}</div>${L('Чек-лист, по строке',FTA('wchk','',{max:600}))}<div class="actions"><button class="btn p" ${ACT('kplan')}>Запланировать</button></div></div></div>`};
A.kplan=async()=>{const t=fv('wtitle');if(!t||!F.wass){toast('Название и исполнитель обязательны','err');return}
  const ok=await W(()=>col('wos').add({num:nextNum('wos',100),kind:'plan',ref:null,title:t,assignee:F.wass,assigneeName:mem(F.wass)?.name||'',dueBy:kTs('wdue')||now()+86400000,repeat:Number(F.wrep||0),
    checklist:fv('wchk').split('\n').map(x=>x.trim()).filter(Boolean).map(x=>({t:x,d:false})),status:'assigned',photos:[],house:fv('whouse'),place:'entrance',at:now()}),'Запланировано');if(ok){F={};R()}};

/* ---------- сотрудники, доступы, цены, сроки ---------- */
OS.kstaff=()=>{const codes=[['staff','Сотрудник: сантехник, электрик, уборщик'],['disp','Диспетчер'],['acc','Бухгалтер']];const res=D.members.filter(m=>!['staff','disp','acc','guard','supplier'].includes(m.role)&&m.verified);
  return `<h1>Сотрудники и доступы</h1><div class="panel"><h3>Служебные коды</h3><p class="xs mut">Человек открывает приложение, выбирает ЖК и на экране адреса нажимает «Служебный вход». Новый код отменяет старый.</p>
  ${codes.map(([r,l])=>`<div class="sel-row"><span class="s">${l}: <b style="letter-spacing:.12em">${esc(staffCodeOf(r)||'не выпущен')}</b></span><button class="btn s2 sm2" ${ACT('kcode',{v:r})}>${staffCodeOf(r)?'Новый код':'Выпустить'}</button></div>`).join('')}</div>
  <div class="panel"><h3>Команда</h3>${D.members.filter(m=>['staff','disp','acc'].includes(m.role)).map(m=>`<div class="sel-row"><span class="s">${esc(m.name)} · ${{staff:'сотрудник',disp:'диспетчер',acc:'бухгалтер'}[m.role]}</span><button class="link s" ${ACT('krevoke',{id:m.id})}>Отозвать доступ</button></div>`).join('')||'<p class="s mut">Пока никого.</p>'}</div>
  <div class="panel"><h3>Право на лицевой счёт и голос</h3><p class="xs mut">Отмечайте после сверки с реестром собственников.</p><div class="tblw"><table class="tbl2"><thead><tr><th>Житель</th><th>Квартира</th><th>Лицевой счёт</th><th>Право голоса</th></tr></thead><tbody>
  ${res.map(m=>`<tr><td>${esc(m.name)}</td><td>${m.house?'д. '+esc(m.house)+', ':''}кв. ${esc(m.apt)}</td><td>${CHK(m.owner,ACT('kflag',{id:m.id,f:'owner'}))}</td><td>${CHK(m.voter,ACT('kflag',{id:m.id,f:'voter'}))}</td></tr>`).join('')}</tbody></table></div></div>`};
A.kcode=async el=>{if(await makeStaffCode(el.dataset.v))toast('Код выпущен')};
A.krevoke=async el=>{if(!confirm('Отозвать доступ?'))return;await W(()=>zdoc('members',el.dataset.id).delete(),'Доступ отозван')};
A.kflag=async el=>{const m=mem(el.dataset.id);await W(()=>zdoc('members',m.id).update({[el.dataset.f]:!m[el.dataset.f]}))};
OS.kprices=()=>{const p=zk().prices||[];if(F.init!==9){F.init=9;F.kpl=p.map(x=>[x.t,x.price,x.warranty].filter((v,i)=>i<2||v).join(' | ')).join('\n')}
  return `<h1>Услуги и цены</h1><p class="sub">Прайс для предложений жителю после диагностики. По строке: услуга | цена | гарантия.</p><div class="panel"><div class="frm">${FTA('kpl','Замена подводки смесителя | 6000 | 6 месяцев',{max:4000})}<div class="actions"><button class="btn p" ${ACT('kpricesave')}>Сохранить</button></div></div></div>`};
A.kpricesave=async()=>{const prices=String(F.kpl||'').split('\n').map(l=>l.split('|').map(s=>s.trim())).filter(x=>x[0]&&Number(String(x[1]||'').replace(/\D/g,''))).map(([t,p,w])=>({t,price:Number(String(p).replace(/\D/g,'')),warranty:w||''}));
  await W(()=>C.db.doc('zk/'+ZID).update({prices}),'Прайс сохранён')};
OS.ksla=()=>{const z=zk();return `<h1>Сроки и настройки</h1><div class="panel"><h3>Сроки по категориям, часов</h3><div class="tblw"><table class="tbl2"><thead><tr><th>Категория</th><th>Реакция</th><th>Решение</th></tr></thead><tbody>
  ${Object.keys(KCATS).map(k=>{const c=kcat(k);return `<tr><td>${esc(c.name)}${c.emerg?' <span class="status bad">авария</span>':''}</td><td>${FIN('sr_'+k,'',{v:String(c.react),mode:'numeric',max:4})}</td><td>${FIN('ss_'+k,'',{v:String(c.resolve),mode:'numeric',max:4})}</td></tr>`}).join('')}</tbody></table></div>
  <div class="frm mt"><div class="row2">${L('Телефон диспетчерской',FIN('dphone','',{v:z.dispPhone||'',max:20}))}${L('Порог расхода, для которого нужно основание, ₸',FIN('ethr','',{v:String(z.expThreshold||100000),mode:'numeric',max:9}))}</div>
  ${L('Реквизиты для оплаты взносов',FTA('kpay','',{v:z.payInfo||'',max:600}))}<div class="actions"><button class="btn p" ${ACT('kslasave')}>Сохранить</button></div></div></div>`};
A.kslasave=async()=>{const sla={};Object.keys(KCATS).forEach(k=>{const r=num('sr_'+k),s=num('ss_'+k);if(r&&s)sla[k]={react:r,resolve:s}});
  await W(()=>C.db.doc('zk/'+ZID).update({sla,dispPhone:fv('dphone'),expThreshold:num('ethr')||100000,payInfo:fv('kpay')}),'Сохранено')};

/* ---------- начисления ---------- */
function kParse(text,cols){const rows=[],bad=[];String(text||'').split(/\r?\n/).forEach((line,i)=>{if(!line.trim())return;const c=line.split(/[;\t]/).map(s=>s.trim());if(i===0&&/[а-яa-z]/i.test(c[cols.numIdx]||'')&&!/\d/.test(c[cols.numIdx]||''))return;const r=cols.map(c);if(r)rows.push(r);else bad.push(i+1)});return{rows,bad}}
OS.kcharges=()=>{const pers=[...new Set(kItems('charges').map(c=>c.period))].sort().reverse();const per=F.cper||pers[0];const list=kItems('charges').filter(c=>c.period===per);
  return `<h1>Начисления</h1><div class="panel"><h3>Импорт начислений</h3><p class="xs mut">По строке: <b>Период (ГГГГ-ММ); Дом; Квартира; Статья; Сумма</b>. Можно вставить из Excel. Повторная загрузка того же файла ничего не удвоит.</p>
  <div class="frm mt2">${FTA('cimp','2026-11;2;34;Содержание дома;12500',{max:400000})}<div class="actions"><button class="btn s2" ${ACT('kfile',{f:'cimp'})}>Выбрать файл</button><button class="btn p" ${ACT('kchimp')}>Проверить и загрузить</button></div></div>${F.cres?`<p class="s mt2">${F.cres}</p>`:''}</div>
  ${pers.length?`<div class="panel"><div class="flex between"><h3 style="margin:0">Период</h3>${FSEL('cper',pers.map(p=>[p,p]))}</div><div class="tblw mt2"><table class="tbl2"><thead><tr><th>Квартира</th><th>Начислено</th><th>Оплачено всего</th><th>Остаток</th></tr></thead><tbody>
  ${list.map(c=>{const a=acctOf(c.key);const due=c.items.reduce((s,i)=>s+Number(i.sum),0)+(c.corrections||[]).reduce((s,i)=>s+Number(i.sum),0);return `<tr><td>${c.house?'д. '+esc(c.house)+', ':''}кв. ${esc(c.apt)}</td><td>${money(due)}</td><td>${money(a.paid)}</td><td class="${a.bal>0?'bad b':''}">${money(a.bal)}</td></tr>`}).join('')}</tbody></table></div></div>`:''}`};
A.kfile=el=>{const inp=document.createElement('input');inp.type='file';inp.accept='.csv,.txt,text/csv,text/plain';inp.onchange=()=>{const f=inp.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{F[el.dataset.f]=String(rd.result);R()};rd.readAsText(f,'utf-8')};inp.click()};
A.kchimp=async()=>{const lines=String(F.cimp||'').split(/\r?\n/).filter(l=>l.trim());const groups={},bad=[];
  lines.forEach((l,i)=>{const c=l.split(/[;\t]/).map(s=>s.trim());if(i===0&&/период/i.test(c[0]))return;const sum=Number(String(c[4]||'').replace(/\s/g,'').replace(',','.'));
    if(!/^\d{4}-\d{2}$/.test(c[0]||'')||!c[2]||!c[3]||!isFinite(sum)){bad.push(i+1);return}const key=aptKey(c[1],c[2]);const id=c[0]+'_'+key;(groups[id]=groups[id]||{period:c[0],house:c[1]||'',apt:c[2],key,items:[]}).items.push({t:c[3],sum})});
  let added=0,same=0,changed=0;for(const [id,g] of Object.entries(groups)){const ex=kItems('charges').find(x=>x.id===id);
    if(ex&&JSON.stringify(ex.items)===JSON.stringify(g.items)){same++;continue}
    try{await zdoc('charges',id).set({...g,corrections:ex?.corrections||[],at:now(),by:C.uid});ex?changed++:added++}catch(e){bad.push('запись '+id)}}
  F.cres=`Новых квартир: ${added}. Изменено: ${changed}. Без изменений: ${same}.${bad.length?' Ошибки в строках: '+bad.slice(0,20).join(', ')+' — проверьте период, квартиру и сумму.':''}`;if(added||changed)F.cimp='';R()};

/* ---------- сверка ---------- */
function kMatch(purpose){const p=String(purpose||'').toLowerCase();const a=p.match(/кв\.?\s*(\d+[а-яa-z]?)/i);const h=p.match(/(?:д\.|дом)\s*(\d+[а-яa-z]?)/i)||p.match(/\bд(\d+[а-яa-z]?)\b/i);
  if(!a)return null;const keys=[...new Set(kItems('charges').filter(c=>String(c.apt).toLowerCase()===a[1]&&(!h||String(c.house).toLowerCase()===h[1])).map(c=>c.key))];return keys.length===1?keys[0]:null}
OS.krecon=()=>{const tab=F.rtab||'unknown';const unk=sortAt(kItems('bank').filter(b=>b.status==='unknown'),'date');const rc=kItems('receipts').filter(x=>x.status==='review');const ds=kItems('disputes').filter(x=>x.status==='open');
  const per=[...new Set(kItems('charges').map(c=>c.period))].sort().reverse()[0];const partial=per?kItems('charges').filter(c=>c.period===per).map(c=>({c,a:acctOf(c.key)})).filter(x=>x.a.paid>0&&x.a.bal>0):[];
  const matched=kItems('bank').filter(b=>b.status==='matched');
  return `<div class="flex between" style="flex-wrap:wrap;gap:10px"><h1 style="margin:0">Сверка оплат</h1><button class="btn s2" ${ACT('kexport')}>Выгрузить для учётной системы</button></div>
  <div class="panel"><h3>Банковская выписка</h3><p class="xs mut">По строке: <b>Дата; Сумма; Назначение платежа; Плательщик</b>. Повторные операции пропускаются.</p><div class="frm mt2">${FTA('bimp','2026-11-14;12500;кв 34 д2 ноябрь;Аманов А.',{max:400000})}<div class="actions"><button class="btn s2" ${ACT('kfile',{f:'bimp'})}>Выбрать файл</button><button class="btn p" ${ACT('kbankimp')}>Загрузить выписку</button></div></div>${F.bres?`<p class="s mt2">${F.bres}</p>`:''}</div>
  <div class="mt">${SEGF('rtab',[['unknown',`Неопознанные · ${unk.length}`],['partial',`Частичные · ${partial.length}`],['rc',`Квитанции · ${rc.length}`],['ds',`Споры · ${ds.length}`],['ok',`Сопоставлено · ${matched.length}`]],{def:'unknown'})}</div>
  <div class="panel mt2 tblw">${tab==='unknown'?(unk.length?`<table class="tbl2"><thead><tr><th>Дата</th><th>Назначение</th><th>Сумма</th><th>Квартира</th><th></th></tr></thead><tbody>${unk.map(b=>`<tr><td>${fmtD(b.date)}</td><td>«${esc(b.purpose)}»<div class="xs mut">${esc(b.payer||'')}</div></td><td>${money(b.sum)}</td><td>${FIN('bk_'+b.id,'дом-кв, напр. 2-34',{max:12})}</td><td><button class="btn s2 sm2" ${ACT('kbind',{id:b.id})}>Привязать</button></td></tr>`).join('')}</tbody></table>`:'<p class="s mut">Неразобранных платежей нет.</p>')
   :tab==='partial'?(partial.length?`<table class="tbl2"><thead><tr><th>Квартира</th><th>Оплачено</th><th>Остаток</th></tr></thead><tbody>${partial.map(x=>`<tr><td>${x.c.house?'д. '+esc(x.c.house)+', ':''}кв. ${esc(x.c.apt)}</td><td>${money(x.a.paid)}</td><td class="bad b">${money(x.a.bal)}</td></tr>`).join('')}</tbody></table>`:'<p class="s mut">Частичных оплат нет.</p>')
   :tab==='rc'?(rc.length?rc.map(x=>`<div class="sel-row" style="flex-wrap:wrap;gap:8px"><span class="s">${x.house?'д. '+esc(x.house)+', ':''}кв. ${esc(x.apt)} · ${fmtD(x.date)} · <b>${money(x.sum)}</b> · <a href="${blob(x.photo)}" target="_blank" rel="noopener">фото</a></span><span class="flex" style="gap:6px">${FIN('rr_'+x.id,'Причина отказа',{max:120})}<button class="btn s2 sm2" ${ACT('krcdec',{id:x.id,v:'rejected'})}>Отклонить</button><button class="btn p sm2" ${ACT('krcdec',{id:x.id,v:'accepted'})}>Принять</button></span></div>`).join(''):'<p class="s mut">Квитанций на проверке нет.</p>')
   :tab==='ds'?(ds.length?ds.map(x=>`<div class="card f mt2"><b class="s">${x.house?'д. '+esc(x.house)+', ':''}кв. ${esc(x.apt)} · ${fmtD(x.period)} · ${esc(x.item)}</b><p class="s mt2">${esc(x.text)}</p><div class="frm mt2"><div class="row2">${L('Ответ жителю',FIN('da_'+x.id,'',{max:300}))}${L('Корректировка, ₸ (минус — уменьшить)',FIN('dc_'+x.id,'',{max:9}))}</div><div class="actions"><button class="btn p sm2" ${ACT('kdisans',{id:x.id})}>Ответить</button></div></div></div>`).join(''):'<p class="s mut">Открытых споров нет.</p>')
   :`<table class="tbl2"><thead><tr><th>Дата</th><th>Квартира</th><th>Сумма</th><th>Источник</th></tr></thead><tbody>${sortAt(matched,'date').slice(0,100).map(b=>`<tr><td>${fmtD(b.date)}</td><td>${esc(b.key)}</td><td>${money(b.sum)}</td><td>${b.source==='receipt'?'квитанция':b.boundBy?'привязано вручную':'автоматически'}</td></tr>`).join('')}</tbody></table>`}</div>
  <p class="xs mut">Каждая привязка, решение по квитанции и корректировка сохраняют автора, время и основание.</p>`};
A.kbankimp=async()=>{const lines=String(F.bimp||'').split(/\r?\n/).filter(l=>l.trim());let add=0,dup=0,auto=0;const bad=[];const seen=new Set(kItems('bank').map(b=>b.id));
  for(const [i,l] of lines.entries()){const c=l.split(/[;\t]/).map(s=>s.trim());if(i===0&&/дата/i.test(c[0]))continue;const sum=Number(String(c[1]||'').replace(/\s/g,'').replace(',','.'));
    if(!/^\d{4}-\d{2}-\d{2}$/.test(c[0]||'')||!isFinite(sum)||!sum){bad.push(i+1);continue}
    const id='b'+(await sha([c[0],sum,c[2]||'',c[3]||''].join('|'))).slice(0,24);if(seen.has(id)){dup++;continue}seen.add(id);
    const key=kMatch(c[2]);if(key)auto++;try{await zdoc('bank',id).set({date:c[0],sum,purpose:c[2]||'',payer:c[3]||'',key:key||null,status:key?'matched':'unknown',at:now(),by:C.uid});add++}catch(e){bad.push(i+1)}}
  F.bres=`Новых операций: ${add}, из них сопоставлено автоматически: ${auto}. Повторы пропущены: ${dup}.${bad.length?' Ошибки в строках: '+bad.slice(0,20).join(', '):''}`;if(add)F.bimp='';R()};
A.kbind=async el=>{const v=fv('bk_'+el.dataset.id);const [h,a]=v.includes('-')?v.split('-'):['',v];const key=aptKey(h,a);if(!kItems('charges').some(c=>c.key===key)){toast('Нет начислений для '+v,'err');return}
  await W(()=>zdoc('bank',el.dataset.id).update({key,status:'matched',boundBy:C.uid,boundAt:now()}),'Платёж привязан')};
A.krcdec=async el=>{const x=kItems('receipts').find(y=>y.id===el.dataset.id);const v=el.dataset.v;const why=fv('rr_'+x.id);if(v==='rejected'&&!why){toast('Укажите причину отказа','err');return}
  await W(async()=>{if(v==='accepted')await zdoc('bank','rc_'+x.id).set({date:x.date,sum:x.sum,purpose:'Квитанция жителя',payer:'',key:x.key,status:'matched',source:'receipt',at:now(),by:C.uid});
    await zdoc('receipts',x.id).update({status:v,reason:why||'',decAt:now(),decBy:C.uid})},v==='accepted'?'Оплата учтена':'Житель увидит причину')};
A.kdisans=async el=>{const x=kItems('disputes').find(y=>y.id===el.dataset.id);const ans=fv('da_'+x.id);const corr=Number(String(F['dc_'+x.id]||'').replace(/\s/g,''))||0;if(!ans){toast('Напишите ответ','err');return}
  await W(async()=>{if(corr){const id=x.period+'_'+x.key;const ch=kItems('charges').find(c=>c.id===id);if(ch)await zdoc('charges',id).update({corrections:[...(ch.corrections||[]),{t:x.item,sum:corr,reason:'по обращению жителя: '+ans,by:C.uid,at:now()}]})}
    await zdoc('disputes',x.id).update({status:'answered',answer:ans,corr:corr||null,ansAt:now(),ansBy:C.uid})},'Ответ отправлен')};
A.kexport=()=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';saveFile('oplaty-sverka.csv','\ufeff'+['Дата;Лицевой счёт;Сумма;Назначение;Источник',...sortAt(kItems('bank').filter(b=>b.status==='matched'),'date').map(b=>[b.date,b.key,b.sum,b.purpose,b.source||'выписка'].map(q).join(';'))].join('\n'))};

/* ---------- должники ---------- */
OS.kdebt=()=>{const keys=[...new Set(kItems('charges').map(c=>c.key))];const debts=keys.map(k=>({k,a:acctOf(k),c:kItems('charges').find(c=>c.key===k)})).filter(x=>x.a.bal>0).sort((a,b)=>b.a.bal-a.a.bal);
  return `<h1>Должники</h1><p class="sub">Список видят только сотрудники КСК. Напоминание приходит владельцу счёта не чаще раза в 7 дней.</p><div class="panel tblw"><table class="tbl2"><thead><tr><th>Квартира</th><th>Долг</th><th>Последнее напоминание</th><th></th></tr></thead><tbody>
  ${debts.map(d=>{const last=sortAt(kItems('dunning').filter(x=>x.key===d.k))[0];const can=!last||now()-last.at>7*86400000;return `<tr><td>${d.c.house?'д. '+esc(d.c.house)+', ':''}кв. ${esc(d.c.apt)}</td><td class="bad b">${money(d.a.bal)}</td><td>${last?dmy(last.at):'—'}</td><td>${can?`<button class="btn s2 sm2" ${ACT('kdun',{k:d.k})}>Напомнить</button>`:'<span class="xs mut">можно позже</span>'}</td></tr>`}).join('')||'<tr><td colspan="4" class="s mut">Должников нет</td></tr>'}</tbody></table></div>`};
A.kdun=async el=>{await W(()=>col('dunning').add({key:el.dataset.k,at:now(),by:C.uid}),'Напоминание отправлено')};

/* ---------- расходы дома ---------- */
async function pickDoc(){if(!C.assets){toast('Загрузка файлов недоступна','err');return null}return new Promise(res=>{const inp=document.createElement('input');inp.type='file';inp.accept='application/pdf,image/*';inp.onchange=async()=>{const f=inp.files[0];if(!f)return res(null);try{const r=await C.assets.upload(f,{type:f.type||'application/pdf'});res(r.id)}catch(e){toast('Файл не загрузился','err');res(null)}};inp.click()})}
A.kdoc=async el=>{const id=await pickDoc();if(id){F[el.dataset.f]=id;R()}};
OS.kexp=()=>{const pers=[...new Set([dateIn(now()).slice(0,7),...kItems('expenses').map(e=>e.period)])].sort().reverse();const per=F.xper||pers[0];const list=kItems('expenses').filter(e=>e.period===per);const thr=zk().expThreshold||100000;
  const ed=F.xid?kItems('expenses').find(e=>e.id===F.xid):null;if(ed&&F.xinit!==ed.id){F.xinit=ed.id;F.xt=ed.title;F.xp=String(ed.plan||'');F.xf=String(ed.fact||'');F.xb=ed.basis?.type||'';F.xr=ed.basis?.ref||'';F.xfile=ed.basis?.file||'';F.xn=ed.note||''}
  const refs=F.xb==='wo'?kItems('wos').filter(w=>w.status==='done').map(w=>[w.id,'Наряд '+w.num+': '+w.title]):F.xb==='exec'?kItems('execs').map(e=>[e.id,'Решение: '+e.title]):[];
  return `<div class="flex between" style="flex-wrap:wrap;gap:10px"><h1 style="margin:0">Расходы дома</h1>${FSEL('xper',pers.map(p=>[p,p]))}</div>
  <div class="panel tblw"><table class="tbl2"><thead><tr><th>Расход</th><th>План</th><th>Факт</th><th>Основание</th><th>Опубликован</th><th></th></tr></thead><tbody>
  ${list.map(e=>`<tr><td>${esc(e.title)}${e.note?`<div class="xs mut">${esc(e.note)}</div>`:''}</td><td>${money(e.plan)}</td><td>${money(e.fact)}</td><td>${e.basis?.label?esc(e.basis.label):Number(e.fact)>=thr?'<span class="bad b">нужно основание</span>':'—'}</td><td>${CHK(e.published,ACT('kexppub',{id:e.id}))}</td><td><button class="link s" ${ACT('pick',{f:'xid',v:e.id})}>Изменить</button></td></tr>`).join('')||'<tr><td colspan="6" class="s mut">Расходов за период нет</td></tr>'}</tbody></table></div>
  <div class="panel"><h3>${ed?'Изменить расход':'Новый расход за '+per}</h3><div class="frm">${L('Название',FIN('xt','Замена платы лифта',{max:90}))}<div class="row2">${L('План, ₸',FIN('xp','',{mode:'numeric',max:10}))}${L('Факт, ₸',FIN('xf','',{mode:'numeric',max:10}))}</div>
   <div class="row2">${L('Основание',FSEL('xb',[['','Нет'],['wo','Наряд'],['exec','Решение собрания'],['contract','Договор'],['act','Акт']]))}${refs.length?L('Ссылка',FSEL('xr',[['','Выберите'],...refs])):L('Документ',`<button class="btn s2 sm2" ${ACT('kdoc',{f:'xfile'})}>${F.xfile?'Файл загружен':'Загрузить файл'}</button>`)}</div>
   ${L('Пояснение к отклонению от плана',FIN('xn','',{max:200}))}<div class="actions"><button class="btn p" ${ACT('kexpsave')}>${ed?'Сохранить':'Добавить'}</button>${ed?`<button class="btn s2" ${ACT('pick',{f:'xid',v:''})}>Отмена</button>`:''}</div></div>
   <p class="xs mut mt2">Расход от ${money(thr)} нельзя опубликовать без основания. Порог меняется в «Сроки и настройки».</p></div>`};
A.kexpsave=async()=>{const title=fv('xt');if(!title){toast('Название?','err');return}const per=F.xper||dateIn(now()).slice(0,7);
  const b=F.xb?{type:F.xb,ref:F.xr||null,file:F.xfile||null,label:F.xb==='wo'?'Наряд '+(kItems('wos').find(w=>w.id===F.xr)?.num||''):F.xb==='exec'?'Решение собрания':F.xb==='contract'?'Договор':'Акт'}:null;
  const body={period:per,title,plan:num('xp')||0,fact:num('xf')||0,basis:b,note:fv('xn')};
  const ok=await W(()=>F.xid?zdoc('expenses',F.xid).update(body):col('expenses').add({...body,published:false,at:now()}),'Сохранено');if(ok){const p=F.xper;F={xper:p};R()}};
A.kexppub=async el=>{const e=kItems('expenses').find(x=>x.id===el.dataset.id);const thr=zk().expThreshold||100000;if(!e.published&&Number(e.fact)>=thr&&!e.basis?.label){toast('Добавьте основание: наряд, решение, договор или акт','err');return}
  await W(()=>zdoc('expenses',e.id).update({published:!e.published}),e.published?'Снято с публикации':'Опубликовано жителям')};

/* ---------- предложения и решения ---------- */
OS.kprops=()=>{const ps=sortAt(kItems('props'));const ex=F.exid?kItems('execs').find(e=>e.id===F.exid):null;
  return `<h1>Предложения и решения</h1>
  <div class="panel"><h3>Предложения жителей</h3>${ps.map(p=>`<div class="card f mt2"><div class="flex between"><b class="s">${esc(p.title)}</b><span class="status ${PROPST[p.status][1]}">${PROPST[p.status][0]} · ${(p.support||[]).length}</span></div><p class="xs mt2">${esc(p.text||'')}</p>
    ${['open','answered'].includes(p.status)?`<div class="frm mt2"><div class="row2">${L('Ответ',FIN('pa_'+p.id,'',{v:p.answer||'',max:300}))}${L('Оценка стоимости, ₸',FIN('pe_'+p.id,'',{v:String(p.estimate||''),mode:'numeric',max:10}))}</div>
     ${L('Варианты для опроса, по строке',FTA('po_'+p.id,'Да, ставим\nНет, не сейчас',{max:300}))}<div class="actions"><button class="btn s2 sm2" ${ACT('kpropans',{id:p.id})}>Ответить</button><button class="btn p sm2" ${ACT('kproppoll',{id:p.id})}>Запустить опрос</button><button class="btn d sm2" ${ACT('kproprej',{id:p.id})}>Отклонить</button></div></div>`:''}</div>`).join('')||'<p class="s mut">Предложений пока нет.</p>'}</div>
  <div class="panel"><h3>${ex?'Исполнение: '+esc(ex.title):'Карточка исполнения из протокола собрания'}</h3>${ex?kExecEdit(ex):`<div class="frm">${L('Решение',FIN('et','Освещение у 2 подъезда',{max:90}))}<div class="row2">${L('Ответственный',FIN('eo','Председатель КСК',{max:60}))}${L('Утверждённый бюджет, ₸',FIN('eb','',{mode:'numeric',max:10}))}</div>
   <div class="row2">${L('Срок',`<input class="inp" type="date" data-f="ed" value="${esc(F.ed||'')}">`)}${L('Протокол',`<button class="btn s2 sm2" ${ACT('kdoc',{f:'eprot'})}>${F.eprot?'Протокол загружен':'Загрузить протокол'}</button>`)}</div>
   ${L('Этапы, по строке',FTA('es','Договор с подрядчиком\nМонтаж\nПриёмка советом дома',{max:600}))}<div class="actions"><button class="btn p" ${ACT('kexecnew')}>Создать карточку</button></div></div>`}
   ${kItems('execs').length?`<h3 class="mt">Все решения</h3>${sortAt(kItems('execs')).map(e=>`<div class="sel-row"><button class="link s" ${ACT('pick',{f:'exid',v:e.id})}>${esc(e.title)}</button><span class="status ${e.status==='accepted'?'ok':'wa'}">${e.status==='accepted'?'принято':'в работе'}</span></div>`).join('')}`:''}</div>`};
A.kpropans=async el=>{await W(()=>zdoc('props',el.dataset.id).update({status:'answered',answer:fv('pa_'+el.dataset.id),estimate:num('pe_'+el.dataset.id)||null,answeredAt:now()}),'Ответ опубликован')};
A.kproprej=async el=>{const a=fv('pa_'+el.dataset.id);if(!a){toast('Напишите причину в поле ответа','err');return}await W(()=>zdoc('props',el.dataset.id).update({status:'rejected',answer:a,answeredAt:now()}),'Предложение отклонено')};
A.kproppoll=async el=>{const p=kItems('props').find(x=>x.id===el.dataset.id);const opts=fv('po_'+p.id).split('\n').map(s=>s.trim()).filter(Boolean);if(opts.length<2){toast('Нужно минимум два варианта','err');return}
  await W(async()=>{const ref=await col('posts').add({kind:'poll',title:p.title,text:p.answer||p.text||'',photos:[],author:C.uid,poll:{options:opts,endsAt:now()+7*86400000},scope:'all',status:'active',reports:[],at:now(),fromProp:p.id});
    await zdoc('props',p.id).update({status:'poll',poll:ref.id,answer:fv('pa_'+p.id)||p.answer||'',answeredAt:now()})},'Опрос запущен')};
A.kexecnew=async()=>{const t=fv('et');const d=F.ed?new Date(F.ed+'T18:00').getTime():null;if(!t||!d||!num('eb')){toast('Решение, бюджет и срок обязательны','err');return}
  const ok=await W(()=>col('execs').add({title:t,owner:fv('eo'),budget:num('eb'),spent:0,dueBy:d,dueOrig:d,protocol:F.eprot||null,stages:fv('es').split('\n').map(s=>s.trim()).filter(Boolean).map(s=>({t:s,st:'wait'})),status:'work',at:now()}),'Карточка исполнения опубликована');if(ok){F={};R()}};
function kExecEdit(e){return `<div class="frm">${(e.stages||[]).map((s,i)=>`<div class="sel-row"><span class="s">${esc(s.t)}</span><button class="btn s2 sm2" ${ACT('kstage',{id:e.id,i})}>${s.st==='done'?'Готово':s.st==='work'?'В работе':'Ожидает'} →</button></div>`).join('')}
  <div class="row2">${L('Потрачено, ₸',FIN('esp_'+e.id,'',{v:String(e.spent||0),mode:'numeric',max:10}))}${L('Пояснение к перерасходу',FIN('eov_'+e.id,'',{v:e.overNote||'',max:200}))}</div>
  <div class="row2">${L('Новый срок',`<input class="inp" type="date" data-f="end" value="${esc(F.end||'')}">`)}${L('Причина переноса',FIN('enr','',{max:200}))}</div>
  <div class="actions"><button class="btn p sm2" ${ACT('kexecsave',{id:e.id})}>Сохранить</button>${e.status!=='accepted'?`<button class="btn s2 sm2" ${ACT('kdoc',{f:'eact'})}>${F.eact?'Акт загружен':'Загрузить акт приёмки'}</button><button class="btn s2 sm2" ${ACT('kexecacc',{id:e.id})}>Принято советом дома</button>`:''}<button class="btn s2 sm2" ${ACT('pick',{f:'exid',v:''})}>Закрыть</button></div></div>`}
A.kstage=async el=>{const e=kItems('execs').find(x=>x.id===el.dataset.id);const st=[...e.stages];const i=Number(el.dataset.i);st[i]={...st[i],st:st[i].st==='wait'?'work':st[i].st==='work'?'done':'wait'};await W(()=>zdoc('execs',e.id).update({stages:st}))};
A.kexecsave=async el=>{const e=kItems('execs').find(x=>x.id===el.dataset.id);const body={spent:num('esp_'+e.id)||0,overNote:fv('eov_'+e.id)};
  if(F.end){if(!fv('enr')){toast('Укажите причину переноса','err');return}body.dueBy=new Date(F.end+'T18:00').getTime();body.dueNote=fv('enr')}
  if(body.spent>Number(e.budget)&&!body.overNote){toast('Поясните перерасход','err');return}await W(()=>zdoc('execs',e.id).update(body),'Сохранено')};
A.kexecacc=async el=>{if(!F.eact){toast('Загрузите акт приёмки','err');return}await W(()=>zdoc('execs',el.dataset.id).update({status:'accepted',act:F.eact,acceptedAt:now(),stages:(kItems('execs').find(x=>x.id===el.dataset.id).stages||[]).map(s=>({...s,st:'done'}))}),'Решение исполнено и принято')};

/* ---------- метрики пилота ---------- */
OS.kdash=()=>{const rs=kItems('reqs');const closed=rs.filter(r=>['confirmed','autoclosed'].includes(rqStatus(r))&&r.doneAt&&now()-r.doneAt>=7*86400000);
  const ok=closed.filter(r=>r.doneAt<=r.dueOrig&&!(r.reopens>0));const open=rs.filter(r=>!RQ_FINAL.includes(rqStatus(r)));const lateOpen=open.filter(r=>now()>r.dueBy);
  const react=rs.filter(r=>r.acceptedAt).map(r=>r.acceptedAt-r.at).sort((a,b)=>a-b);const med=react.length?react[Math.floor(react.length/2)]:null;
  const calls=rs.filter(r=>r.source==='call').length;const apts=aptsTotal();const ver=D.members.filter(m=>m.verified&&!['staff','disp','acc','guard','supplier'].includes(m.role)).length;
  const per=[...new Set(kItems('charges').map(c=>c.period))].sort().reverse()[0];const due=per?kItems('charges').filter(c=>c.period===per).reduce((s,c)=>s+c.items.reduce((a,i)=>a+Number(i.sum),0),0):0;
  const paid=per?kItems('bank').filter(b=>b.status==='matched'&&String(b.date).startsWith(per)).reduce((s,b)=>s+Number(b.sum),0):0;const upDone=kItems('upsell').filter(u=>u.status==='done').length;
  const incs=kItems('incidents').filter(i=>i.status==='resolved');
  return `<h1>Метрики пилота</h1><div class="panel" style="background:var(--primary-strong,#1F8770);color:#fff"><div class="xs" style="opacity:.9">Главная метрика</div><div class="h3" style="color:#fff">Решено в исходный срок без повторного открытия за 7 дней</div>
   <div style="font-size:36px;font-weight:700">${closed.length?Math.round(ok.length/closed.length*100)+'%':'нет данных'}</div><div class="xs" style="opacity:.9">${closed.length?`${ok.length} из ${closed.length} обращений, закрытых больше 7 дней назад. Все каналы, включая звонки.`:'Появится, когда обращения пройдут семидневное окно после закрытия.'}</div></div>
  <div class="stats mt">${STAT(open.length,'открыто')}${STAT(lateOpen.length,'просрочено','bad')}${STAT(med!=null?Math.round(med/60000)+' мин':'—','медиана первой реакции')}${STAT(apts?Math.round(calls/apts*100*10)/10:'—','звонков на 100 помещений')}
   ${STAT(apts?Math.round(ver/apts*100)+'%':'—','подтверждённых квартир')}${STAT(due?Math.round(paid/due*100)+'%':'—','собираемость '+(per||''))}${STAT(upDone,'платных заказов выполнено')}${STAT(incs.length,'инцидентов решено')}${kPayStats()}</div>
  <p class="xs mut mt2">Цель пилота 80% по главной метрике — предварительная, уточняется после замера базы за месяц до запуска.</p>`};

/* ---------- режим сотрудника ---------- */
function staffKHTML(){const m=me();if(F.swo)return staffWO(F.swo);const mine=kItems('wos').filter(w=>w.assignee===C.uid&&!['done','cancelled'].includes(w.status)).sort((a,b)=>(kIsExpressWO(b)-kIsExpressWO(a))||a.dueBy-b.dueBy);
  const today=new Date();today.setHours(23,59,59,999);const late=mine.filter(w=>now()>w.dueBy),now_=mine.filter(w=>now()<=w.dueBy&&w.dueBy<=today.getTime()),later=mine.filter(w=>w.dueBy>today.getTime());
  const doneToday=kItems('wos').filter(w=>w.assignee===C.uid&&w.status==='done'&&now()-w.doneAt<86400000);
  const card=w=>`<button class="card wfull mt2" style="text-align:left;${now()>w.dueBy?'border:2px solid var(--danger)':''}" ${ACT('pick',{f:'swo',v:w.id})}><span class="flex between"><span class="xs b ${w.kind==='inc'&&incOf(w.ref)?.emergency?'bad':''}">${{req:'Обращение',inc:incOf(w.ref)?.emergency?'Авария':'Инцидент',plan:'Плановая',paid:'Платная работа'}[w.kind]} · ${WO[w.status][0]}</span><span class="xs mut">${kDue(w.dueBy)}</span></span>${kIsExpressWO(w)?'<span class="badge wa" style="display:inline-block;margin-top:4px">вне очереди</span>':''}<b class="s" style="display:block;margin-top:4px">${esc(w.title)}</b><span class="xs mut">${esc(addrLine(w))}${w.slot?' · '+esc(w.slot):''}</span></button>`;
  return SCRN({cls:'staff',nav:`<div class="hdr"><span class="flex" style="gap:10px">${LOGO(28)}<span><b style="display:block">Наряды</b><span class="xs mut">${esc(m.name)} · ЖК «${esc(zk()?.name)}»</span></span></span><button class="link s" ${ACT('leavezk2')}>Выйти</button></div>`,body:`
  ${navigator.onLine===false?`<div class="card wa">Нет сети. Отметки сохранятся и отправятся, когда сеть появится.</div>`:''}
  ${mine.length?`${late.length?LB('Просрочено','first')+late.map(card).join(''):''}${now_.length?LB('Сегодня')+now_.map(card).join(''):''}${later.length?LB('Позже')+later.map(card).join(''):''}`:EMPTY('check','На сегодня всё','Новые наряды появятся здесь и в уведомлениях.')}
  ${doneToday.length?LB('Выполнено за сутки')+doneToday.map(w=>`<div class="sel-row"><span class="s">${esc(w.title)}</span><span class="status ok">готово</span></div>`).join(''):''}`})}
function staffWO(id){const w=kItems('wos').find(x=>x.id===id);if(!w)return SCRN({nav:NAVB(),body:''});const r=w.kind==='req'?kRq(w.ref):null;const inc=w.kind==='inc'?incOf(w.ref):null;const up=w.kind==='paid'?kItems('upsell').find(u=>u.id===w.ref):null;
  const needPhoto=w.kind!=='plan';const allChk=(w.checklist||[]).every(c=>c.d);const canDone=(needPhoto?(w.photos||[]).length>0:true)&&(w.kind!=='plan'||allChk);const open=!['done','cancelled'].includes(w.status);
  return SCRN({nav:`<div class="nav"><button class="nb" ${ACT('pick',{f:'swo',v:''})} aria-label="Назад">${I('back',22)}</button><div class="nt">Наряд №${esc(w.num)}</div><span></span></div>`,body:`
  <span class="status ${WO[w.status][1]}">${WO[w.status][0]}</span> <span class="xs ${now()>w.dueBy&&open?'bad b':'mut'}">срок ${kDue(w.dueBy)}</span>
  <h1 class="h2 mt2">${esc(w.title)}</h1><p class="xs mut">${esc(addrLine(w))}${inc?' · инцидент №'+esc(inc.num):''}${r?' · обращение №'+esc(r.num):''}</p>
  ${r?`<div class="card f mt"><p class="s">${esc(r.text)}</p>${r.accessSlot?`<p class="xs b mt2">Житель ждёт: ${esc(r.accessSlot)}</p>`:''}</div>`:''}
  ${up?`<div class="card m mt"><b class="s">Платная работа: ${money(up.price)}</b><p class="xs mt2">Житель согласовал цену${w.slot?', время '+esc(w.slot):''}.</p>${(up.extras||[]).map(x=>`<p class="xs mt2">Допработа: ${esc(x.t)}, ${money(x.price)} — ${x.status==='proposed'?'ждём согласия':x.status==='accepted'?'житель согласен':'житель отказался'}</p>`).join('')}
   ${open?`<div class="frm mt2"><div class="row2">${FIN('xt','Что ещё нужно сделать',{max:80})}${FIN('xpr','Цена, ₸',{mode:'numeric',max:8})}</div><div class="mt2">${BTN('Предложить допработу','o sm',ACT('kextra',{id:up.id}))}</div></div>`:''}</div>`:''}
  ${(w.checklist||[]).length?LB('Чек-лист')+(w.checklist||[]).map((c,i)=>`<div class="sel-row"><span class="s">${esc(c.t)}</span>${CHK(c.d,open?ACT('kchk',{id:w.id,i}):'disabled')}</div>`).join(''):''}
  ${LB('Фото результата')}<div class="thumbs">${(w.photos||[]).map(p=>`<div class="thumb" style="background-image:url('${blob(p)}')"></div>`).join('')}${open&&C.assets?`<button class="addph" ${ACT('kwophoto',{id:w.id})} aria-label="Добавить фото">${I('camera',20)}</button>`:''}</div>
  ${needPhoto&&open?`<p class="xs mut mt2">Без фото результата наряд закрыть нельзя.</p>`:''}
  ${open?`${LB('Если не получается')}<div class="chips">${w.status==='assigned'?'':`<button class="chip${w.status==='access'?' on':''}" ${ACT('kwost',{id:w.id,v:'access'})}>Нет доступа</button><button class="chip${w.status==='materials'?' on':''}" ${ACT('kwost',{id:w.id,v:'materials'})}>Жду материалы</button>`}</div>
   <div class="frm mt2"><div class="row2">${kInput('sdue_'+w.id,w.dueBy)}${FIN('swhy_'+w.id,'Причина переноса',{max:120})}</div><div class="mt2">${BTN('Перенести срок','o sm',ACT('kworesched',{id:w.id}))}</div></div>`:''}`,
  foot:!open?'':w.status==='assigned'?BTN('Взять в работу','p',ACT('kwost',{id:w.id,v:'work'})):BTN(canDone?'Выполнено':needPhoto?'Выполнено: добавьте фото':'Выполнено: отметьте чек-лист','p',canDone?ACT('kwodone',{id:w.id}):'disabled')})}
const kW=id=>kItems('wos').find(x=>x.id===id);
A.kchk=async el=>{const w=kW(el.dataset.id);const c=[...w.checklist];const i=Number(el.dataset.i);c[i]={...c[i],d:!c[i].d};await W(()=>zdoc('wos',w.id).update({checklist:c}))};
A.kwophoto=async el=>{const ids=await pickPhotos(4);if(ids.length){const w=kW(el.dataset.id);await W(()=>zdoc('wos',w.id).update({photos:[...(w.photos||[]),...ids]}),'Фото добавлено')}};
A.kwost=async el=>{const w=kW(el.dataset.id);const v=el.dataset.v;const r=w.kind==='req'?kRq(w.ref):null;
  await W(async()=>{await zdoc('wos',w.id).update({status:v,reason:v==='access'?'Нет доступа в квартиру':v==='materials'?'Ждём материалы':''});
    if(r&&['access','materials','work'].includes(v))await zdoc('reqs',r.id).update({status:v,events:[...(r.events||[]),kev(v==='access'?'Мастеру нужен доступ, выберите время':v==='materials'?'Ждём материалы для работы':'Мастер взял в работу')]})},v==='work'?'В работе':'Отмечено, житель увидит')};
A.kworesched=async el=>{const w=kW(el.dataset.id);const to=kTs('sdue_'+w.id);const why=fv('swhy_'+w.id);if(!to||!why||to===w.dueBy){toast('Новый срок и причина обязательны');return}const r=w.kind==='req'?kRq(w.ref):null;
  await W(async()=>{await zdoc('wos',w.id).update({dueBy:to,reason:'Перенос: '+why});if(r)await zdoc('reqs',r.id).update({dueBy:to,reschedules:[...(r.reschedules||[]),{from:r.dueBy,to,reason:why,at:now(),by:C.uid}],events:[...(r.events||[]),kev(`Срок перенесён на ${kDue(to)}: ${why}`)]})},'Срок перенесён');delete F['sdue_'+w.id];delete F['swhy_'+w.id]};
A.kextra=async el=>{const u=kItems('upsell').find(x=>x.id===el.dataset.id);const t=fv('xt'),p=num('xpr');if(!t||!p){toast('Опишите работу и цену');return}
  await W(()=>zdoc('upsell',u.id).update({extras:[...(u.extras||[]),{t,price:p,status:'proposed',at:now()}]}),'Житель получит запрос на согласие');delete F.xt;delete F.xpr};
A.kwodone=async el=>{const w=kW(el.dataset.id);
  await W(async()=>{await zdoc('wos',w.id).update({status:'done',doneAt:now()});const others=kItems('wos').filter(x=>x.id!==w.id&&x.ref===w.ref&&!['done','cancelled'].includes(x.status));
    if(w.kind==='req'&&!others.length){const r=kRq(w.ref);if(r)await zdoc('reqs',r.id).update({status:'done',doneAt:now(),events:[...(r.events||[]),kev('Работа выполнена, фото приложено. Проверьте результат')]})}
    if(w.kind==='inc'&&!others.length){const i=incOf(w.ref);if(i)await kResolveInc(i)}
    if(w.kind==='paid'){await zdoc('upsell',w.ref).update({status:'done',doneAt:now()});const r=kRq(w.refReq);if(r)await zdoc('reqs',r.id).update({events:[...(r.events||[]),kev('Платная работа выполнена')]})}
    if(w.kind==='plan'&&w.repeat)await col('wos').add({...Object.fromEntries(Object.entries(w).filter(([k])=>k!=='id')),num:nextNum('wos',100),dueBy:w.dueBy+w.repeat*86400000,status:'assigned',photos:[],doneAt:null,checklist:(w.checklist||[]).map(c=>({t:c.t,d:false})),at:now()})},'Наряд закрыт');F.swo='';R()};
const _app1=appHTML;
appHTML=function(){const m=C.ready&&ZID&&D.loaded.members?me():null;
  if(m&&m.role==='staff'){const ts=D.toasts.length?`<div class="toastw" role="status">${D.toasts.map(t=>`<div class="toast">${esc(t.text)}</div>`).join('')}</div>`:'';return staffKHTML()+ts}
  if(m&&['disp','acc'].includes(m.role))return SCRN({nav:`<div class="hdr">${LOGO(28)}<button class="link s" ${ACT('leavezk2')}>Выйти</button></div>`,body:EMPTY('building','Работа в кабинете КСК',`Вы вошли как ${m.role==='disp'?'диспетчер':'бухгалтер'}. Кабинет удобнее открывать с компьютера.`,BTN('Открыть кабинет','p sm',ACT('gomode',{v:'osi'})))});
  return _app1()};
A.gomode=el=>setMode(el.dataset.v);
