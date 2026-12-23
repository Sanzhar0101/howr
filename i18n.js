// Языки Howr: русский, казахский, английский. Выбор хранится в howr.lang.
// t('ключ', {x: 1}) — текст на текущем языке; {x} в строке заменяется значением.

export const LANGS = { ru: 'Рус', kk: 'Қаз', en: 'Eng' };
export const LANG_KEY = 'howr.lang';
export const THEME_KEY = 'howr.theme';

function readLang() {
  try {
    const saved = globalThis.localStorage?.getItem(LANG_KEY);
    if (saved && LANGS[saved]) return saved;
  } catch { /* хранилище закрыто: язык по умолчанию */ }
  return 'ru';
}

export const lang = readLang();
export const locale = { ru: 'ru', kk: 'kk', en: 'en-GB' }[lang];

const D = {
  ru: {
    slogan: 'У тебя есть время. Мы покажем где',
    days: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
    h: 'ч',
    kind_sleep: 'Сон', kind_study: 'Учёба', kind_work: 'Работа', kind_goal: 'Цель', kind_gym: 'Зал', kind_food: 'Питание', kind_rest: 'Отдых', kind_phone: 'Телефон', kind_other: 'Другое',
    default_goal: 'Экзамен',
    // главный экран
    expand: 'Раскрыть неделю', collapse: 'Свернуть неделю', today_tasks: 'Дела на сегодня', menu: 'Меню', close: 'Закрыть', back: 'Назад',
    ideal: 'Идеал', ideal_aria: 'Пример идеального дня', week_aria: 'Твоя неделя полосами',
    cap_ideal_b: 'Твоя идеальная', cap_ideal: 'таблица', cap_week_b: 'Твоя неделя', cap_week: 'заполняется, когда ты добавляешь дела',
    open168: 'Открыть 168 часов недели', tap: 'нажми',
    plan_prefix: 'План: ', open_day: 'Открыть {day}',
    vessel_filling: 'Сосуд уже наливается', today_at: 'Сегодня в {time}', left: 'осталось {n}',
    fill_vessel: 'Заполни сосуд, и самолёт полетит дальше', open_vessel: 'Открыть сосуд',
    do_it: 'Сделаешь, и самолёт полетит дальше', cancel: 'Отменить',
    found: 'Нашлось время', found_when: 'Сегодня с {from} до {to}. Обычно его забирает телефон', give: 'Отдать {goal}',
    open_today: 'Открыть сегодня', empty_soft: 'Твоя таблица пока пустая', empty_mid: 'Начни с одного дела', empty_hint: 'Добавь дело в сосуд — и таблица начнёт заполняться',
    all_full: 'Все сосуды полные', all_done: 'На сегодня всё', tomorrow: 'Завтра продолжим',
    done_today: 'Сегодня сделано', of: '{a} из {b}', pour: 'Наливай сосуды — и таблица закрасится',
    track_text: '{done}{plan} из {week} ч', track_aria: '{goal}: {text} за неделю. Открыть полёт к цели',
    // полёт
    f_goal: 'Цель: {n} {word}', f_target: 'Цель', f_landing: 'Посадка', f_arrived: 'Долетел!', f_unknown: 'Пока неизвестно',
    f_all: 'Все часы сделаны.', f_first: 'Отдай цели первый час, и появится дата. По часу в день сядешь {date}.',
    f_pace: 'Сейчас темп {n} {word} в неделю. Добавишь час в день и сядешь {date}.', route_aria: 'Пройдено {n} процентов пути', f_create: 'Создать цель', f_change: 'Изменить цель',
    f_done: 'сделано', f_left: 'осталось',
    // день
    no_time: 'без времени', read_fail: 'Не удалось прочитать дела. Копия сохранена, начинаем с чистого дня.',
    save_fail: 'Не удалось сохранить. Проверь, не включён ли приватный режим.',
    d_total_aria: 'Свободно {free} из 24 часов, сделано {done} из {used}', d_empty: 'День пока пустой', d_all: 'Всё сделано', d_sum: 'Сделано {done} из {used} ч',
    v_full: 'Сделано, {n} ч', v_part: 'Сделано {done} из {all} часов', v_aria: '{name}, {range}. Стрелки: сделано, Enter: настройки',
    plane_flew: 'Самолёт пролетел ещё {n} ч к цели', today: 'Сегодня', free_h: 'ч свободно', add_task: 'Дело',
    d_help: 'Тяни сосуд вверх — сколько сделал. Доверху — дело готово. Нажми — настройки.',
    s_end_over: 'не помещается до полуночи', s_until: 'до {t}', s_left: 'В сутках останется {n} ч', s_none: 'Столько часов в сутках уже нет',
    s_new: 'Новое дело', s_task: 'Дело', s_add: 'Добавить', s_save: 'Сохранить', s_undone: 'Ещё не сделано', s_full: 'Сделано полностью',
    s_no_time: 'Без времени', all_busy: 'Все 24 часа уже заняты.', removed: '«{name}» удалено', undo: 'Вернуть', undo_fail: 'Вернуть не получилось: это время уже занято.',
    s_what: 'Что делаем', s_kind: 'Вид дела', s_how: 'Сколько', s_less: 'Меньше на полчаса', s_more: 'Больше на полчаса', s_start: 'Начало', s_delete: 'Удалить',
    // проверки дел
    e_name: 'Напиши, что будешь делать.', e_kind: 'Выбери вид дела.', e_half: 'Нужно хотя бы полчаса.', e_free: 'В сутках осталось только {n} ч.',
    e_start: 'Проверь время начала.', e_midnight: 'Дело не помещается до полуночи.', e_busy: 'В это время уже стоит «{name}».',
    // профиль
    p_title: 'Профиль', p_sub: 'Твоя цель — от неё считается полёт', p_name: 'Как тебя зовут', p_name_ph: 'Можно не писать',
    p_goal: 'К какой цели летим', p_goal_ph: 'Экзамен, IELTS, права…', p_total: 'Всего часов', p_week: 'В неделю', p_before: 'Уже сделано до Howr',
    p_hint: 'Пока стоит цель по умолчанию: {goal}, {total} ч, {week} в неделю. Впиши свою.', p_ok_name: 'Готово, {name}. Летим к «{goal}»', p_ok: 'Готово. Летим к «{goal}»',
    pe_name: 'Имя — не длиннее 30 букв.', pe_goal: 'Напиши, к какой цели летим.', pe_goal_len: 'Название цели — не длиннее 20 букв.',
    pe_total: 'Сколько всего часов нужно: целое число от 1 до 10 000.', pe_week: 'Часов в неделю: целое число от 1 до 112.', pe_before: 'Уже сделано: от 0 до всех часов цели.',
    // 168
    h168: '168 часов', g_week: 'Неделя {a}–{b}', g_lead: 'Сон забирает <b>56</b>.<br>Остальные <b class="g-mine">112 часов</b> — твои.',
    g_aria: 'Неделя: 7 дней по 24 часа. 8 часов сна в каждом дне, 16 часов твои.', g_sleep: 'Сон, 8 ч в день', g_mine: 'Твоё время', g_now: 'Сейчас',
    g_tip: 'Каждая точка — час твоей недели. Мы покажем, куда уходят белые.',
    // меню
    m_week: 'Неделя', m_today: 'Сегодня', m_168: '168 часов', m_flight: 'Полёт к цели', m_profile: 'Профиль',
    m_theme: 'Тема', m_light: 'Светлая', m_dark: 'Тёмная', m_lang: 'Язык', foot: 'У тебя есть время.<br>Мы покажем где.',
    noscript: 'Чтобы Howr заработал, включи JavaScript в браузере.',
  },
  kk: {
    slogan: 'Сенің уақытың бар. Біз қайда екенін көрсетеміз',
    days: ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сн', 'Жс'],
    h: 'сағ',
    kind_sleep: 'Ұйқы', kind_study: 'Оқу', kind_work: 'Жұмыс', kind_goal: 'Мақсат', kind_gym: 'Спортзал', kind_food: 'Тамақ', kind_rest: 'Демалыс', kind_phone: 'Телефон', kind_other: 'Басқа',
    default_goal: 'Емтихан',
    expand: 'Аптаны ашу', collapse: 'Аптаны жию', today_tasks: 'Бүгінгі істер', menu: 'Мәзір', close: 'Жабу', back: 'Артқа',
    ideal: 'Идеал', ideal_aria: 'Мінсіз күннің үлгісі', week_aria: 'Сенің аптаң жолақтармен',
    cap_ideal_b: 'Сенің мінсіз', cap_ideal: 'кестең', cap_week_b: 'Сенің аптаң', cap_week: 'іс қосқан сайын толады',
    open168: 'Аптаның 168 сағатын ашу', tap: 'бас',
    plan_prefix: 'Жоспар: ', open_day: '{day} ашу',
    vessel_filling: 'Ыдыс толып жатыр', today_at: 'Бүгін {time}', left: '{n} қалды',
    fill_vessel: 'Ыдысты толтыр — ұшақ әрі қарай ұшады', open_vessel: 'Ыдысты ашу',
    do_it: 'Орындасаң, ұшақ әрі қарай ұшады', cancel: 'Болдырмау',
    found: 'Уақыт табылды', found_when: 'Бүгін {from}:00-ден {to}:00-ге дейін. Әдетте оны телефон алады', give: '{goal} үшін беру',
    open_today: 'Бүгінді ашу', empty_soft: 'Кестең әзірге бос', empty_mid: 'Бір істен баста', empty_hint: 'Ыдысқа іс қос — кесте толтырыла бастайды',
    all_full: 'Барлық ыдыс толы', all_done: 'Бүгінге осы жетеді', tomorrow: 'Ертең жалғастырамыз',
    done_today: 'Бүгін орындалды', of: '{b} ішінен {a}', pour: 'Ыдыстарды толтыр — кесте боялады',
    track_text: '{week} сағ ішінен {done}{plan}', track_aria: '{goal}: аптада {text}. Мақсатқа ұшуды ашу',
    f_goal: 'Мақсат: {n} {word}', f_target: 'Мақсат', f_landing: 'Қону', f_arrived: 'Жеттің!', f_unknown: 'Әзірге белгісіз',
    f_all: 'Барлық сағат орындалды.', f_first: 'Мақсатқа алғашқы сағатты бер — күні пайда болады. Күніне бір сағаттан {date} қонасың.',
    f_pace: 'Қазір аптасына {n} {word}. Күніне бір сағат қоссаң, {date} қонасың.', route_aria: 'Жолдың {n} пайызы өтілді', f_create: 'Мақсат құру', f_change: 'Мақсатты өзгерту',
    f_done: 'орындалды', f_left: 'қалды',
    no_time: 'уақытсыз', read_fail: 'Істерді оқу мүмкін болмады. Көшірмесі сақталды, күнді таза бастаймыз.',
    save_fail: 'Сақтау мүмкін болмады. Жасырын режим қосулы емес пе, тексер.',
    d_total_aria: '24 сағаттың {free} бос, {used} ішінен {done} орындалды', d_empty: 'Күн әзірге бос', d_all: 'Бәрі орындалды', d_sum: '{used} сағ ішінен {done} орындалды',
    v_full: 'Орындалды, {n} сағ', v_part: '{all} сағаттың {done} орындалды', v_aria: '{name}, {range}. Көрсеткілер: орындалғаны, Enter: баптаулар',
    plane_flew: 'Ұшақ мақсатқа тағы {n} сағ ұшты', today: 'Бүгін', free_h: 'сағ бос', add_task: 'Іс',
    d_help: 'Ыдысты жоғары тарт — қанша істедің. Толса — іс дайын. Бас — баптаулар.',
    s_end_over: 'түн ортасына дейін сыймайды', s_until: '{t} дейін', s_left: 'Тәулікте {n} сағ қалады', s_none: 'Тәулікте мұнша сағат қалмады',
    s_new: 'Жаңа іс', s_task: 'Іс', s_add: 'Қосу', s_save: 'Сақтау', s_undone: 'Әлі орындалмады', s_full: 'Толық орындалды',
    s_no_time: 'Уақытсыз', all_busy: '24 сағаттың бәрі бос емес.', removed: '«{name}» жойылды', undo: 'Қайтару', undo_fail: 'Қайтару мүмкін болмады: бұл уақыт бос емес.',
    s_what: 'Не істейміз', s_kind: 'Істің түрі', s_how: 'Қанша', s_less: 'Жарты сағатқа азайту', s_more: 'Жарты сағатқа көбейту', s_start: 'Басталуы', s_delete: 'Жою',
    e_name: 'Не істейтініңді жаз.', e_kind: 'Істің түрін таңда.', e_half: 'Кемінде жарты сағат керек.', e_free: 'Тәулікте тек {n} сағ қалды.',
    e_start: 'Басталу уақытын тексер.', e_midnight: 'Іс түн ортасына дейін сыймайды.', e_busy: 'Бұл уақытта «{name}» тұр.',
    p_title: 'Профиль', p_sub: 'Сенің мақсатың — ұшу содан есептеледі', p_name: 'Атың кім', p_name_ph: 'Жазбауға болады',
    p_goal: 'Қай мақсатқа ұшамыз', p_goal_ph: 'Емтихан, IELTS, жүргізуші куәлігі…', p_total: 'Барлығы сағат', p_week: 'Аптасына', p_before: 'Howr-ға дейін орындалғаны',
    p_hint: 'Әзірге әдепкі мақсат тұр: {goal}, {total} сағ, аптасына {week}. Өзіңдікін жаз.', p_ok_name: 'Дайын, {name}. «{goal}» мақсатына ұшамыз', p_ok: 'Дайын. «{goal}» мақсатына ұшамыз',
    pe_name: 'Аты — 30 әріптен аспасын.', pe_goal: 'Қай мақсатқа ұшатынымызды жаз.', pe_goal_len: 'Мақсат атауы — 20 әріптен аспасын.',
    pe_total: 'Барлығы қанша сағат керек: 1-ден 10 000-ға дейінгі бүтін сан.', pe_week: 'Аптасына сағат: 1-ден 112-ге дейінгі бүтін сан.', pe_before: 'Орындалғаны: 0-ден мақсаттың барлық сағатына дейін.',
    h168: '168 сағат', g_week: 'Апта {a}–{b}', g_lead: 'Ұйқы <b>56</b> сағатты алады.<br>Қалған <b class="g-mine">112 сағат</b> — сенікі.',
    g_aria: 'Апта: 7 күн, әрқайсысы 24 сағат. Әр күнде 8 сағат ұйқы, 16 сағат сенікі.', g_sleep: 'Ұйқы, күніне 8 сағ', g_mine: 'Сенің уақытың', g_now: 'Қазір',
    g_tip: 'Әр нүкте — аптаңның бір сағаты. Ақ нүктелер қайда кететінін көрсетеміз.',
    m_week: 'Апта', m_today: 'Бүгін', m_168: '168 сағат', m_flight: 'Мақсатқа ұшу', m_profile: 'Профиль',
    m_theme: 'Тақырып', m_light: 'Ашық', m_dark: 'Қараңғы', m_lang: 'Тіл', foot: 'Сенің уақытың бар.<br>Біз қайда екенін көрсетеміз.',
    noscript: 'Howr жұмыс істеуі үшін браузерде JavaScript-ті қос.',
  },
  en: {
    slogan: 'You have the time. We’ll show you where',
    days: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
    h: 'h',
    kind_sleep: 'Sleep', kind_study: 'Study', kind_work: 'Work', kind_goal: 'Goal', kind_gym: 'Gym', kind_food: 'Meals', kind_rest: 'Rest', kind_phone: 'Phone', kind_other: 'Other',
    default_goal: 'Exam',
    expand: 'Expand week', collapse: 'Collapse week', today_tasks: 'Today’s tasks', menu: 'Menu', close: 'Close', back: 'Back',
    ideal: 'Ideal', ideal_aria: 'Example of an ideal day', week_aria: 'Your week in bars',
    cap_ideal_b: 'Your ideal', cap_ideal: 'schedule', cap_week_b: 'Your week', cap_week: 'fills up as you add tasks',
    open168: 'Open the 168 hours of the week', tap: 'tap',
    plan_prefix: 'Plan: ', open_day: 'Open {day}',
    vessel_filling: 'The vessel is filling up', today_at: 'Today at {time}', left: '{n} left',
    fill_vessel: 'Fill the vessel and the plane flies on', open_vessel: 'Open vessel',
    do_it: 'Do it and the plane flies on', cancel: 'Cancel',
    found: 'Found some time', found_when: 'Today from {from}:00 to {to}:00. Usually your phone takes it', give: 'Give it to {goal}',
    open_today: 'Open today', empty_soft: 'Your schedule is empty for now', empty_mid: 'Start with one task', empty_hint: 'Add a task to a vessel and your schedule starts filling up',
    all_full: 'All vessels are full', all_done: 'That’s it for today', tomorrow: 'More tomorrow',
    done_today: 'Done today', of: '{a} of {b}', pour: 'Fill the vessels and the schedule gets colour',
    track_text: '{done}{plan} of {week} h', track_aria: '{goal}: {text} this week. Open the flight to your goal',
    f_goal: 'Goal: {n} {word}', f_target: 'Goal', f_landing: 'Landing', f_arrived: 'You made it!', f_unknown: 'Not known yet',
    f_all: 'All hours done.', f_first: 'Give your goal its first hour and a date appears. An hour a day lands you on {date}.',
    f_pace: 'Your pace is {n} {word} a week. Add an hour a day and land on {date}.', route_aria: '{n} percent of the way done', f_create: 'Create a goal', f_change: 'Change goal',
    f_done: 'done', f_left: 'left',
    no_time: 'no time set', read_fail: 'Couldn’t read your tasks. A copy is saved, starting with a clean day.',
    save_fail: 'Couldn’t save. Check that private mode is off.',
    d_total_aria: '{free} of 24 hours free, {done} of {used} done', d_empty: 'The day is empty for now', d_all: 'All done', d_sum: '{done} of {used} h done',
    v_full: 'Done, {n} h', v_part: '{done} of {all} hours done', v_aria: '{name}, {range}. Arrows: done, Enter: settings',
    plane_flew: 'The plane flew {n} h closer to your goal', today: 'Today', free_h: 'h free', add_task: 'Task',
    d_help: 'Drag a vessel up for how much you did. Full means done. Tap for settings.',
    s_end_over: 'doesn’t fit before midnight', s_until: 'until {t}', s_left: '{n} h left in the day', s_none: 'The day doesn’t have that many hours left',
    s_new: 'New task', s_task: 'Task', s_add: 'Add', s_save: 'Save', s_undone: 'Not done yet', s_full: 'Fully done',
    s_no_time: 'No time', all_busy: 'All 24 hours are taken.', removed: '“{name}” deleted', undo: 'Undo', undo_fail: 'Couldn’t undo: that time is taken now.',
    s_what: 'What are you doing', s_kind: 'Kind of task', s_how: 'How long', s_less: 'Half an hour less', s_more: 'Half an hour more', s_start: 'Start', s_delete: 'Delete',
    e_name: 'Write what you’ll do.', e_kind: 'Pick a kind of task.', e_half: 'At least half an hour.', e_free: 'Only {n} h left in the day.',
    e_start: 'Check the start time.', e_midnight: 'The task doesn’t fit before midnight.', e_busy: '“{name}” is already at that time.',
    p_title: 'Profile', p_sub: 'Your goal — the flight is counted from it', p_name: 'Your name', p_name_ph: 'Optional',
    p_goal: 'Which goal are we flying to', p_goal_ph: 'Exam, IELTS, driving test…', p_total: 'Total hours', p_week: 'Per week', p_before: 'Already done before Howr',
    p_hint: 'A default goal is set for now: {goal}, {total} h, {week} a week. Enter yours.', p_ok_name: 'Done, {name}. Flying to “{goal}”', p_ok: 'Done. Flying to “{goal}”',
    pe_name: 'Name — 30 letters at most.', pe_goal: 'Write which goal we’re flying to.', pe_goal_len: 'Goal name — 20 letters at most.',
    pe_total: 'Total hours needed: a whole number from 1 to 10,000.', pe_week: 'Hours per week: a whole number from 1 to 112.', pe_before: 'Already done: from 0 up to all hours of the goal.',
    h168: '168 hours', g_week: 'Week {a}–{b}', g_lead: 'Sleep takes <b>56</b>.<br>The other <b class="g-mine">112 hours</b> are yours.',
    g_aria: 'Week: 7 days of 24 hours. 8 hours of sleep each day, 16 hours are yours.', g_sleep: 'Sleep, 8 h a day', g_mine: 'Your time', g_now: 'Now',
    g_tip: 'Each dot is an hour of your week. We’ll show you where the white ones go.',
    m_week: 'Week', m_today: 'Today', m_168: '168 hours', m_flight: 'Flight to goal', m_profile: 'Profile',
    m_theme: 'Theme', m_light: 'Light', m_dark: 'Dark', m_lang: 'Language', foot: 'You have the time.<br>We’ll show you where.',
    noscript: 'Turn on JavaScript in your browser for Howr to work.',
  },
};

export function t(key, params = {}) {
  const value = D[lang][key] ?? D.ru[key] ?? key;
  if (typeof value !== 'string') return value;
  return value.replace(/\{(\w+)\}/g, (_, k) => (k in params ? params[k] : `{${k}}`));
}

// «час / часа / часов» и их пары на других языках
export function hoursWord(n) {
  if (lang === 'kk') return 'сағат';
  if (lang === 'en') return n === 1 ? 'hour' : 'hours';
  if (!Number.isInteger(n)) return 'часа';
  const a = n % 10;
  const b = n % 100;
  if (a === 1 && b !== 11) return 'час';
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return 'часа';
  return 'часов';
}

// Подставить переводы в разметку: data-i18n (текст), data-i18n-html, data-i18n-aria, data-i18n-ph
export function applyStatic(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach((n) => { n.innerHTML = t(n.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-aria]').forEach((n) => { n.setAttribute('aria-label', t(n.dataset.i18nAria)); });
  root.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.dataset.i18nPh); });
}

export function setLang(code) {
  try { localStorage.setItem(LANG_KEY, code); } catch { /* не запомнится, но сменится */ }
  location.reload();
}

export function theme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function setTheme(mode) {
  try { localStorage.setItem(THEME_KEY, mode); } catch { /* не запомнится */ }
  const apply = () => { document.documentElement.dataset.theme = mode; };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('vt-theme');
    document.startViewTransition(apply).finished.finally(() => document.documentElement.classList.remove('vt-theme'));
  } else apply();
}

// Даты. Для казахского браузеры часто не знают названий, поэтому они свои.
const KK_MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
const KK_DAYS = ['жексенбі', 'дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі'];
export function dateFmt(opts) {
  if (lang !== 'kk') return new Intl.DateTimeFormat(locale, opts);
  return {
    format(d) {
      const parts = [];
      if (opts.weekday) parts.push(KK_DAYS[d.getDay()]);
      const date = [opts.year ? `${d.getFullYear()} ж.` : '', opts.day ? d.getDate() : '', opts.month ? KK_MONTHS[d.getMonth()] : ''].filter(Boolean).join(' ');
      if (date) parts.push(date);
      return parts.join(', ');
    },
  };
}
