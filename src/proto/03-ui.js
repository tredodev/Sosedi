/* Слой прототипа: переключатель ролей, сценарии из документа «Сценарии и состояния», вход без SMS. */
(()=>{
const ROLE=window.__protoRole;const K=window.__protoKeys;
const ROLE_NAMES={resident:'Житель-собственник',tenant:'Арендатор',neighbor:'Сосед по инциденту',newbie:'Новый житель (вход)',staff:'Сотрудник',osi:'Председатель и диспетчер',acc:'Бухгалтер'};
const SC=[
 ['Вход без SMS','Выбор способа входа','newbie','app','auth',{}],['Вход без SMS','Telegram: поделиться номером','newbie','app','auth',{step:'tg'}],['Вход без SMS','WhatsApp: отправить код','newbie','app','auth',{step:'wa'}],
 ['Вход без SMS','Звонок-сброс','newbie','app','auth',{step:'call'}],['Вход без SMS','Подтверждение не пришло','newbie','app','auth',{step:'late'}],['Вход без SMS','Ключ доступа на телефоне','newbie','app','auth',{step:'passkey'}],
 ['Житель: обращения','Главная с аварией и баннерами','resident','app','home',{}],['Житель: обращения','Сообщить о проблеме','resident','app','req-new',{}],
 ['Житель: обращения','Найден инцидент, «У меня то же»','neighbor','app','req-new',{v:'lift'}],['Житель: обращения','Выполнено, проверьте; перенос срока','resident','app','kreq',{id:'r1'}],
 ['Житель: обращения','«Не исправлено» с причиной','resident','app','kreq',{id:'r1'},{reopen:'r1'}],['Житель: обращения','Нужен доступ: выбрать время','tenant','app','kreq',{id:'r6'}],
 ['Житель: обращения','Отклонено с причиной','resident','app','kreq',{id:'r5'}],['Житель: обращения','Закрыто, оценка','resident','app','kreq',{id:'r4'}],
 ['Житель: обращения','Мои обращения','resident','app','kreqs',{}],['Житель: обращения','Мои обращения: пусто','tenant','app','kreqs',{},{rt:'closed'}],
 ['Житель: обращения','Инцидент в работе, подписан','resident','app','kinc',{id:'inc1'}],['Житель: обращения','Инцидент решён','resident','app','kinc',{id:'inc2'}],
 ['Житель: услуги','Платная работа после диагностики','resident','app','kup',{id:'up1'}],['Житель: услуги','Допработа ждёт согласия','neighbor','app','kup',{id:'up2'}],
 ['Оплата и вне очереди','Предложение «Срочно, вне очереди»','resident','app','kreq',{id:'r3'}],['Оплата и вне очереди','Оплата срочности: выбор способа','resident','app','kcheckout',{v:'express',id:'r3'}],
 ['Оплата и вне очереди','Платёжная страница','resident','app','kcheckout',{v:'express',id:'r3'},{pstep:'prov',pmeth:'card'}],['Оплата и вне очереди','Оплата не прошла','resident','app','kcheckout',{v:'express',id:'r3'},{pstep:'fail'}],
 ['Оплата и вне очереди','Срочное обращение: обещанный срок','neighbor','app','kreq',{id:'r14'}],['Оплата и вне очереди','Оплатить взносы в приложении','resident','app','kcheckout',{v:'charges',id:''}],
 ['Оплата и вне очереди','Диспетчер: срок сорван, возврат','osi','osi','kqueue',{},{kreq:'r14'}],['Оплата и вне очереди','Сотрудник: наряд вне очереди первым','staff','app','home',{}],
 ['Оплата и вне очереди','Бухгалтер: оплаты на проверке','acc','osi','krecon',{}],['Оплата и вне очереди','Настройки срочной обработки','osi','osi','ksla',{}],
 ['Житель: деньги','Лицевой счёт: долг, корректировка, квитанция','resident','app','kacct',{}],['Житель: деньги','Лицевой счёт: нет доступа','tenant','app','kacct',{}],
 ['Житель: деньги','Приложить квитанцию','resident','app','krcpt',{}],['Житель: деньги','Спор по начислению','resident','app','kdisp',{}],['Житель: деньги','Расходы дома с основаниями','resident','app','kexp',{}],
 ['Житель: решения','Решения в исполнении','resident','app','kprops',{}],['Житель: решения','Карточка исполнения','resident','app','kexec',{id:'e1'}],
 ['Житель: решения','Предложение собирает поддержку','resident','app','kprop',{id:'pr2'}],['Житель: решения','Ответ КСК на предложение','resident','app','kprop',{id:'pr3'}],['Житель: решения','Новое предложение','resident','app','kprop-new',{}],
 ['Житель: уведомления','Центр уведомлений','resident','app','notifs',{}],['Житель: уведомления','Темы и тихие часы','resident','app','notif-settings',{}],
 ['Сотрудник','Наряды: просрочено, сегодня, позже','staff','app','home',{}],['Сотрудник','Наряд: нет доступа','staff','app','home',{},{swo:'w4'}],
 ['Сотрудник','Плановый наряд с чек-листом','staff','app','home',{},{swo:'w6'}],['Сотрудник','Платная работа, допработа','staff','app','home',{},{swo:'w7'}],['Сотрудник','Просроченный наряд','staff','app','home',{},{swo:'w5'}],
 ['Диспетчер','Очередь обращений','osi','osi','kqueue',{}],['Диспетчер','Новое по звонку, реакция просрочена','osi','osi','kqueue',{},{kreq:'r9'}],['Диспетчер','Внести звонок','osi','osi','kqueue',{},{kcall:'1'}],
 ['Диспетчер','Ответственность и платная работа','osi','osi','kqueue',{},{kreq:'r3'}],['Диспетчер','«Не исправлено» от жителя','osi','osi','kqueue',{},{kreq:'r11'}],
 ['Диспетчер','Инцидент: наряды, обновление жителям','osi','osi','kinc',{},{kincid:'inc1'}],['Диспетчер','Наряды и плановые работы','osi','osi','kwo',{}],['Диспетчер','Сотрудники, коды, права','osi','osi','kstaff',{}],
 ['Диспетчер','Прайс услуг','osi','osi','kprices',{}],['Диспетчер','Сроки и настройки','osi','osi','ksla',{}],
 ['Бухгалтер','Сверка: неопознанные','acc','osi','krecon',{}],['Бухгалтер','Сверка: квитанции','acc','osi','krecon',{},{rtab:'rc'}],['Бухгалтер','Сверка: споры','acc','osi','krecon',{},{rtab:'ds'}],
 ['Бухгалтер','Сверка: частичные','acc','osi','krecon',{},{rtab:'partial'}],['Бухгалтер','Импорт начислений','acc','osi','kcharges',{}],['Бухгалтер','Должники','acc','osi','kdebt',{}],['Бухгалтер','Расходы: основание и публикация','acc','osi','kexp',{}],
 ['Руководитель','Метрики пилота','osi','osi','kdash',{}],['Руководитель','Предложения и решения','osi','osi','kprops',{}],['Руководитель','Карточка исполнения','osi','osi','kprops',{},{exid:'e1'}]];
const T='sosedi-proto-target'+K.SFX,AUTH='sosedi-proto-authed'+K.SFX;
const RN=Object.fromEntries(Object.entries(ROLE_NAMES).filter(([k])=>K.roles.includes(k)));const SCA=SC.filter(s=>K.roles.includes(s[2]));
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
window.__protoGo=i=>{const s=SCA[i];ls.set(K.RKEY,s[2]);ls.set(T,JSON.stringify({mode:s[3],route:s[4],p:s[5],f:s[6]||{}}));if(s[2]==='newbie')ls.del(AUTH);location.hash=s[3]==='osi'?'#osi':'#app';location.reload()};
window.__protoRole2=r=>{ls.set(K.RKEY,r);ls.set(T,JSON.stringify({mode:['osi','acc'].includes(r)?'osi':'app',route:['osi','acc'].includes(r)?(r==='acc'?'krecon':'kqueue'):'home',p:{},f:{}}));location.hash=['osi','acc'].includes(r)?'#osi':'#app';location.reload()};
window.__protoReset=()=>{if(!confirm('Вернуть демо-данные к исходным?'))return;[K.KEY,AUTH,T,'sosedi-req-draft'].forEach(ls.del);location.reload()};
/* панель */
function bar(){const b=document.createElement('div');b.id='protobar';const groups=[...new Set(SCA.map(s=>s[0]))];
  b.innerHTML=`<style>#protobar{position:fixed;z-index:99;right:12px;bottom:12px;font:13px Inter,system-ui,sans-serif;color:#2B3036}#protobar .pb{background:#fff;border:1px solid #E1E5E8;border-radius:14px;box-shadow:0 8px 30px -12px rgba(43,48,54,.35);padding:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:calc(100vw - 24px)}
  #protobar select,#protobar button{font:inherit;border:1.5px solid #E1E5E8;border-radius:10px;padding:8px 10px;background:#fff;color:#2B3036;min-height:40px}#protobar button.p{background:#1F8770;border-color:#1F8770;color:#fff;font-weight:600}
  #protobar .sc{position:absolute;bottom:64px;right:0;width:min(420px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:#fff;border:1px solid #E1E5E8;border-radius:14px;box-shadow:0 8px 30px -12px rgba(43,48,54,.35);padding:12px}
  #protobar .sc h4{margin:12px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#66707A}#protobar .sc button{display:block;width:100%;text-align:left;border:0;border-radius:8px;padding:8px;min-height:36px}#protobar .sc button:hover{background:#E3F4EF}
  #protobar .tag{font-weight:700;color:#1F8770}@media (prefers-color-scheme: dark){#protobar .pb,#protobar .sc,#protobar select,#protobar button{background:#1C2024;color:#E8EBED;border-color:#33393F}#protobar .sc button:hover{background:#21352F}}</style>
  <div class="sc" hidden>${groups.map(g=>`<h4>${g}</h4>`+SCA.map((s,i)=>s[0]===g?`<button data-i="${i}">${s[1]} <span style="color:#66707A">· ${RN[s[2]]}</span></button>`:'').join('')).join('')}</div>
  <div class="pb"><span class="tag">${K.AUD==='resident'?'Прототип для жителей':K.AUD==='ksk'?'Прототип для КСК':'Прототип'}</span><label style="display:flex;gap:6px;align-items:center">Роль <select aria-label="Роль">${Object.entries(RN).map(([k,v])=>`<option value="${k}" ${k===ROLE?'selected':''}>${v}</option>`).join('')}</select></label>
  <button class="p" data-sc="1">Сценарии</button><button data-reset="1">Сбросить демо</button></div>`;
  document.body.appendChild(b);
  b.querySelector('select').onchange=e=>window.__protoRole2(e.target.value);
  b.querySelector('[data-sc]').onclick=()=>{const s=b.querySelector('.sc');s.hidden=!s.hidden};
  b.querySelector('[data-reset]').onclick=window.__protoReset;
  b.querySelectorAll('.sc button').forEach(x=>x.onclick=()=>window.__protoGo(Number(x.dataset.i)))}
/* вход без SMS */
let AST=null;
const authed=()=>ROLE!=='newbie'||ls.get(AUTH)==='1';
S['auth']=()=>{const st=AST||'choose';const head=`<div style="display:flex;justify-content:center;margin:8px 0 16px">${LOGO(56)}</div>`;
  const back=`<button class="nb" ${ACT('pauth',{v:'choose'})} aria-label="Назад">${I('back',22)}</button>`;
  if(st==='choose')return SCRN({nav:'<div style="height:16px"></div>',body:`${head}<h1 class="h1 center">Вход в Соседи</h1><p class="sub center">Без SMS: подтвердим номер через мессенджер или звонок. Квартиру потом подтвердит КСК.</p>
   <div class="mt3" style="display:grid;gap:10px">${BTN('Войти через Telegram','p',ACT('pauth',{v:'tg'}),'send')}${BTN('Войти через WhatsApp','o',ACT('pauth',{v:'wa'}),'chat')}${BTN('Позвонить на номер Соседей','o',ACT('pauth',{v:'call'}),'phone')}
   ${BTN('Apple, Google или почта','g',ACT('pauth',{v:'email'}),'mail')}</div><p class="xs mut center mt3">Продолжая, вы соглашаетесь на обработку персональных данных. Номер видит только КСК вашего дома.</p>`});
  if(st==='tg')return SCRN({nav:`<div class="nav">${back}<div class="nt">Telegram</div><span></span></div>`,body:`<div class="card f center" style="padding:24px">${TL('send','m',56)}<h2 class="h3 mt2">Откроется бот Соседей</h2><p class="s mt2">Нажмите в нём «Поделиться номером». Telegram передаст подтверждённый номер, код вводить не нужно.</p></div>
   <div class="card mt"><b class="s">В Telegram</b><p class="xs mut mt2">Соседи: «Подтвердите номер, чтобы войти»</p><div class="mt2">${BTN('Поделиться номером','p sm',ACT('pauth',{v:'passkey'}))}</div></div>`,foot:BTN('Открыть Telegram','p',ACT('pauth',{v:'passkey'}),'send')});
  if(st==='wa')return SCRN({nav:`<div class="nav">${back}<div class="nt">WhatsApp</div><span></span></div>`,body:`<div class="card f center" style="padding:24px">${TL('chat','m',56)}<h2 class="h3 mt2">Отправьте готовое сообщение</h2><p class="s mt2">Откроется WhatsApp с текстом «Код входа: 4821». Отправьте его на номер Соседей, и мы увидим ваш номер.</p></div>
   <div class="card wa mt"><b class="s">Ждём сообщение…</b><p class="xs mt2">Обычно это занимает несколько секунд.</p></div>`,foot:`<div class="two">${BTN('Не получается','o',ACT('pauth',{v:'late'}))}${BTN('Открыть WhatsApp','p',ACT('pauth',{v:'passkey'}),'chat')}</div>`});
  if(st==='call')return SCRN({nav:`<div class="nav">${back}<div class="nt">Звонок</div><span></span></div>`,body:`<div class="card f center" style="padding:24px">${TL('phone','m',56)}<h2 class="h3 mt2">Позвоните на номер</h2><div style="font-size:24px;font-weight:700;margin-top:8px">[НОМЕР СОСЕДЕЙ]</div><p class="s mt2">Звонок сбросится сам, это бесплатно. По номеру, с которого вы звоните, мы подтвердим вход.</p></div>
   <div class="card wa mt"><b class="s">Ждём звонок…</b></div>`,foot:`<div class="two">${BTN('Звонок не дошёл','o',ACT('pauth',{v:'late'}))}${BTN('Позвонить','p',ACT('pauth',{v:'passkey'}),'phone')}</div>`});
  if(st==='late')return SCRN({nav:`<div class="nav">${back}<div class="nt">Не получилось</div><span></span></div>`,body:`<h1 class="h2">Подтверждение не пришло</h1><p class="sub">Так бывает при слабой сети. Попробуйте другой способ или попросите помощи.</p>
   <div class="mt" style="display:grid;gap:10px">${BTN('Войти через Telegram','o',ACT('pauth',{v:'tg'}),'send')}${BTN('Позвонить на номер Соседей','o',ACT('pauth',{v:'call'}),'phone')}${BTN('Войти по почте','o',ACT('pauth',{v:'email'}),'mail')}</div>
   <div class="card f mt3"><b class="s">Нужна помощь?</b><p class="xs mt2">Попросите собственника квартиры прислать приглашение или позвоните в диспетчерскую КСК, вас подключат по звонку.</p></div>`});
  if(st==='email')return SCRN({nav:`<div class="nav">${back}<div class="nt">Почта</div><span></span></div>`,body:`${LB('Почта','first')}${FIN('pmail','name@example.com',{type:'email'})}<p class="xs mut mt2">Пришлём ссылку для входа. Номер телефона можно добавить позже, а квартиру подтвердит КСК.</p>
   <div class="mt" style="display:grid;gap:10px">${BTN('Apple','o',ACT('pauth',{v:'passkey'}))}${BTN('Google','o',ACT('pauth',{v:'passkey'}))}</div>`,foot:BTN('Получить ссылку','p',ACT('pauth',{v:'passkey'}))});
  if(st==='passkey')return SCRN({nav:'<div style="height:16px"></div>',body:`<div class="center mt3">${TL('lock','m',64)}<h1 class="h2 mt2">Номер подтверждён</h1><p class="sub">Сохранить ключ доступа на этом телефоне? Дальше будете входить по Face ID или отпечатку, без кодов.</p></div>`,
   foot:`<div style="display:grid;gap:8px">${BTN('Сохранить ключ доступа','p',ACT('pauth',{v:'done'}))}${BTN('Не сейчас','g',ACT('pauth',{v:'done'}))}</div>`});
  return SCRN({body:''})};
A.pauth=el=>{const v=el.dataset.v;if(v==='done'){ls.set(AUTH,'1');AST=null;NAVS.stack=[{r:'ob-city',p:{}}];toast('Вы вошли. Теперь выберите свой дом');R();return}AST=v;R()};
const _appP=appHTML;appHTML=function(){if(!authed())return S['auth']();return _appP()};
/* старт сценария после загрузки данных */
function start(){const raw=ls.get(T);if(!raw)return;let tg;try{tg=JSON.parse(raw)}catch(e){ls.del(T);return}
  const ready=()=>C.ready&&(ROLE==='newbie'||(ZID&&D.loaded.members&&me()));let n=0;
  const iv=setInterval(()=>{if(++n>80){clearInterval(iv);ls.del(T);return}if(!ready())return;clearInterval(iv);ls.del(T);
    if(tg.route==='auth'){AST=tg.p.step||'choose';R();return}
    setMode(tg.mode);if(tg.mode==='osi'){OSEC=tg.route;F={...tg.f};R();return}
    F={...tg.f};NAVS.stack=[{r:'home',p:{}}];if(tg.route!=='home')go(tg.route,tg.p);R()},150)}
/* служебные коды из демо: хеши для входа сотрудников */
async function demoCodes(){const z=window.__protoStore.get('zk/demo');if(!z||Object.keys(z.staff||{}).length)return;const st={};
  for(const [role,code] of [['staff','12345678'],['disp','23456789'],['acc','34567890']]){const h=await sha('demo:staff:'+code);st[h]={role,sup:null,at:Date.now()}}
  window.__protoStore.set('zk/demo',{...z,staff:st});window.__protoPersist()}
window.__protoBoot=()=>{demoCodes();bar();start()};
})();
