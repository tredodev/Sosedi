/* Демо-данные прототипа: ЖК из трёх домов, все роли и состояния сценариев из ТЗ v1.0.
   Суммы и имена — демонстрационные, не реальные данные. */
window.__protoSeed=function(){const S=window.__protoStore;if(S.has('zk/demo'))return;
const t=Date.now(),H=3600000,Dy=86400000,Z='zk/demo/';
const put=(p,d)=>S.set(p,d);
const svg=(txt,bg)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="${bg}"/><text x="160" y="128" font-family="Inter,Arial" font-size="22" text-anchor="middle" fill="#2B3036">${txt}</text></svg>`);
[['a_before','Фото до ремонта','#ECEEF0'],['a_after','Фото после ремонта','#E3F4EF'],['a_proto','Протокол собрания, PDF','#F1F2F4'],['a_rcpt','Квитанция об оплате','#FFF4DE'],['a_board','Акт замены платы','#F1F2F4'],['a_leak','Фото протечки','#ECEEF0']].forEach(([id,tx,bg])=>put('_assets/'+id,{url:svg(tx,bg)}));
const per=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')};
const day=d=>{const x=new Date(d);return per(d)+'-'+String(x.getDate()).padStart(2,'0')};
const P1=per(t-32*Dy),P2=per(t);
put('zk/demo',{name:'Тестовый',cityId:'almaty',city:'Алматы',address:'демо-ЖК для прототипа',houses:['1','2','3'],entrances:3,aptsPerEntrance:60,threshold:30,status:'active',codes:{},zones:[],
  dispPhone:'+7 (727) 000-00-00',payInfo:'Получатель: КСК «Тестовый»\nБИН: [БИН]\nIBAN: [IBAN]\nБанк: [БАНК]',expThreshold:100000,payMode:'demo',expressOn:true,expressPrice:3000,expressHours:3,expressReact:30,
  prices:[{t:'Замена подводки смесителя',price:6000,warranty:'6 месяцев'},{t:'Замена сифона',price:4500,warranty:'6 месяцев'},{t:'Регулировка окна',price:5000,warranty:'3 месяца'}],sla:{},staff:{},directory:[{t:'Аварийная служба КСК',phone:'+7 (727) 000-00-00',note:'круглосуточно'},{t:'Лифтовая служба',phone:'+7 (727) 000-00-01'}]});
const mem=(id,o)=>put(Z+'members/'+id,{plates:[],platesShow:[],notifyCar:true,joinedAt:t-60*Dy,verified:true,role:'resident',...o});
mem('u_res',{name:'Камила',house:'2',entrance:1,floor:5,apt:'34',area:68,owner:true,voter:true});
mem('u_ten',{name:'Тимур',house:'2',entrance:1,floor:3,apt:'12',owner:false});
mem('u_nb',{name:'Ерлан',house:'2',entrance:2,floor:6,apt:'38',owner:true,carHelper:{on:true,cables:true}});
mem('u_n2',{name:'Дана',house:'2',entrance:2,floor:2,apt:'41',owner:true});
mem('u_n3',{name:'Асель',house:'1',entrance:1,floor:4,apt:'17',owner:true});
mem('u_staff',{name:'Болат, сантехник',role:'staff',via:'staff',entrance:0,apt:''});
mem('u_staff2',{name:'Сергей, электрик',role:'staff',via:'staff',entrance:0,apt:''});
mem('u_osi',{name:'Айгуль, председатель',role:'osi',house:'1',entrance:1,apt:'1',owner:true});
mem('u_acc',{name:'Гульнар, бухгалтер',role:'acc',via:'staff',entrance:0,apt:''});
['u_res','u_ten','u_nb','u_staff','u_osi','u_acc','u_admin'].forEach(u=>put('data/users/'+u+'/me',{zk:'demo',ntf:{},nseen:0}));
const ev=(tx,at,by='u_osi')=>({t:tx,at,by});
const rq=(id,o)=>put(Z+'reqs/'+id,{house:'2',entrance:1,floor:null,photos:[],source:'app',caller:'',resp:null,reschedules:[],events:[],incident:null,...o});
/* инцидент: лифт 2 подъезда */
put(Z+'incidents/inc1',{num:'118',title:'Не работает лифт, 2 подъезд',place:'lift',house:'2',entrance:'2',cat:'lift',emergency:true,zones:'2 подъезд, пассажирский лифт',nextUpdate:t+2*H,
  updates:[{t:'Лифтовая служба провела диагностику: неисправна плата управления. Замена сегодня до 18:00.',at:t-H,by:'u_osi'}],status:'open',at:t-5*H});
put(Z+'incidents/inc2',{num:'117',title:'Не горит свет на 3 этаже, 1 подъезд',place:'entrance',house:'1',entrance:'1',cat:'light',emergency:false,zones:'1 подъезд, 3 этаж',nextUpdate:null,updates:[{t:'Проблема решена',at:t-9*Dy,by:'u_osi'}],status:'resolved',resolvedAt:t-9*Dy,at:t-10*Dy});
/* обращения жителя Камилы */
rq('r1',{num:'4521',by:'u_res',apt:'34',floor:5,place:'apt',cat:'heat',text:'Не греет батарея в спальне',status:'done',resp:'common',respNote:'Завоздушен стояк',reactBy:t-3*Dy,dueOrig:t-2*Dy,dueBy:t-4*H,acceptedAt:t-4*Dy+H,doneAt:t-3*H,at:t-4*Dy,
  reschedules:[{from:t-2*Dy,to:t-4*H,reason:'Ждали кран Маевского нужного размера',at:t-2*Dy,by:'u_staff'}],
  events:[ev('Обращение отправлено',t-4*Dy,'u_res'),ev('Принято диспетчером',t-4*Dy+H),ev('Назначен исполнитель: Болат, сантехник',t-4*Dy+H),ev('Срок перенесён: ждали кран Маевского нужного размера',t-2*Dy,'u_staff'),ev('Работа выполнена, фото приложено. Проверьте результат',t-3*H,'u_staff')]});
rq('r2',{num:'4530',by:'u_res',apt:'34',entrance:'2',place:'lift',cat:'lift',text:'У меня то же: не работает лифт, 2 подъезд',status:'work',incident:'inc1',reactBy:t-4*H,dueOrig:t+3*H,dueBy:t+3*H,acceptedAt:t-4*H,at:t-4.5*H,events:[ev('Обращение отправлено',t-4.5*H,'u_res'),ev('Объединено в общую проблему дома',t-4*H)]});
rq('r3',{num:'4533',by:'u_res',apt:'34',place:'apt',cat:'plumb',text:'Течёт под раковиной на кухне',status:'work',resp:'apt',respNote:'Протекает гибкая подводка смесителя. Общий стояк в порядке.',reactBy:t-20*H,dueOrig:t+Dy,dueBy:t+Dy,acceptedAt:t-22*H,at:t-Dy,photos:['a_leak'],
  events:[ev('Обращение отправлено',t-Dy,'u_res'),ev('Принято диспетчером',t-22*H),ev('Ответственность: работа внутри квартиры. Протекает гибкая подводка смесителя',t-3*H),ev('Предложена платная работа по желанию: Замена подводки смесителя',t-3*H)]});
rq('r4',{num:'4401',by:'u_res',apt:'34',place:'entrance',cat:'clean',text:'Грязно в лифтовом холле 5 этажа',status:'confirmed',rating:5,reactBy:t-40*Dy,dueOrig:t-38*Dy,dueBy:t-38*Dy,acceptedAt:t-40*Dy+H,doneAt:t-39*Dy,closedAt:t-39*Dy,at:t-40*Dy,events:[ev('Обращение отправлено',t-40*Dy,'u_res'),ev('Работа выполнена',t-39*Dy,'u_staff'),ev('Житель подтвердил: исправлено',t-39*Dy,'u_res')]});
rq('r5',{num:'4412',by:'u_res',apt:'34',place:'yard',cat:'other',text:'Машина соседа стоит на газоне',status:'rejected',rejectReason:'Вне ответственности КСК: воспользуйтесь «Кто перекрыл авто»',reactBy:t-20*Dy,dueOrig:t-15*Dy,dueBy:t-15*Dy,closedAt:t-20*Dy,at:t-20*Dy,events:[ev('Обращение отправлено',t-20*Dy,'u_res'),ev('Отклонено: вне ответственности КСК',t-20*Dy)]});
/* арендатор: нужен доступ */
rq('r6',{num:'4535',by:'u_ten',apt:'12',floor:3,place:'apt',cat:'plumb',text:'Капает со стояка в ванной',status:'access',resp:'common',reactBy:t-6*H,dueOrig:t+Dy,dueBy:t+Dy,acceptedAt:t-6*H,at:t-7*H,events:[ev('Обращение отправлено',t-7*H,'u_ten'),ev('Назначен исполнитель: Болат, сантехник',t-6*H),ev('Мастеру нужен доступ, выберите время',t-2*H,'u_staff')]});
/* соседи по инциденту и очередь диспетчера */
['u_nb','u_n2'].forEach((u,i)=>rq('r7'+i,{num:String(4526+i),by:u,apt:i?'41':'38',entrance:'2',place:'lift',cat:'lift',text:i?'Лифт стоит на 1 этаже':'Лифт не едет',status:'work',incident:'inc1',reactBy:t-4*H,dueOrig:t+3*H,dueBy:t+3*H,acceptedAt:t-4*H,at:t-5*H,events:[ev('Объединено в общую проблему дома',t-4*H)]}));
rq('r8',{num:'4524',by:'call',caller:'Сауле, кв. 52',apt:'52',entrance:'2',place:'lift',cat:'lift',source:'call',text:'Звонок: лифт застрял, людей нет',status:'work',incident:'inc1',reactBy:t-4*H,dueOrig:t+3*H,dueBy:t+3*H,acceptedAt:t-4*H,at:t-5*H,events:[ev('Обращение принято по телефону',t-5*H)]});
rq('r9',{num:'4536',by:'call',caller:'Арман',house:'2',entrance:'1',apt:'',place:'entrance',cat:'leak',source:'call',text:'Протечка у лифта на 5 этаже',status:'new',reactBy:t-12*60000,dueOrig:t+6*H,dueBy:t+6*H,at:t-72*60000,events:[ev('Обращение принято по телефону',t-72*60000)]});
rq('r10',{num:'4537',by:'u_n3',house:'1',apt:'17',place:'entrance',cat:'door',text:'Не закрывается дверь подъезда',status:'new',reactBy:t+3*H,dueOrig:t+3*Dy,dueBy:t+3*Dy,at:t-40*60000,events:[ev('Обращение отправлено',t-40*60000,'u_n3')]});
rq('r11',{num:'4510',by:'u_n2',apt:'41',entrance:'2',place:'yard',cat:'clean',text:'Мусор у контейнеров',status:'reopened',reopens:1,reopenAt:t-3*H,reopenReason:'Убрали только половину',reactBy:t-3*Dy,dueOrig:t-Dy,dueBy:t-Dy,acceptedAt:t-3*Dy,doneAt:t-Dy,at:t-3*Dy,events:[ev('Работа выполнена',t-Dy,'u_staff'),ev('Возвращено в работу: Убрали только половину',t-3*H,'u_n2')]});
rq('r12',{num:'4498',by:'u_nb',apt:'38',entrance:'2',place:'entrance',cat:'door',text:'Скрипит дверь лифта',status:'done',reactBy:t-6*Dy,dueOrig:t-4*Dy,dueBy:t-4*Dy,acceptedAt:t-6*Dy,doneAt:t-4*Dy-2*H,at:t-6*Dy,events:[ev('Работа выполнена',t-4*Dy-2*H,'u_staff')]});
/* история для главной метрики: закрыто больше 7 дней назад */
[[10,true,0],[12,true,0],[15,false,0],[18,true,1],[20,true,0]].forEach(([d,inTime,reop],i)=>rq('rh'+i,{num:String(4300+i),by:'u_n3',house:'1',apt:'17',place:'entrance',cat:'light',text:'Перегорела лампа',status:'confirmed',reopens:reop,reactBy:t-d*Dy+4*H,dueOrig:t-d*Dy+Dy,dueBy:t-d*Dy+Dy,acceptedAt:t-d*Dy+H,doneAt:t-d*Dy+(inTime?12*H:2*Dy),closedAt:t-d*Dy+2*Dy,at:t-d*Dy,events:[]}));
/* наряды */
const wo=(id,o)=>put(Z+'wos/'+id,{checklist:[],photos:[],status:'assigned',house:'2',entrance:'',apt:'',at:t-Dy,...o});
wo('w1',{num:'201',kind:'inc',ref:'inc1',title:'Диагностика лифта',assignee:'u_staff2',assigneeName:'Сергей, электрик',dueBy:t-3*H,status:'done',doneAt:t-3.5*H,photos:['a_board'],entrance:'2',place:'lift'});
wo('w2',{num:'202',kind:'inc',ref:'inc1',title:'Замена платы управления',assignee:'u_staff2',assigneeName:'Сергей, электрик',dueBy:t+3*H,status:'work',entrance:'2',place:'lift',checklist:[{t:'Отключить питание',d:true},{t:'Заменить плату',d:false},{t:'Пуск и проверка',d:false}]});
wo('w3',{num:'198',kind:'req',ref:'r1',title:'Не греет батарея в спальне',assignee:'u_staff',assigneeName:'Болат, сантехник',dueBy:t-4*H,status:'done',doneAt:t-3*H,photos:['a_before','a_after'],entrance:1,apt:'34',place:'apt'});
wo('w4',{num:'203',kind:'req',ref:'r6',title:'Капает со стояка в ванной',assignee:'u_staff',assigneeName:'Болат, сантехник',dueBy:t+Dy,status:'access',reason:'Нет доступа в квартиру',entrance:1,apt:'12',place:'apt',checklist:[{t:'Диагностика',d:false},{t:'Устранить',d:false},{t:'Проверить',d:false}]});
wo('w5',{num:'204',kind:'req',ref:'r11',title:'Мусор у контейнеров: повторно',assignee:'u_staff',assigneeName:'Болат, сантехник',dueBy:t-H,status:'assigned',place:'yard'});
wo('w6',{num:'205',kind:'plan',ref:null,title:'Осмотр насосной',assignee:'u_staff',assigneeName:'Болат, сантехник',dueBy:t+5*H,repeat:30,place:'entrance',checklist:[{t:'Давление в системе',d:false},{t:'Утечки',d:false},{t:'Шум насосов',d:false}]});
wo('w7',{num:'206',kind:'paid',ref:'up2',refReq:'r13',title:'Замена сифона',assignee:'u_staff',assigneeName:'Болат, сантехник',dueBy:t+Dy,slot:'Завтра 10:00–12:00',price:4500,entrance:2,apt:'38',place:'apt'});
rq('r13',{num:'4529',by:'u_nb',apt:'38',entrance:2,place:'apt',cat:'plumb',text:'Плохо уходит вода в раковине',status:'work',resp:'apt',respNote:'Засор сифона внутри квартиры',reactBy:t-Dy,dueOrig:t+2*Dy,dueBy:t+2*Dy,acceptedAt:t-Dy,at:t-Dy-H,events:[ev('Житель согласовал платную работу: Замена сифона, Завтра 10:00–12:00',t-5*H,'u_nb')]});
put(Z+'upsell/up1',{req:'r3',title:'Замена подводки смесителя',price:6000,warranty:'6 месяцев',master:'u_staff',masterName:'Болат, сантехник',slots:['Завтра 10:00–12:00','Завтра 18:00–20:00'],cancel:'Отмена бесплатно до начала визита.',status:'sent',extras:[],at:t-3*H});
put(Z+'upsell/up2',{req:'r13',title:'Замена сифона',price:4500,warranty:'6 месяцев',master:'u_staff',masterName:'Болат, сантехник',slots:['Завтра 10:00–12:00'],slot:'Завтра 10:00–12:00',status:'accepted',extras:[{t:'Замена гофры',price:2000,status:'proposed',at:t-H}],at:t-6*H});
/* деньги */
const ch=(p,house,apt,extra=[])=>put(Z+'charges/'+p+'_'+house+'-'+apt,{period:p,house,apt,key:house+'-'+apt,items:[{t:'Содержание дома',sum:12500},{t:'Капитальный ремонт',sum:4200},{t:'Уборка и вывоз',sum:1800}],corrections:extra,at:t-15*Dy,by:'u_acc'});
[['2','34'],['2','12'],['2','38'],['2','41'],['1','17'],['1','1']].forEach(([h,a])=>{ch(P1,h,a);ch(P2,h,a,h==='2'&&a==='34'?[{t:'Уборка и вывоз',sum:-1800,reason:'по обращению жителя: уборка начислена дважды',by:'u_acc',at:t-2*Dy}]:[])});
const bk=(id,o)=>put(Z+'bank/'+id,{payer:'',at:t-10*Dy,by:'u_acc',...o});
bk('b1',{date:day(t-30*Dy),sum:18500,purpose:'кв 34 д2 октябрь',key:'2-34',status:'matched'});
bk('b2',{date:day(t-29*Dy),sum:18500,purpose:'кв 38 дом 2',key:'2-38',status:'matched'});
bk('b3',{date:day(t-5*Dy),sum:10000,purpose:'кв 38 д2 ноябрь',key:'2-38',status:'matched'});
bk('b4',{date:day(t-3*Dy),sum:18500,purpose:'оплата за ноябрь Аманова',payer:'Аманова А.',key:null,status:'unknown'});
bk('b5',{date:day(t-2*Dy),sum:18500,purpose:'ОСИ взнос',payer:'Иванов И.',key:null,status:'unknown'});
bk('b6',{date:day(t-28*Dy),sum:18500,purpose:'кв 17 дом 1',key:'1-17',status:'matched'});
bk('b7',{date:day(t-4*Dy),sum:18500,purpose:'кв 17 д1 ноябрь',key:'1-17',status:'matched'});
put(Z+'receipts/rc1',{by:'u_res',key:'2-34',house:'2',apt:'34',sum:16700,date:day(t-Dy),photo:'a_rcpt',status:'review',at:t-Dy});
put(Z+'disputes/d1',{by:'u_res',key:'2-34',house:'2',apt:'34',period:P2,item:'Уборка и вывоз',text:'Уборку начислили дважды: в содержании и отдельной строкой',status:'answered',answer:'Вы правы, строка уборки входит в содержание. Сделали корректировку.',corr:-1800,ansAt:t-2*Dy,at:t-4*Dy});
put(Z+'disputes/d2',{by:'u_nb',key:'2-38',house:'2',apt:'38',period:P2,item:'Капитальный ремонт',text:'Почему капремонт вырос?',status:'open',at:t-Dy});
put(Z+'dunning/dn1',{key:'2-41',at:t-10*Dy,by:'u_acc'});
/* расходы */
const ex=(id,o)=>put(Z+'expenses/'+id,{at:t-5*Dy,note:'',...o});
ex('x1',{period:P1,title:'Замена платы лифта, 2 подъезд',plan:0,fact:320000,basis:{type:'wo',ref:'w1',label:'Наряд 201',file:'a_board'},note:'Внеплановая замена после аварии',published:true});
ex('x2',{period:P1,title:'Освещение у 2 подъезда, аванс',plan:250000,fact:250000,basis:{type:'exec',ref:'e1',label:'Решение собрания'},published:true});
ex('x3',{period:P1,title:'Уборка подъездов',plan:180000,fact:180000,basis:{type:'contract',label:'Договор с клининговой компанией'},published:true});
ex('x4',{period:P2,title:'Ремонт ворот, дом 1',plan:60000,fact:140000,basis:null,note:'',published:false});
/* решения */
put(Z+'props/pr1',{by:'u_nb',title:'Освещение у 2 подъезда',text:'Вечером у подъезда темно, дети возвращаются с тренировок.',support:['u_nb','u_res','u_n2','u_ten'],status:'decided',answer:'Вопрос вынесен на собрание, решение принято.',estimate:500000,answeredAt:t-40*Dy,at:t-50*Dy});
put(Z+'props/pr2',{by:'u_res',title:'Камеры в лифтах',text:'После ремонта лифта хочется понимать, кто портит кнопки.',support:['u_res','u_n2'],status:'open',at:t-3*Dy});
put(Z+'props/pr3',{by:'u_n3',title:'Велопарковка у 1 подъезда',text:'Велосипеды стоят в холле.',support:['u_n3','u_nb','u_res'],status:'answered',answer:'Согласуем место с советом дома, ответим до конца месяца.',estimate:150000,answeredAt:t-Dy,at:t-6*Dy});
put(Z+'execs/e1',{title:'Освещение у 2 подъезда',owner:'Айгуль, председатель',budget:500000,spent:250000,dueBy:t+20*Dy,dueOrig:t+20*Dy,protocol:'a_proto',stages:[{t:'Договор с подрядчиком',st:'done'},{t:'Монтаж светильников',st:'work'},{t:'Приёмка советом дома',st:'wait'}],status:'work',at:t-30*Dy});
rq('r14',{num:'4538',by:'u_nb',apt:'38',entrance:2,floor:6,place:'apt',cat:'door',text:'Не закрывается входная дверь квартиры, сломан замок',status:'work',resp:'apt',respNote:'Замок входной двери квартиры',
  reactBy:t-5*H,dueOrig:t+2*Dy,dueBy:t-H,acceptedAt:t-5*H,at:t-5.5*H,express:true,expressAt:t-4*H,expressPay:'pay1',expressSum:3000,expressPending:false,expressDue:t-H,
  events:[ev('Обращение отправлено',t-5.5*H,'u_nb'),ev('Оформлена срочная обработка вне очереди: мастер до '+new Date(t-H).toTimeString().slice(0,5),t-4*H,'u_nb'),ev('Назначен исполнитель: Болат, сантехник',t-3.5*H)]});
wo('w8',{num:'207',kind:'req',ref:'r14',title:'Сломан замок входной двери',assignee:'u_staff',assigneeName:'Болат, сантехник',dueBy:t-H,entrance:2,apt:'38',place:'apt'});
put(Z+'payments/pay1',{by:'u_nb',kind:'express',ref:'r14',key:'2-38',house:'2',apt:'38',sum:3000,method:'kaspi',status:'paid',paidAt:t-4*H,at:t-4*H});
put(Z+'payments/pay2',{by:'u_n2',kind:'charges',ref:null,key:'2-41',house:'2',apt:'41',sum:18500,method:'transfer',status:'pending',code:'K7Q2PX',photo:'a_rcpt',at:t-6*H});
put('data/users/u_osi/me',{zk:'demo',ntf:{},nseen:0,staffCodes:{demo_staff:'12345678',demo_disp:'23456789',demo_acc:'34567890'}});
window.__protoPersist();};
window.__protoSeed();
