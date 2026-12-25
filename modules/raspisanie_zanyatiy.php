<?php

//получаем специалиста
/* $specialist = get_specialist($_SESSION['user']['id']); */

$weekdays_short = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
$months_ru = [1 => 'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

// часовой пояс, в котором определяем «сегодня» (TODO: брать из настроек сайта/специалиста)
$tz = new DateTimeZone('Europe/Moscow');

$today         = new DateTimeImmutable('today', $tz);
$selected_date = $today;                              // позже: из $_GET['date']
$week_monday   = $selected_date->modify('monday this week'); // лента всегда начинается с понедельника
$strip_days    = 9;

$today_ymd    = $today->format('Y-m-d');
$selected_ymd = $selected_date->format('Y-m-d');

// заголовок над лентой: «Октябрь 2026» или «Октябрь – Ноябрь 2026»
$month_title = function (DateTimeImmutable $from, int $days) use ($months_ru): string {
    $to = $from->modify('+' . ($days - 1) . ' days');
    $a = $months_ru[(int)$from->format('n')];
    $b = $months_ru[(int)$to->format('n')];
    if ($from->format('Y-m') === $to->format('Y-m')) return $a . ' ' . $from->format('Y');
    if ($from->format('Y') === $to->format('Y'))     return $a . ' – ' . $b . ' ' . $from->format('Y');
    return $a . ' ' . $from->format('Y') . ' – ' . $b . ' ' . $to->format('Y');
};

// статусы: done | closed | open
$status_labels = [
    'done'   => 'Проведено',
    'closed' => 'Запись закрыта',
    'open'   => 'Запись идёт',
];

$tomorrow_ymd = $today->modify('+1 day')->format('Y-m-d');

$now           = new DateTimeImmutable('now', $tz);
$specialist = get_specialist($_SESSION['user']['id']);
$specialist_id = (int)$specialist['id'];
if (!empty($specialist['slug'])) {
    $specialistUrl = '/studio/' . $specialist['slug'];
} else {
    $specialistUrl = '/studio/' . $specialist_id;
}
$range_end     = $week_monday->modify('+' . ($strip_days - 1) . ' days');

$db_lessons = get_schedule_lessons($specialist_id, $week_monday->format('Y-m-d'), $range_end->format('Y-m-d'), $now);

$e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');

$popup_statuses = ['open' => 'Запись идёт', 'closed' => 'Запись закрыта']; // «Проведено» в списке нет: ставится автоматически
$menu = get_services_for_menu(); 

$all_services = [];
$parent_ids   = [];
foreach ($menu as $by_parent) {
    foreach ($by_parent as $p_id => $services) {
        foreach ($services as $service) {
            $all_services[$service['id']] = $service;
            if ((int)$service['p_id'] > 0) $parent_ids[(int)$service['p_id']] = true;
        }
    }
}

// в список идут только конечные направления (у которых нет дочерних),
// порядок как в меню: сначала sort_order, затем название
$leaf_services = array_filter($all_services, fn($s) => !isset($parent_ids[(int)$s['id']]));
usort($leaf_services, fn($a, $b) => [$a['sort_order'], $a['title']] <=> [$b['sort_order'], $b['title']]);

$dicts = get_schedule_dicts($specialist);

$popup_directions = $dicts['directions'];
$popup_teachers   = $dicts['teachers'];
$popup_halls      = $dicts['halls'];

$popup_levels   = [1 => 'L-1 (начальный)', 2 => 'L-2 (лёгкий)', 3 => 'L-3 (средний)', 4 => 'L-4 (интенсивный)'];
$popup_forbidden_words = [];

// время начала: шаг 15 минут
$popup_times = [];
for ($m = 0; $m < 24 * 60; $m += 15) {
    $t = sprintf('%02d:%02d', intdiv($m, 60), $m % 60);
    $popup_times[$t] = $t;
}
$popup_durations = [];
for ($m = 15; $m <= 180; $m += 15) {
    $popup_durations[$m] = $m . ' мин';
}
$opts = function (array $items, ?string $placeholder = null) use ($e): string {
    $html = $placeholder !== null
        ? '<option value="" selected disabled hidden>' . $e($placeholder) . '</option>'
        : '';
    foreach ($items as $value => $label) {
        $html .= '<option value="' . $e($value) . '">' . $e($label) . '</option>';
    }
    return $html;
};

$lessons_by_date = [];
for ($i = 0; $i < $strip_days; $i++) {
    $ymd = $week_monday->modify("+$i days")->format('Y-m-d');

    $lessons_by_date[$ymd] = array_map(function ($r) use ($popup_teachers) {
        return [
            'id'           => $r['id'],
            'time'         => $r['time'],
            'duration'     => $r['duration'],
            'status'       => $r['status'],
            'title'        => $r['custom_title'] ?: ($r['service_title'] ?? ''),
            'trainer'      => $popup_teachers[$r['employee_id']] ?? '',
            // данные для попапа редактирования
            'direction'    => $r['service_id'] ?: 'custom',
            'custom_title' => $r['custom_title'] ?? '',
            'teacher'      => $r['employee_id'],
            'hall'         => $r['room_idx'],
            'level'        => $r['level'],
        ];
    }, $db_lessons[$ymd] ?? []);
}

/* ------------------------------------------------------------------
 * Лента дней
 * ------------------------------------------------------------------ */
$days_html = '';
for ($i = 0; $i < $strip_days; $i++) {
    $d   = $week_monday->modify("+$i days");
    $ymd = $d->format('Y-m-d');

    $cls = 'schedule-day';
    if ($ymd < $today_ymd)       $cls .= ' schedule-day--past';
    elseif ($ymd === $today_ymd) $cls .= ' schedule-day--today';
    else                         $cls .= ' schedule-day--future';
    if ($ymd === $selected_ymd)  $cls .= ' schedule-day--selected';

    $days_html .= '
        <button type="button" class="' . $cls . '" data-date="' . $ymd . '">
            <span class="schedule-day__name">' . $weekdays_short[(int)$d->format('N') - 1] . '</span>
            <span class="schedule-day__num">' . $d->format('j') . '</span>
        </button>';
}

$empty_html = '<div class="schedule-empty">Расписание на день не заполнено.</div>';

$lessons_block = '';
foreach ($lessons_by_date as $ymd => $day_lessons) {
    $isHidden = ($ymd !== $selected_ymd);
    $lessons_block .= render_schedule_day($ymd, $day_lessons, $specialistUrl, $isHidden);
}

$lessons_block .= '<div class="schedule-day-content schedule-day-content--fallback" data-date="" hidden>' . $empty_html . '</div>';

$status_labels_tpl = ['done' => 'Проведено', 'closed' => 'Запись закрыта', 'open' => 'Запись идёт'];

$data['schedule_content'] = '
        <div class="schedule-top-text">Создайте расписание и поддерживайте его в актуальном состоянии, чтобы пользователи могли записаться к вам на занятие.</div><br>
        <div class="schedule-top-text">Для корректного отображения расписания заполните все блоки раздела “Редактировать информацию”.</div>
 
        <div class="schedule-card"> 
            <div class="schedule-month">
                <div class="schedule-month__title">' . $month_title($week_monday, $strip_days) . '</div>
                <button type="button" class="schedule-month__calendar" aria-label="Открыть календарь">
                    <span class="icon icon-calendar"></span>
                </button>
            </div>
 
            <div class="schedule-week" data-today="' . $today_ymd . '" data-start="' . $week_monday->format('Y-m-d') . '" data-selected="' . $selected_ymd . '" data-days="' . $strip_days . '">
                <button type="button" class="schedule-week__arrow" data-dir="-1" aria-label="Назад">
                    <span class="icon icon-arrow-left"><img src="/assets/img/cabinet/arrow-left-class.svg"></span>
                </button>
                <div class="schedule-week__days">' . $days_html . '
                </div>
                <button type="button" class="schedule-week__arrow" data-dir="1" aria-label="Вперёд">
                    <span class="icon icon-arrow-right"><img src="/assets/img/cabinet/arrow-right-class.svg"></span>
                </button>
            </div>
 
            <div class="schedule-actions">
                <button type="button" class="schedule-actions__btn schedule-actions__copy" data-action="copy-day">
                    <span class="icon icon-copy"></span>Копировать занятия дня
                </button>
                <button type="button" class="schedule-actions__btn schedule-actions__paste" data-action="paste-day" disabled>
                    <span class="icon icon-paste"></span>Вставить
                </button>
            </div>
 
            ' . $lessons_block . '

            <button type="button" class="schedule-add" data-action="add-lesson"><img src="/assets/img/cabinet/schedule-logo.svg"> Добавить занятие</button>

            <template id="schedule-row-tpl">' . render_schedule_lesson([
                'id' => 0, 'time' => '', 'title' => '', 'duration' => 0, 'trainer' => '', 'status' => 'open',
                'direction' => '', 'custom_title' => '', 'teacher' => '', 'hall' => '', 'level' => '',
            ], $status_labels_tpl, $specialistUrl) . '</template>
        </div>
';

$forbidden_words = getForbiddenWords();

$escaped_forbidden_words = htmlspecialchars(json_encode($forbidden_words), ENT_QUOTES, "UTF-8");
$data['schedule_popup'] .= <<<EOF
<input type="hidden" id="popup-forbidden-words" value="{$escaped_forbidden_words}">
EOF;

$data['schedule_popup'] .= '
<div class="popup schedule-popup" id="lesson-popup">
    <div class="bg"></div>
    <div class="window middle">
        <div class="close"></div>
        <div class="reg">
            <div id="lesson-popup-form">
                <span class="icon icon-lotus schedule-popup__logo"></span>
                <div class="name">Карточка занятия<span class="schedule-popup__date" id="lesson-popup-date"></span></div>

                <input type="hidden" id="popup-forbidden-words" value="' . $e(json_encode($popup_forbidden_words, JSON_UNESCAPED_UNICODE)) . '">
                <input type="hidden" name="lesson_id" value="">
                <input type="hidden" name="date" value="' . $selected_ymd . '">

                <div class="popup-body">
                    <div class="field">
                        <div class="field-name big">Статус занятия</div>
                        <select class="field-input" name="status">' . $opts($popup_statuses, 'Статус') . '</select>
                    </div>

                    <div class="field">
                        <div class="field-name big">Начало и длительность</div>
                        <div class="schedule-popup__row">
                            <select class="field-input" name="time">' . $opts($popup_times, '10:00') . '</select>
                            <select class="field-input" name="duration">' . $opts($popup_durations, '15 мин') . '</select>
                        </div>
                    </div>

                    <div class="field">
                        <div class="field-name big">Направление занятия</div>
                        <select class="field-input" name="direction">' . $opts($popup_directions, 'Направление') . '<option value="custom">Нет в списке</option></select>

                        <div class="schedule-popup__custom" hidden>
                            <div class="schedule-popup__hint">Не нашли нужное направление? Введите направление / название занятия в поле ниже.</div>
                            <input type="text" class="field-input" name="custom_title" maxlength="30" placeholder="Введите название (до 30 символов)" autocomplete="off">
                            <div class="invalid-feedback"></div>
                        </div>
                    </div>

                    <div class="field">
                        <div class="field-name big">Преподаватель</div>
                        <select class="field-input" name="teacher">' . $opts($popup_teachers, 'Преподаватель (из блока “Команда”)') . '</select>
                    </div>

                    <div class="field">
                        <div class="field-name big">Зал для занятий</div>
                        <select class="field-input" name="hall">' . $opts($popup_halls, 'Зал (из блока “Залы”)') . '</select>
                    </div>

                    <div class="field">
                        <div class="field-name big">Уровень подготовки</div>
                        <select class="field-input" name="level">' . $opts($popup_levels, 'Уровень') . '</select>
                    </div>

                    <div class="button">
                        <button type="button" id="lesson-popup-submit" class="popup-btn" disabled>Сохранить</button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>';

$data = array_filter(
    $data,
    fn($value, $key) => (is_scalar($value) || $value === null)
        && substr_count($HTML, "<!--data:$key-->") >= 2,
    ARRAY_FILTER_USE_BOTH
);

$HTML = html_explode($data, $HTML);
