<?php
session_start();

require_once __DIR__ . '/../../vendor/autoload.php';

use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__ . '/../../');
$dotenv->load();

include $_SERVER['DOCUMENT_ROOT'] . '/actions/database/functions.php';
include $_SERVER['DOCUMENT_ROOT'] . '/functions.php';
include $_SERVER['DOCUMENT_ROOT'] . '/actions/mail/send_mail.php';

header('Content-Type: application/json; charset=utf-8');

// Данные из POST (фолбэк на clientid, пока во фронте не переименовано поле)
$client_name = trim((string) ($_POST['client_name'] ?? ''));
if ($client_name === '') {
    $client_name = trim((string) ($_POST['clientid'] ?? ''));
}
if ($client_name === '') {
    $client_name = 'Client Name';
}

$reg_email    = trim((string) ($_POST['reg_email'] ?? ''));
$client_email = !empty($_POST['client_email']) ? trim((string) $_POST['client_email']) : $reg_email;
$client_phone = trim((string) ($_POST['client_phone'] ?? ''));
$pay_amount   = isset($_POST['pay_amount']) ? (float) $_POST['pay_amount'] : 1000.0;
$service_type = trim((string) ($_POST['service_type'] ?? 'default'));

$serviceId    = $_POST['service_id']   ?? null;
$dateStart    = $_POST['date_start']   ?? null;
$dateEnd      = $_POST['date_end']     ?? null;
$service_name = $_POST['service_name'] ?? 'Test Service';
$orderId      = trim((string) ($_POST['orderId'] ?? ''));

// Определяем tableType на основе service_name
$serviceToTable = [
    'Подключение тарифа'                 => 'tariff',
    'Размещение карточки в промо-блоках' => 'promo',
    'Подключение опции'                  => 'option',
];
$tableType = $serviceToTable[$service_name] ?? null;

if (!$tableType) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Недопустимое значение service_name'], JSON_UNESCAPED_UNICODE);
    exit;
}

$tableMap = [
    'tariff' => 'dt_tariff_list',
    'promo'  => 'dt_promo_list',
    'option' => 'dt_options_list',
];
$targetTable = $tableMap[$tableType] ?? null;

// ОПЛАТА (И СБП, И КАРТА) С ФИСКАЛИЗАЦИЕЙ -> ЧЕРЕЗ ЭКВАЙРИНГ ТОЧКА БАНК
$isSbp         = ($service_type === 'sbp_default');
$paymentModes  = $isSbp ? ['sbp'] : ['card'];
$dbPaymentType = $isSbp ? 'qrc' : 'card';
$paymentSystem = $isSbp ? 'tochka_sbp' : 'tochka_card';

$acquiringApiUrl = 'https://enter.tochka.com/uapi/acquiring/v1.0/payments_with_receipt';
$authToken       = trim((string) ($_ENV['TOCHKA_TOKEN'] ?? ''));
$customerCode    = '300007369';
$merchantId      = trim((string) ($_ENV['TOCHKA_MERCHANT_ID'] ?? '200000000049773')); // YOGOORT.RU
$taxSystemCode   = 'usn_income';      // УСН Доходы
$vatType         = trim((string) ($_ENV['TOCHKA_VAT_TYPE'] ?? 'none')); // Без НДС

if ($authToken === '') {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Не задан TOCHKA_TOKEN в .env'], JSON_UNESCAPED_UNICODE);
    exit;
}

$tochkaRequest = function (string $url, string $method = 'GET', ?array $postData = null) use ($authToken): array {
    $body = ($method === 'POST' && $postData !== null)
        ? json_encode($postData, JSON_UNESCAPED_UNICODE)
        : null;

    if (function_exists('curl_init')) {
        $headers = [
            'Authorization: Bearer ' . $authToken,
            'Accept: application/json',
            'Expect:',
        ];
        if ($body !== null) {
            $headers[] = 'Content-Type: application/json';
            $headers[] = 'Content-Length: ' . strlen($body);
        }

        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_TIMEOUT        => 15,
            CURLOPT_IPRESOLVE      => CURL_IPRESOLVE_V4,
            CURLOPT_CUSTOMREQUEST  => $method,
            CURLOPT_HTTPHEADER     => $headers,
        ]);
        if ($body !== null) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
        }

        $resp = curl_exec($ch);
        if ($resp === false) {
            $err = curl_error($ch);
            curl_close($ch);
            return ['error' => 'cURL ошибка: ' . $err];
        }

        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
    } else {
        $headers = [
            'Authorization: Bearer ' . $authToken,
            'Accept: application/json',
        ];
        $httpOpts = [
            'method'        => $method,
            'timeout'       => 15,
            'ignore_errors' => true,
        ];
        if ($body !== null) {
            $headers[] = 'Content-Type: application/json';
            $headers[] = 'Content-Length: ' . strlen($body);
            $httpOpts['content'] = $body;
        }
        $httpOpts['header'] = implode("\r\n", $headers) . "\r\n";

        $resp = @file_get_contents($url, false, stream_context_create(['http' => $httpOpts]));
        if ($resp === false) {
            return ['error' => 'HTTP запрос к API Точки не выполнен'];
        }

        $statusLine = $http_response_header[0] ?? '';
        preg_match('/\s(\d{3})\s/', $statusLine, $matches);
        $code = isset($matches[1]) ? (int) $matches[1] : 0;
    }

    $decoded = json_decode($resp, true);
    if ($code < 200 || $code >= 300) {
        return ['error' => "HTTP $code", 'raw' => $decoded ?: $resp];
    }
    return is_array($decoded) ? $decoded : ['error' => 'Невалидный JSON'];
};

// 1. Данные клиента для чека (по 54-ФЗ обязателен email или телефон)
$clientData = [];
if ($client_name !== '') {
    $clientData['name'] = mb_substr($client_name, 0, 128);
}
if ($client_email !== '' && filter_var($client_email, FILTER_VALIDATE_EMAIL)) {
    $clientData['email'] = $client_email;
}
$digitsPhone = preg_replace('/\D+/', '', $client_phone);
if (strlen($digitsPhone) === 11 && ($digitsPhone[0] === '7' || $digitsPhone[0] === '8')) {
    $clientData['phone'] = '+7' . substr($digitsPhone, 1);
} elseif (strlen($digitsPhone) === 10) {
    $clientData['phone'] = '+7' . $digitsPhone;
}

if (empty($clientData['email']) && empty($clientData['phone'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error'   => 'Для отправки электронного чека требуется корректный email или телефон клиента',
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// 2. Позиции заказа из БД для 1-го чека (Предоплата 100%)
$preparedRows = [];
$receiptItems = [];
$itemsTotal   = 0.0;

if ($targetTable && $orderId !== '') {
    $orderIdPrefix = strlen($orderId) > 1 ? substr($orderId, 0, -1) : $orderId;
    $promoRows = $data_base->selectAll(
        "SELECT * FROM `$targetTable` WHERE LEFT(orderId, LENGTH(orderId)-1) = ?",
        [$orderIdPrefix]
    );

    foreach ($promoRows as $row) {
        $sort = null;
        switch ($service_name) {
            case 'Подключение тарифа':
                $r = $data_base->selectRow("SELECT name FROM dt_tariff WHERE id = ? LIMIT 1", [$serviceId]);
                $displayName = 'Тариф "' . ($r['name'] ?? '') . '"';
                $amount = (float) $pay_amount;
                break;

            case 'Подключение опции':
                $r = $data_base->selectRow("SELECT name FROM dt_option WHERE id = ? LIMIT 1", [$serviceId]);
                $displayName = 'Опция "' . ($r['name'] ?? '') . '"';
                $amount = (float) $pay_amount;
                break;

            case 'Размещение карточки в промо-блоках':
                $displayName = $row['service_name'];
                $amount = (float) $row['amount'];
                $sort = $row['sort'] ?? null;
                break;

            default:
                $displayName = $service_name;
                $amount = (float) $pay_amount;
        }

        $preparedRows[] = [
            'row'         => $row,
            'displayName' => $displayName,
            'amount'      => $amount,
            'sort'        => $sort,
        ];

        $receiptItems[] = [
            'name'          => mb_substr($displayName, 0, 128),
            'amount'        => number_format($amount, 2, '.', ''),
            'quantity'      => 1,
            'measure'       => 'шт.',
            'vatType'       => $vatType,
            'paymentMethod' => 'full_prepayment',
            'paymentObject' => 'service',
        ];
        $itemsTotal += $amount;
    }
}

if (empty($receiptItems)) {
    $receiptItems[] = [
        'name'          => mb_substr($service_name, 0, 128),
        'amount'        => number_format($pay_amount, 2, '.', ''),
        'quantity'      => 1,
        'measure'       => 'шт.',
        'vatType'       => $vatType,
        'paymentMethod' => 'full_prepayment',
        'paymentObject' => 'service',
    ];
    $itemsTotal = $pay_amount;
}

// 3. Создаём платёжную ссылку с фискализацией в Точке
$paymentPostData = [
    'Data' => [
        'customerCode'    => $customerCode,
        'merchantId'      => $merchantId,
        'amount'          => number_format($itemsTotal, 2, '.', ''),
        'purpose'         => 'Оплата заказа ' . $orderId,
        'redirectUrl'     => 'https://yogoort.ru/cabinet/page_promo?orderId=' . urlencode($orderId) . '&status=success',
        'failRedirectUrl' => 'https://yogoort.ru/cabinet/page_promo?orderId=' . urlencode($orderId) . '&status=fail',
        'paymentMode'     => $paymentModes,
        'taxSystemCode'   => $taxSystemCode,
        'Client'          => $clientData,
        'Items'           => $receiptItems,
    ],
];

$payment = $tochkaRequest($acquiringApiUrl, 'POST', $paymentPostData);

if (!empty($payment['error']) || empty($payment['Data']['paymentLink'])) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error'   => 'Ошибка создания платёжной ссылки с фискализацией',
        'details' => $payment,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$paymentUrl  = $payment['Data']['paymentLink'];
$operationId = $payment['Data']['operationId'] ?? null;

// 4. Сохраняем operationId в БД (в колонку qrcId для совместимости с коллбэком)
if (!empty($preparedRows) && $operationId) {
    foreach ($preparedRows as $item) {
        $row           = $item['row'];
        $promoOrderId  = $row['orderId'];
        $specialist_id = $row['specialist_id'];

        if ($tableType === 'promo') {
            $data_base->update(
                "UPDATE `$targetTable` SET qrcId = ?, moderation = 4 WHERE orderId = ?",
                [$operationId, $promoOrderId]
            );
        } else {
            $data_base->update(
                "UPDATE `$targetTable` SET moderation = 4 WHERE orderId = ?",
                [$promoOrderId]
            );
        }

        $exists = $data_base->selectRow(
            "SELECT status FROM dt_payments WHERE orderId = ? LIMIT 1",
            [$promoOrderId]
        );

        if (!$exists) {
            $data_base->add(
                "INSERT INTO dt_payments 
                    (qrcId, orderId, tableType, paymentType, status, serviceName, amount, specialist_id, date_start, date_end, sort, paymentDate) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)",
                [
                    $operationId,
                    $promoOrderId,
                    $tableType,
                    $dbPaymentType,
                    'Pending',
                    $item['displayName'],
                    $item['amount'],
                    $specialist_id,
                    $row['date_start'] ?? $dateStart,
                    $row['date_expires'] ?? $dateEnd,
                    $item['sort'],
                ]
            );
        } elseif (($exists['status'] ?? '') !== 'payment_paid') {
            $data_base->update(
                "UPDATE dt_payments SET qrcId = ?, paymentType = ?, status = 'Pending' WHERE orderId = ?",
                [$operationId, $dbPaymentType, $promoOrderId]
            );
        }
    }
}

echo json_encode([
    'success'        => true,
    'payment_system' => $paymentSystem,
    'operationId'    => $operationId,
    'invoice_id'     => $operationId,
    'qrcId'          => $operationId,
    'payload'        => $paymentUrl,
    'invoice_url'    => $paymentUrl,
    'qr_image'       => null,
    'orderId'        => $orderId,
], JSON_UNESCAPED_UNICODE);
exit;
