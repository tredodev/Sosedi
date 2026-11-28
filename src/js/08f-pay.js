
/* =====================================================================
   Оплата в приложении и обработка обращения вне очереди
   Режимы оплаты: manual — перевод по реквизитам и подтверждение бухгалтером
   (рабочая версия, пока нет эквайринга); demo — имитация платёжного провайдера
   (прототип). Подключение провайдера требует своего сервера.
   ===================================================================== */
const PAYKIND={charges:'Взносы по лицевому счёту',upsell:'Платная работа мастера',express:'Обработка вне очереди'};
const PAYST={created:['Не оплачено',''],pending:['Проверяется бухгалтером','wa'],paid:['Оплачено','ok'],failed:['Не прошла','bad'],refunded:['Возвращено','']};
const payMode=()=>zk()?.payMode||'manual';
const xcfg=()=>{const z=zk()||{};return{on:!!z.expressOn,price:Number(z.expressPrice||0),react:Number(z.expressReact||30),hours:Number(z.expressHours||3)}};
const kPays=()=>kItems('payments');
const payCode=id=>String(id).replace(/[^A-Za-z0-9]/g,'').slice(-6).toUpperCase();
function canExpress(r){const c=xcfg();const s=rqStatus(r);return c.on&&c.price>0&&r.by===C.uid&&!r.express&&!RQ_FINAL.includes(s)&&s!=='done'&&(r.resp==='apt'||r.place==='apt')&&!kcat(r.cat).emerg}
const kIsExpress=r=>!!r?.express&&!r.expressRefunded;
const kIsExpressWO=w=>w.kind==='req'&&kIsExpress(kRq(w.ref))?1:0;
const kExpressLate=r=>kIsExpress(r)&&!RQ_FINAL.includes(rqStatus(r))&&rqStatus(r)!=='done'&&now()>r.expressDue;
function kQueueSort(l){return [...l].sort((a,b)=>(kIsExpress(b)-kIsExpress(a))||(b.at-a.at))}
const kExpressBadge=r=>kIsExpress(r)?`<span class="badge wa" style="display:inline-block;margin-top:4px">вне очереди${r.expressPending?' · оплата проверяется':''}${kExpressLate(r)?' · срок сорван':''}</span>`:'';

/* ---------- предложение жителю ---------- */
function kExpressOffer(r){if(r.by!==C.uid)return'';const c=xcfg();
  if(kIsExpress(r))return `<div class="card wa mt"><b class="s">Вне очереди${r.expressPending?': оплата проверяется':''}</b><p class="xs mt2">Мастер придёт до ${hm(r.expressDue)}, ${dmy(r.expressDue)}. Если не успеем — вернём ${money(r.expressSum)}.</p></div>`;
  if(r.expressRefunded)return `<div class="card f mt"><b class="s">Срочная обработка: деньги возвращены</b><p class="xs mt2">${esc(r.expressRefundReason||'')}</p></div>`;
  if(!canExpress(r)){if((r.place==='apt'||r.resp==='apt')&&kcat(r.cat).emerg&&c.on)return `<p class="xs mut mt">Аварийные обращения обрабатываются первыми и бесплатно.</p>`;return''}
  return `<div class="card mt" style="border:1.5px solid var(--warm,#FFAE14)"><span class="xs w b">Нужно быстрее?</span><b class="s" style="display:block;margin-top:4px">Срочно, вне очереди · ${money(c.price)}</b>
   <p class="xs mt2">Ответим за ${c.react} мин, мастер придёт в течение ${c.hours} ч. Не успеем — вернём деньги. Работы по общему имуществу и аварии делаются бесплатно в общем порядке.</p>
   <div class="mt2">${BTN('Оформить срочно','wm sm',GO('kcheckout',{v:'express',id:r.id}),'clock')}</div></div>`}
function kExpressNewHint(){const c=xcfg();if(!c.on||!c.price||F.place!=='apt'||kcat(F.kc||'other').emerg)return'';
  return `<div class="sel-row mt2"><span><span style="display:block" class="s b">Срочно, вне очереди · ${money(c.price)}</span><span class="xs mut">Мастер в течение ${c.hours} ч, иначе вернём деньги</span></span>${CHK(F.kexp,ACT('tog1',{f:'kexp'}))}</div>`}
A.tog1=el=>{F[el.dataset.f]=!F[el.dataset.f];R()};

/* ---------- оформление оплаты ---------- */
function paySum(kind,ref){if(kind==='express')return xcfg().price;if(kind==='upsell'){const u=kItems('upsell').find(x=>x.id===ref);return u?Number(u.price)+(u.extras||[]).filter(x=>x.status==='accepted').reduce((s,x)=>s+Number(x.price),0):0}
  if(kind==='charges'){const b=acctOf(myAptKey()).bal;return b>0?b:0}return 0}
S['kcheckout']=p=>{const kind=p.v,ref=p.id;const step=F.pstep||'choose';const due=paySum(kind,ref);const sum=kind==='charges'?(num('psum')||due):due;const pay=F.payId?kPays().find(x=>x.id===F.payId):null;
  const title=kind==='express'?`Обращение №${esc(kRq(ref)?.num||'')}: вне очереди`:kind==='upsell'?esc(kItems('upsell').find(x=>x.id===ref)?.title||''):'Взносы, кв. '+esc(me()?.apt||'');
  const head=`<div class="card f"><span class="xs mut">${PAYKIND[kind]}</span><b class="s" style="display:block">${title}</b><div style="font-size:28px;font-weight:700;margin-top:6px">${money(sum)}</div></div>`;
  if(step==='ok')return SCRN({nav:NAVB('Оплата'),body:`<div class="center mt3">${TL('check','m',64)}<h1 class="h2 mt2">${pay?.status==='pending'?'Оплата отправлена на проверку':'Оплачено'}</h1>
    <p class="sub">${pay?.status==='pending'?'Бухгалтер сверит перевод с выпиской. '+(kind==='express'?'Обращение уже поставлено вне очереди.':''):kind==='express'?'Обращение обрабатывается вне очереди.':'Чек сохранён в истории оплат.'}</p></div>${head}`,
    foot:BTN('Готово','p',ACT('kpaydone',{v:kind,id:ref}))});
  if(step==='fail')return SCRN({nav:NAVB('Оплата'),body:`<div class="center mt3">${TL('alert','wa',64)}<h1 class="h2 mt2">Оплата не прошла</h1><p class="sub">Деньги не списаны. Попробуйте другой способ или повторите позже.</p></div>${head}`,
    foot:`<div class="two">${BTN('Отмена','o',ACT('kpaydone',{v:kind,id:ref}))}${BTN('Попробовать снова','p',ACT('pick',{f:'pstep',v:'choose'}))}</div>`});
  if(step==='prov')return SCRN({nav:NAVB('Платёжная страница'),body:`<div class="card f"><span class="xs mut">Демо-провайдер · ${F.pmeth==='kaspi'?'Kaspi':'банковская карта'}</span><b class="s" style="display:block">Получатель: КСК «${esc(zk()?.name)}»</b><div style="font-size:24px;font-weight:700;margin-top:6px">${money(sum)}</div></div>
    ${F.pmeth==='kaspi'?`<p class="s mt">Подтвердите платёж в приложении Kaspi.</p>`:`${LB('Номер карты')}<input class="inp" inputmode="numeric" value="4400 4300 0000 0000" aria-label="Номер карты" readonly><div class="two mt2"><input class="inp" value="12/28" aria-label="Срок" readonly><input class="inp" value="•••" aria-label="Код" readonly></div>`}
    <p class="xs mut mt2">В прототипе платёж имитируется. В рабочей версии здесь откроется страница подключённого платёжного провайдера.</p>`,
    foot:`<div class="two">${BTN('Ошибка оплаты','o',ACT('kpayres',{v:'failed'}))}${BTN('Оплатить '+money(sum),'p',ACT('kpayres',{v:'paid'}))}</div>`});
  if(step==='manual'){const code=payCode(F.payId||'');return SCRN({nav:NAVB('Перевод по реквизитам'),body:`${head}
    <div class="card f mt" style="white-space:pre-wrap;font-size:14px">${esc(zk()?.payInfo||'КСК ещё не указал реквизиты')}</div>
    <p class="s mt2">В назначении платежа укажите: <b>${esc(PAYKIND[kind])}, код ${esc(code)}, кв. ${esc(me()?.apt||'')}</b></p>
    <div class="mt2">${BTN('Скопировать назначение','o sm',ACT('copytxt',{t:`${PAYKIND[kind]}, код ${code}, кв. ${me()?.apt||''}`}),'copy')}</div>
    ${LB('Квитанция, если есть')}<div class="thumbs">${(F.photos||[]).map((id,i)=>`<div class="thumb" style="background-image:url('${blob(id)}')"><button ${ACT('rmphoto',{v:i})} aria-label="Убрать">${I('close',12)}</button></div>`).join('')}${(F.photos||[]).length?'':`<button class="addph" ${ACT('addphotos')} aria-label="Добавить фото">${I('camera',20)}</button>`}</div>`,
    foot:BTN('Я оплатил','p',ACT('kpayres',{v:'pending'}))})}
  return SCRN({nav:NAVB('Оплата'),body:`${head}
   ${kind==='charges'?`${LB('Сумма, ₸')}${FIN('psum','',{v:String(due||''),mode:'numeric',max:9})}<p class="xs mut mt2">Можно заплатить частично, остаток останется на счёте.</p>`:''}
   ${kind==='express'?`<p class="xs mut mt">Если мастер не придёт до обещанного времени, деньги вернутся автоматически по решению диспетчера.</p>`:''}
   ${LB('Способ оплаты')}${payMode()==='demo'?`${PICK('pmeth',[['kaspi','Kaspi'],['card','Банковская карта']],{def:'kaspi'})}`:`<div class="card f"><b class="s">Перевод по реквизитам</b><p class="xs mt2">Онлайн-оплата картой и Kaspi появится после подключения платёжного провайдера.</p></div>`}`,
   foot:BTN('Перейти к оплате','p',ACT('kpaystart',{v:kind,id:ref}))})};
A.kpaystart=async el=>{const kind=el.dataset.v,ref=el.dataset.id;const sum=kind==='charges'?(num('psum')||paySum(kind,ref)):paySum(kind,ref);if(!sum||sum<=0){toast('Нечего оплачивать');return}
  if(kind==='express'&&!canExpress(kRq(ref))){toast('Срочная обработка недоступна для этого обращения');return}
  const m=me();const ref2=await W(()=>col('payments').add({by:C.uid,kind,ref:ref||null,key:myAptKey(),house:m.house||'',apt:m.apt||'',sum,method:payMode()==='demo'?(F.pmeth||'kaspi'):'transfer',status:'created',at:now()}));
  if(!ref2)return;F.payId=ref2.id;F.pstep=payMode()==='demo'?'prov':'manual';R()};
A.kpayres=async el=>{const p=kPays().find(x=>x.id===F.payId);if(!p)return;const v=el.dataset.v;
  if(v==='failed'){await W(()=>zdoc('payments',p.id).update({status:'failed',failAt:now()}));F.pstep='fail';R();return}
  if(v==='pending'&&!(F.photos||[]).length&&!confirm('Отправить без квитанции? Бухгалтер найдёт перевод по коду в назначении.'))return;
  const ok=await W(async()=>{await zdoc('payments',p.id).update({status:v,paidAt:v==='paid'?now():null,photo:(F.photos||[])[0]||null,code:payCode(p.id)});await kApplyPay({...p,status:v})});
  if(ok){F.photos=[];F.pstep='ok';R()}};
A.kpaydone=el=>{const kind=el.dataset.v,ref=el.dataset.id;F={};kind==='express'?go('kreq',{id:ref},{replace:1}):kind==='upsell'?go('kup',{id:ref},{replace:1}):go('kacct',{},{replace:1})};
/* что меняет оплата */
async function kApplyPay(p){const pending=p.status==='pending';
  if(p.kind==='express'){const r=kRq(p.ref);if(!r)return;const c=xcfg();const due=now()+c.hours*3600000;
    await zdoc('reqs',r.id).update({express:true,expressAt:now(),expressPay:p.id,expressSum:p.sum,expressPending:pending,expressDue:due,reactBy:Math.min(r.reactBy||due,now()+c.react*60000),dueBy:Math.min(r.dueBy||due,due),
      events:[...(r.events||[]),kev(`Оформлена срочная обработка вне очереди${pending?' (оплата проверяется)':''}: мастер до ${hm(due)}`)]});
    for(const w of kItems('wos').filter(x=>x.ref===r.id&&!['done','cancelled'].includes(x.status)))await zdoc('wos',w.id).update({dueBy:Math.min(w.dueBy,due)})}
  if(p.kind==='upsell')await zdoc('upsell',p.ref).update({paid:pending?'pending':'paid',payId:p.id});
  if(p.kind==='charges'&&!pending)await zdoc('bank','ap_'+p.id).set({date:dateIn(now()),sum:p.sum,purpose:'Оплата в приложении, код '+payCode(p.id),payer:nameOf(p.by),key:p.key,status:'matched',source:'app',payId:p.id,at:now(),by:p.by})}

/* ---------- кабинет: срочные обращения ---------- */
function kExpressCab(r){if(!r.express&&!r.expressRefunded)return'';const p=kPays().find(x=>x.id===r.expressPay);
  if(r.expressRefunded)return `<div class="card f mt2"><b class="s">Срочная обработка: оплата возвращена</b><p class="xs mt2">${esc(r.expressRefundReason||'')}</p></div>`;
  return `<div class="card wa mt2"><b class="s">Вне очереди · ${money(r.expressSum)} · ${p?PAYST[p.status][0].toLowerCase():''}</b><p class="xs mt2">Обещано жителю: мастер до ${kDue(r.expressDue)}.${kExpressLate(r)?' <b class="bad">Срок сорван.</b>':''}</p>
   <div class="frm mt2">${FIN('rfwhy_'+r.id,'Причина возврата',{v:kExpressLate(r)?'Не уложились в обещанный срок':'',max:150})}<div class="actions"><button class="btn ${kExpressLate(r)?'d':'s2'} sm2" ${ACT('krefund',{id:p?.id||''})}>Вернуть оплату</button></div></div></div>`}
A.krefund=async el=>{const p=kPays().find(x=>x.id===el.dataset.id);if(!p){toast('Платёж не найден','err');return}const why=fv('rfwhy_'+p.ref);if(!why){toast('Укажите причину возврата','err');return}
  if(!confirm(`Вернуть ${money(p.sum)} жителю?`))return;const r=kRq(p.ref);
  await W(async()=>{await zdoc('payments',p.id).update({status:'refunded',refundAt:now(),refundBy:C.uid,refundReason:why});
    if(r)await zdoc('reqs',r.id).update({express:false,expressRefunded:true,expressRefundReason:why,events:[...(r.events||[]),kev(`Оплата за срочность возвращена: ${why}`)]})},payMode()==='demo'?'Деньги возвращены':'Возврат отмечен. Переведите деньги жителю по реквизитам из его платежа')};
/* бухгалтер: оплаты в приложении на проверке */
function kAppPaysPanel(){const pend=sortAt(kPays().filter(p=>p.status==='pending'));const recent=sortAt(kPays().filter(p=>['paid','refunded'].includes(p.status))).slice(0,8);if(!pend.length&&!recent.length)return'';
  return `<div class="panel" style="margin-top:0;margin-bottom:12px"><h3>Оплаты в приложении${pend.length?` · ждут проверки: ${pend.length}`:''}</h3>
  ${pend.map(p=>`<div class="sel-row" style="flex-wrap:wrap;gap:8px"><span class="s">${esc(PAYKIND[p.kind])} · ${p.house?'д. '+esc(p.house)+', ':''}кв. ${esc(p.apt)} · <b>${money(p.sum)}</b> · код <b>${esc(p.code||payCode(p.id))}</b>${p.photo?` · <a href="${blob(p.photo)}" target="_blank" rel="noopener">квитанция</a>`:''}</span>
    <span class="flex" style="gap:6px">${FIN('pr_'+p.id,'Причина отказа',{max:120})}<button class="btn s2 sm2" ${ACT('kpaydec',{id:p.id,v:'failed'})}>Не найдено</button><button class="btn p sm2" ${ACT('kpaydec',{id:p.id,v:'paid'})}>Подтвердить</button></span></div>`).join('')}
  ${recent.length?`<p class="xs mut mt2">Последние: ${recent.map(p=>`${esc(PAYKIND[p.kind])} ${money(p.sum)} — ${PAYST[p.status][0].toLowerCase()}`).join('; ')}</p>`:''}</div>`}
A.kpaydec=async el=>{const p=kPays().find(x=>x.id===el.dataset.id);const v=el.dataset.v;const why=fv('pr_'+p.id);if(v==='failed'&&!why){toast('Укажите причину','err');return}
  await W(async()=>{await zdoc('payments',p.id).update({status:v,decAt:now(),decBy:C.uid,reason:why||''});
    if(v==='paid'){await kApplyPay({...p,status:'paid'});if(p.kind==='express')await zdoc('reqs',p.ref).update({expressPending:false})}
    else{if(p.kind==='express'){const r=kRq(p.ref);if(r)await zdoc('reqs',r.id).update({express:false,expressPending:false,events:[...(r.events||[]),kev('Оплата за срочность не подтверждена, обращение в общей очереди: '+why)]})}
      if(p.kind==='upsell')await zdoc('upsell',p.ref).update({paid:null})}},v==='paid'?'Оплата подтверждена':'Житель увидит причину')};
const _krecon0=OS.krecon;OS.krecon=()=>kAppPaysPanel()+_krecon0();
/* настройки и метрики */
const _ksla0=OS.ksla;
OS.ksla=()=>{const c=xcfg();return _ksla0()+`<div class="panel"><h3>Обработка вне очереди</h3><p class="xs mut">Только для работ внутри квартиры. Аварии и общее имущество — бесплатно в общем порядке. При срыве срока диспетчер возвращает оплату.</p>
  <div class="frm mt2"><div class="sel-row"><span class="s">Предлагать жителям</span>${CHK(c.on,ACT('kxon'))}</div><div class="row2">${L('Цена, ₸',FIN('xprice','',{v:String(c.price||''),mode:'numeric',max:7}))}${L('Мастер приходит в течение, ч',FIN('xhours','',{v:String(c.hours),mode:'numeric',max:2}))}</div>
  ${L('Ответ диспетчера в течение, мин',FIN('xreact','',{v:String(c.react),mode:'numeric',max:3}))}<div class="actions"><button class="btn p" ${ACT('kxsave')}>Сохранить</button></div>
  <p class="xs mut">Способ оплаты: ${payMode()==='demo'?'демо-провайдер (прототип)':'перевод по реквизитам с подтверждением бухгалтером. Онлайн-оплата — после подключения платёжного провайдера на своём сервере.'}</p></div></div>`};
A.kxon=async()=>{await W(()=>C.db.doc('zk/'+ZID).update({expressOn:!zk().expressOn}),'Сохранено')};
A.kxsave=async()=>{await W(()=>C.db.doc('zk/'+ZID).update({expressPrice:num('xprice')||0,expressHours:num('xhours')||3,expressReact:num('xreact')||30}),'Сохранено')};
function kPayStats(){const ps=kPays();const ex=ps.filter(p=>p.kind==='express'&&p.status==='paid');const rf=ps.filter(p=>p.status==='refunded');const app=ps.filter(p=>p.status==='paid');
  return STAT(ex.length,'срочных обработок оплачено')+STAT(rf.length,'возвратов за срочность')+STAT(money(app.reduce((s,p)=>s+Number(p.sum),0))||'0 ₸','оплачено в приложении')}
/* житель: подвал лицевого счёта */
function kAcctFoot(){if(!hasAcct())return'';const a=acctOf(myAptKey());
  return `${a.bal>0?`<div style="margin-bottom:8px">${BTN('Оплатить '+money(a.bal),'p',GO('kcheckout',{v:'charges',id:''}))}</div>`:''}<div class="two">${BTN('Приложить квитанцию','o',GO('krcpt'))}${BTN('Реквизиты','o',ACT('ksheet',{v:'kpay'}))}</div>`}
/* уведомления об оплатах */
const _nf2=notifs;
notifs=function(){const base=_nf2();const seen=D.profile?.nseen||0;
  const add=kPays().filter(p=>p.by===C.uid&&(p.decAt||p.refundAt)).map(p=>({at:p.refundAt||p.decAt,ic:'card',c:p.status==='paid'?'m':'wa',
    t:p.status==='paid'?`<b>Оплата подтверждена:</b> ${esc(PAYKIND[p.kind])}, ${money(p.sum)}`:p.status==='refunded'?`<b>Возврат ${money(p.sum)}:</b> ${esc(p.refundReason||'')}`:`<b>Оплата не найдена:</b> ${esc(p.reason||'')}`,
    s:PAYKIND[p.kind],go:p.kind==='express'?['kreq',p.ref]:p.kind==='upsell'?['kup',p.ref]:['kacct',''],un:(p.refundAt||p.decAt)>seen}));
  return [...base,...add].sort((a,b)=>b.at-a.at)};
