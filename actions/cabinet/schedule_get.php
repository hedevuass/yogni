<?php
include $_SERVER['DOCUMENT_ROOT'] . '/actions/database/functions.php';
include $_SERVER['DOCUMENT_ROOT'] . '/functions.php';
session_start();

header('Content-Type: application/json; charset=utf-8');

$req_specialist_id = (int)($_GET['specialist_id'] ?? 0);
$is_json_format    = (($_GET['format'] ?? '') === 'json');

if ($req_specialist_id > 0) {
    // Запрос из админки: проверяем, что пользователь авторизован (подставьте вашу проверку прав админа, если в админке используется другой ключ сессии)
    if (empty($_SESSION['user']['id']) && empty($_SESSION['admin']) && empty($_SESSION['admin_id'])) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Нет доступа'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $specialist = get_specialist($req_specialist_id);
} else {
    $specialist = get_specialist($_SESSION['user']['id'] ?? 0);
}

if (!$specialist) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Нет доступа'], JSON_UNESCAPED_UNICODE);
    exit;
}
$specialist_id = (int)$specialist['id'];

$start = $_GET['start'] ?? '';
$days  = (int)($_GET['days'] ?? 1);

if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $start)) {
    echo json_encode(['success' => false, 'error' => 'Некорректная дата'], JSON_UNESCAPED_UNICODE);
    exit;
}

$days = max(1, min(30, $days));

$tz = new DateTimeZone('Europe/Moscow');
$now = DateTimeImmutable::createFromFormat('U', time(), $tz);
$start_date = new DateTimeImmutable($start, $tz);
$end_date   = $start_date->modify('+' . ($days - 1) . ' days');

$from_ymd = $start_date->format('Y-m-d');
$to_ymd   = $end_date->format('Y-m-d');

$db_lessons = get_schedule_lessons($specialist_id, $from_ymd, $to_ymd, $now);
$dicts = get_schedule_dicts($specialist);
$teachers = $dicts['teachers'];

$response_days = [];
for ($i = 0; $i < $days; $i++) {
    $current_date = $start_date->modify("+$i days");
    $ymd = $current_date->format('Y-m-d');

    $raw_lessons = $db_lessons[$ymd] ?? [];

    if ($is_json_format) {
        // Формат для кастомной админки
        $response_days[$ymd] = array_map(function ($r) {
            return [
                'id'           => (int)$r['id'],
                'time'         => substr((string)($r['time'] ?? ''), 0, 5),
                'duration'     => (string)($r['duration'] ?? ''),
                'status'       => (string)($r['status'] ?? 'open'),
                'direction'    => !empty($r['service_id']) ? (string)$r['service_id'] : 'custom',
                'custom_title' => (string)($r['custom_title'] ?? ''),
                'teacher'      => $r['employee_id'] !== null ? (string)$r['employee_id'] : '',
                'hall'         => $r['room_idx'] !== null ? (string)$r['room_idx'] : '',
                'level'        => $r['level'] !== null ? (string)$r['level'] : '',
            ];
        }, $raw_lessons);
    } else {
        // Оригинальный формат для личного кабинета специалиста
        $formatted_lessons = array_map(function ($r) use ($teachers) {
            return schedule_lesson_view($r, $teachers);
        }, $raw_lessons);

        $response_days[$ymd] = render_schedule_day($ymd, $formatted_lessons, true);
    }
}

echo json_encode([
    'success' => true,
    'days'    => $response_days
], JSON_UNESCAPED_UNICODE);