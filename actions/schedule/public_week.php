<?php
include $_SERVER['DOCUMENT_ROOT'] . '/actions/database/functions.php';
include $_SERVER['DOCUMENT_ROOT'] . '/functions.php';

header('Content-Type: application/json; charset=utf-8');

$specialist_id  = (int)($_GET['specialist_id'] ?? 0);
$week_start_raw = trim((string)($_GET['week_start'] ?? ''));
$week_index     = (int)($_GET['week_index'] ?? -1);

if ($specialist_id <= 0 || $week_index < 0 || $week_index > 60 || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $week_start_raw)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Некорректные параметры запроса'], JSON_UNESCAPED_UNICODE);
    exit;
}

$tz      = new DateTimeZone('Europe/Moscow');
$today   = new DateTimeImmutable('today', $tz);
$now     = DateTimeImmutable::createFromFormat('U', time(), $tz);
$w_start = DateTimeImmutable::createFromFormat('!Y-m-d', $week_start_raw, $tz);

if (!$w_start || $w_start->format('Y-m-d') !== $week_start_raw) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Некорректная дата'], JSON_UNESCAPED_UNICODE);
    exit;
}

$specialist = get_specialist($specialist_id);
if (!$specialist) {
    http_response_code(404);
    echo json_encode(['ok' => false, 'error' => 'Студия не найдена'], JSON_UNESCAPED_UNICODE);
    exit;
}

$dicts = get_schedule_dicts($specialist);
$html  = render_public_schedule_week($specialist_id, $w_start, $week_index, $dicts, $today, $now, true);

$w_end      = $w_start->modify('+6 days');
$db_lessons = get_schedule_lessons($specialist_id, $w_start->format('Y-m-d'), $w_end->format('Y-m-d'), $now);
$directions = [];
foreach ($db_lessons as $lessons) {
    foreach ($lessons as $lesson) {
        if (!empty($lesson['service_id'])) {
            $directions[(string)$lesson['service_id']] = $lesson['service_title'] ?? 'Без названия';
        }
        if (!empty($lesson['custom_title'])) {
            $directions['custom_' . $lesson['custom_title']] = $lesson['custom_title'];
        }
    }
}

echo json_encode([
    'ok'         => true,
    'html'       => $html,
    'directions' => $directions,
], JSON_UNESCAPED_UNICODE);