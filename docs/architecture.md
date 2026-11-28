# Устройство и модель данных

## Как работает интерфейс

Приложение написано без фреймворка. Каждый экран жителя — функция в объекте `S`, которая по данным возвращает HTML-строку. Шторки снизу лежат в `SHEETS`, разделы кабинета ОСИ в `OS`, разделы модерации в `AD`. Все нажатия обрабатывает один делегированный обработчик: атрибут `data-go` ведёт на экран, `data-act` вызывает функцию из объекта `A`.

Состояние разделено на три части. `D` хранит данные из базы: подписки (`onSnapshot`) складывают туда коллекции и вызывают перерисовку. `F` хранит ввод текущей формы; поля связаны с ним через `data-f`, поэтому перерисовка при новых данных не стирает набранный текст. `NAVS` хранит стек экранов. Перерисовка (`R()`) объединяется через `requestAnimationFrame` и сохраняет фокус, позицию курсора и прокрутку.

Весь пользовательский текст выводится через `esc()`. Это обязательно для любого нового экрана: иначе появится XSS.

Запись в базу всегда идёт через `W(fn, сообщение)`. Обёртка показывает понятную ошибку и возвращает `false`, если запись не прошла. Если после записи экран зависит от только что созданного документа, нужно дождаться его в подписке через `until(() => ...)`, иначе роутер успеет перенаправить пользователя раньше.

## Платформа claude.ai

| Возможность | Для чего |
| --- | --- |
| `db` | общая база документов с подписками в реальном времени |
| `user` | идентификатор пользователя и проверка прав (`canEdit` = модератор) |
| `assets` | загрузка фото, отдача по адресу `/_blob/<id>` |
| `downloads` | протоколы голосований, листовки с кодами, записка на лобовое, выгрузка JSON |
| `sample` | пересказ пропущенных сообщений в чате и заполнение объявления по фото (модель уровня `quick`, `images: true`) |

Идентификаторы документов могут содержать только латиницу, цифры и символы `_ - . ~ : @ +`. Кириллицу в адреса документов не подставлять: её нужно переводить через `slug()` или отпечаток `sha()`.

## Модель данных

### Верхний уровень

| Путь | Что хранит | Кто пишет |
| --- | --- | --- |
| `zk/{zkId}` | ЖК: `guardOn`, `staff{отпечаток кода: {role, sup}}`, `directory[]`, `cityId`, `city`, `name`, `address`, `developer`, `houses[]`, `entrances`, `aptsPerEntrance`, `threshold`, `status` (`active`, `waitlist`, `catalog`), `codes{ключ: {hash, at}}`, `zones[]`, `payInfo`, `totalArea`, `leaguePrize`, `warranty` | модератор, председатель ОСИ |
| `waitlist/{uid}_{ключ}` | заявка в лист ожидания: `zkId` или свободное `name`, `cityId`, `city`, `street`, `ent`, `apt` | житель |
| `platform/settings` | тарифы поднятий, реквизиты Тредо, сборы, партнёр недели, настройки лавки | только модератор |
| `public/zk-{zkId}` | витрина ЖК: оценки, решённые заявки, цитата | председатель ОСИ; читать может любой |
| `votes/{uid}` | голоса в опросах соседей: `{postId: номерВарианта}` | только сам житель |
| `ovotes/{uid}` | голоса в официальных голосованиях: `{ballotId: {c, at, area, apt, zk}}` | только сам житель |
| `acks/{uid}` | участие и отметки: `n_<новость>`, `out_<отключение>` («воды нет»), `gb_<покупка>`, `cr_<сбор>` (сумма), `ev_<событие>` | только сам житель |
| `data/users/{uid}/me` | личное: выбранный ЖК, настройки уведомлений и тихие часы (`ntf`), прочитанные чаты, избранное, напоминания, паспорт квартиры, новоселье, коды подъездов председателя | только сам житель |

Счётчики («сколько отметили», «сколько участвует», «сколько обещали») считаются по документам `acks`, `votes`, `ovotes`, а не хранятся числом. Так два человека, нажавшие одновременно, не затирают друг друга.

### Коллекции внутри ЖК: `zk/{zkId}/...`

| Коллекция | Основные поля |
| --- | --- |
| `members/{uid}` | `name`, `house`, `entrance`, `floor`, `apt`, `carHelper{on, cables, rope, compressor, shovel}`, `supplier`, `area`, `verified`, `via` (`code`, `invite`, `osi`, `admin`), `role` (`resident`, `osi`, `staff`, `disp`, `acc`, `guard`, `supplier`), `owner` (доступ к лицевому счёту), `voter` (право голоса), `plates[]` (нормализованные), `platesShow[]`, `notifyCar`, `helper{on, age, consent}`, `banned` |
| `posts` | `kind` (`giveaway`, `sell`, `wanted`, `rent`, `question`, `lost`, `poll`, `car`), `title`, `text`, `photos[]`, `price`, `oldPrice`, `pickup[]`, `scope` (`all`, `entrance`), `entrance`, `author`, `status` (`active`, `given`, `hidden`, `deleted`), `bumpUntil`, `bumpFree`, `poll{options[], endsAt}`, `reports[]`, `forwarded` |
| `comments` | `post`, `by`, `text` |
| `msgs` | `chat` (`all`, `e<подъезд>`, `dm_<uid>_<uid>`), `from`, `text` |
| `outages` | `title`, `start`, `end`, `entrances[]`, `risers`, `reason`, `tip`, `planned`, `status` |
| `news` | объявления ОСИ: `title`, `when`, `text`, `entrance` |
| `alerts` | «Кто перекрыл»: `plate`, `from`, `to`, `reason`, `text`, `status` (`sent`, `read`, `coming`, `free`), `reply`, `thanks` |
| `masters`, `reviews`, `jobs` | каталог мастеров (`status`, `ad`, `ownerUid`, `prices[]`), отзывы (`rec`, `tags[]`), заявки (`status`: `sent`, `accepted`, `done`, `cancelled`) |
| `osireq` | заявки в ОСИ: `num`, `cat`, `title`, `where`, `house`, `entrance`, `apt`, `joiners[]`, `status`, `timeline[]`, `confirm` |
| `fees` | взнос за месяц, id = `ГГГГ-ММ`: `items[]` (`perM2` или `flat`), `due`, `report` |
| `orders` | всё, что ждёт оплаты: `type` (`fee`, `crowd`, `bump`, `shop`, `biz`, `parking`), `ref`, `by`, `amount`, `status` (`awaiting`, `paid`, `done`, `cancelled`) |
| `ballots` | официальные голосования: `title`, `text`, `deadline`, `quorum`, `docs[]`, `status`, `next` |
| `bookings` | брони зон, id = `<зона>_<дата>_<слот>`, захват через `acquire` против двойной брони |
| `groupbuys`, `events`, `crowd` | совместные покупки со ступенями цены, события сезона, сборы на двор |
| `tasks` | помощь соседей: `kind`, `when`, `reward`, `by`, `taker`, `status`, `photo`, `repeat` |
| `floods` | «Меня затапливает»: `from`, `apt`, `floor`, `entrance`, `house`, `where`, `room`, `to[]` (соседи этажом выше), `replies{uid: {s, at}}`, `status` |
| `claims` | очередь «Хочу забрать»: `post`, `by`, `status` (`active`, `cancelled`, `noshow`, `taken`). Бронь 2 часа вычисляется по времени, без фоновых задач |
| `carhelp` | «Помогите с машиной»: `by`, `type`, `place`, `plate`, `goer`, `status` (`open`, `done`, `cancelled`) |
| `spots` | места во дворе: `kind` (`leaving` живёт 15 минут, `temp` до `until`), `place`, `plate` |
| `gatereq` | вопрос охраны жителю «пропустить?»: `apt`, `svc`, `to[]`, `status` (`pending`, `yes`, `no`, `nobody`) |
| `suppliers`, `coop` | поставщик (каталог, день доставки, дедлайн, окно) и заказы жителей, id заказа = `<поставщик>_<дата доставки>_<uid>` |
| `reqs` | обращения жителей и звонков: `num`, `by`, `source` (`app`, `call`), `place`, `cat`, `house`, `entrance`, `apt`, `status` (`new`, `accepted`, `work`, `access`, `materials`, `done`, `reopened`, `confirmed`, `rejected`, `cancelled`; `autoclosed` через 3 дня после `done`), `incident`, `resp` (`common`, `apt`), `reactBy`, `dueOrig`, `dueBy`, `reschedules[]`, `events[]`, `rating`, срочность: `express`, `expressDue`, `expressSum`, `expressPay`, `expressPending`, `expressRefunded` |
| `incidents` | общие проблемы дома: `title`, `place`, `zones`, `emergency`, `nextUpdate`, `updates[]`, `status` (`open`, `resolved`) |
| `wos` | наряды: `kind` (`req`, `inc`, `plan`, `paid`), `ref`, `assignee`, `dueBy`, `checklist[]`, `photos[]`, `status`, `repeat` для плановых |
| `upsell` | платная работа после диагностики: `req`, `title`, `price`, `slots[]`, `status`, `extras[]` (допработы с отдельным согласием) |
| `charges`, `bank`, `receipts`, `disputes`, `dunning` | начисления по квартире и периоду (id `<ГГГГ-ММ>_<дом-кв>`, `corrections[]`), операции выписки (id — отпечаток строки, поэтому повторный импорт не удваивает), квитанции жителей, споры, напоминания |
| `expenses` | расходы дома: `period`, `plan`, `fact`, `basis{type, ref, file, label}`, `published`; без основания выше порога не публикуются |
| `props`, `execs` | предложения жителей с поддержкой и карточки исполнения решений: `budget`, `spent`, `dueOrig`, `dueBy`, `stages[]`, `protocol`, `act` |
| `payments` | оплаты в приложении: `kind` (`charges`, `upsell`, `express`), `ref`, `sum`, `method`, `status` (`created`, `pending`, `paid`, `failed`, `refunded`), `code` для назначения перевода. Режим `zk.payMode`: `manual` — перевод и подтверждение бухгалтером, `demo` — имитация провайдера в прототипе |
| `biz`, `parking`, `leads`, `offers`, `shop`, `passes`, `invites` | бизнес соседей, аренда мест, лиды на ремонт и предложения подрядчиков, лавка, гостевые пропуска, приглашения |

## Подтверждение адреса

Председатель выпускает шестизначные коды на каждый подъезд (а если в ЖК несколько домов, то на каждую пару «дом-подъезд», ключ `<дом>-<подъезд>`). В документ ЖК пишется только отпечаток `sha256(zkId:ключ:код)`, сами коды видит только председатель в своих личных данных и в листовках. После трёх неверных попыток ввод блокируется на 10 минут на стороне интерфейса. Второй способ — ссылка-приглашение от уже подтверждённого соседа.
