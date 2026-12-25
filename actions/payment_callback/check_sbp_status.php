<?php
header('Content-Type: application/json; charset=utf-8');

require_once '/var/www/yogoort/vendor/autoload.php';
Dotenv\Dotenv::createImmutable('/var/www/yogoort/')->load();

include '/var/www/yogoort/actions/database/functions.php';
include '/var/www/yogoort/functions.php';

$qrcId   = trim((string) ($_GET['qrcId'] ?? ''));
$orderId = trim((string) ($_GET['orderId'] ?? ''));

if ($qrcId === '' && $orderId === '') {
    echo json_encode(['paid' => false], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($qrcId !== '') {
    $payment = $data_base->selectRow(
        "SELECT orderId, tableType, serviceName, status FROM dt_payments WHERE qrcId = ? ORDER BY id DESC LIMIT 1",
        [$qrcId]
    );
} else {
    $prefix  = strlen($orderId) > 1 ? substr($orderId, 0, -1) : $orderId;
    $payment = $data_base->selectRow(
        "SELECT orderId, tableType, serviceName, status FROM dt_payments WHERE orderId = ? OR LEFT(orderId, LENGTH(orderId)-1) = ? ORDER BY id DESC LIMIT 1",
        [$orderId, $prefix]
    );
}

$paid = isset($payment['status']) && $payment['status'] === 'payment_paid';
if (!$paid) {
    echo json_encode(['paid' => false], JSON_UNESCAPED_UNICODE);
    exit;
}

$tableType   = $payment['tableType'] ?? '';
$serviceName = $payment['serviceName'] ?? '';

if ($tableType === 'tariff' || mb_strpos($serviceName, 'Тариф') !== false) {
    $title      = 'Отлично!<br>Тариф успешно подключен.';
    $middleText = 'Информация появится в разделе "Продвижение" в течение 60 минут.';
    $redirectUrl = '/cabinet/page_promo';
} elseif ($tableType === 'option' || mb_strpos($serviceName, 'Опция') !== false) {
    $title      = 'Отлично!<br>Опция успешно подключена.';
    $middleText = 'Информация появится в разделе "Продвижение" в течение 60 минут.';
    $redirectUrl = '/cabinet/page_promo';
} elseif ($tableType === 'promo' || mb_strpos($serviceName, 'промо') !== false || mb_strpos($serviceName, 'Промо') !== false) {
    $title      = 'Отлично!<br>Промо размещение успешно добавлено.';
    $middleText = 'Информация появится в разделе "Продвижение" в течение 60 минут.';
    $redirectUrl = '/cabinet/page_promo';
} else {
    $title      = 'Отлично!<br>Услуга успешно подключена.';
    $middleText = 'Информация появится в разделе "Продвижение" в течение 60 минут.';
    $redirectUrl = '/cabinet/page_promo';
}

echo json_encode([
    'paid'        => true,
    'title'       => $title,
    'middleText'  => $middleText,
    'redirectUrl' => $redirectUrl
], JSON_UNESCAPED_UNICODE);