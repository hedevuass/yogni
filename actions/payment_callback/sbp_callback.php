<?php
$siteRoot = file_exists(__DIR__ . '/../../vendor/autoload.php')
    ? realpath(__DIR__ . '/../..')
    : (file_exists(__DIR__ . '/../vendor/autoload.php')
        ? realpath(__DIR__ . '/..')
        : '/var/www/yogoort');

require_once $siteRoot . '/vendor/autoload.php';

use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable($siteRoot);
$dotenv->load();

include $siteRoot . '/actions/database/functions.php';
if (file_exists($siteRoot . '/functions.php')) {
    include $siteRoot . '/functions.php';
}

$sbpApiBaseUrl       = 'https://enter.tochka.com/uapi/sbp/v1.0/';
$acquiringApiBaseUrl = 'https://enter.tochka.com/uapi/acquiring/v1.0/';
$authToken           = trim((string) ($_ENV['TOCHKA_TOKEN'] ?? ''));
$expectedMerchantId  = trim((string) ($_ENV['TOCHKA_MERCHANT_ID'] ?? '200000000049773')); // YOGOORT.RU
$logFile             = __DIR__ . '/sbp_callback.log';

function sbp_log(string $message): void
{
    global $logFile;
    $time = date('Y-m-d H:i:s');
    @file_put_contents($logFile, "[$time] $message\n", FILE_APPEND | LOCK_EX);
}

function apiGetRequest(string $url, string $authToken): array
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_TIMEOUT        => 15,
            CURLOPT_IPRESOLVE      => CURL_IPRESOLVE_V4,
            CURLOPT_HTTPHEADER     => [
                'Authorization: Bearer ' . $authToken,
                'Accept: application/json',
            ],
        ]);
        $respJson = curl_exec($ch);
        if ($respJson === false) {
            $err = curl_error($ch);
            curl_close($ch);
            return ['error' => "cURL ошибка для $url: $err"];
        }
        curl_close($ch);
    } else {
        $opts = [
            'http' => [
                'method'        => 'GET',
                'timeout'       => 15,
                'header'        => "Authorization: Bearer $authToken\r\nAccept: application/json\r\n",
                'ignore_errors' => true,
            ],
        ];
        $respJson = @file_get_contents($url, false, stream_context_create($opts));
        if ($respJson === false) {
            return ['error' => "GET вернул false для URL $url"];
        }
    }

    $data = json_decode($respJson, true);
    if (json_last_error() !== JSON_ERROR_NONE || !is_array($data)) {
        return ['error' => "Невалидный JSON: $respJson"];
    }
    return $data;
}

function decode_tochka_webhook(string $rawInput): array
{
    $trimmed = trim($rawInput);
    if ($trimmed === '') {
        return [];
    }

    // 1. Обычный JSON
    $json = json_decode($trimmed, true);
    if (json_last_error() === JSON_ERROR_NONE && is_array($json)) {
        return $json;
    }

    // 2. JWT от Точки (header.payload.signature)
    $parts = explode('.', $trimmed);
    if (count($parts) === 3) {
        $payloadB64 = strtr($parts[1], '-_', '+/');
        $pad = strlen($payloadB64) % 4;
        if ($pad > 0) {
            $payloadB64 .= str_repeat('=', 4 - $pad);
        }
        $decodedPayload = base64_decode($payloadB64, true);
        if ($decodedPayload !== false) {
            $jwtData = json_decode($decodedPayload, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($jwtData)) {
                return $jwtData;
            }
        }
    }

    return [];
}

function is_uuid(string $value): bool
{
    return (bool) preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $value);
}

function mark_payment_paid_by_order(string $orderId, string $paymentRef): void
{
    global $data_base;
    $data_base->update(
        "UPDATE dt_payments SET status = ?, qrcId = COALESCE(qrcId, ?), paymentDate = NOW() WHERE orderId = ?",
        ['payment_paid', $paymentRef, $orderId]
    );
}

function activate_tariff_by_order(string $orderId, string $paymentRef): int
{
    global $data_base;

    $tariff = $data_base->selectRow(
        "SELECT specialist_id FROM dt_tariff_list WHERE orderId = ? LIMIT 1",
        [$orderId]
    );
    if (!$tariff) {
        return 0;
    }

    $specialistId = $tariff['specialist_id'];

    $data_base->update(
        "DELETE FROM dt_tariff_list WHERE specialist_id = ? AND moderation = 0 AND (orderId != ? OR orderId IS NULL)",
        [$specialistId, $orderId]
    );

    $res = $data_base->update(
        "UPDATE dt_tariff_list SET moderation = 0 WHERE orderId = ?",
        [$orderId]
    );

    if ($res) {
        mark_payment_paid_by_order($orderId, $paymentRef);
    }

    return (int) $res;
}

function activate_grouped_rows(string $table, string $orderId, string $paymentRef): int
{
    global $data_base;

    if (strlen($orderId) < 2) {
        return 0;
    }

    $orderIdPrefix = substr($orderId, 0, -1);
    $rows = $data_base->selectAll(
        "SELECT orderId FROM `$table` WHERE LEFT(orderId, LENGTH(orderId)-1) = ?",
        [$orderIdPrefix]
    );

    if (!$rows) {
        return 0;
    }

    $updated = 0;
    foreach ($rows as $row) {
        $itemOrderId = $row['orderId'];
        $res = $data_base->update(
            "UPDATE `$table` SET moderation = 0 WHERE orderId = ?",
            [$itemOrderId]
        );
        if ($res) {
            mark_payment_paid_by_order($itemOrderId, $paymentRef);
            $updated++;
        }
    }

    return $updated;
}

function activate_order_by_ref(string $paymentRef): int
{
    global $data_base;

    $payment = $data_base->selectRow(
        "SELECT orderId, tableType FROM dt_payments WHERE qrcId = ? LIMIT 1",
        [$paymentRef]
    );

    if (!$payment) {
        sbp_log("Идентификатор $paymentRef не найден в dt_payments");
        return 0;
    }

    $orderId   = $payment['orderId'];
    $tableType = $payment['tableType'];

    if ($tableType === 'tariff') {
        return activate_tariff_by_order($orderId, $paymentRef);
    }
    if ($tableType === 'promo') {
        return activate_grouped_rows('dt_promo_list', $orderId, $paymentRef);
    }
    if ($tableType === 'option') {
        return activate_grouped_rows('dt_options_list', $orderId, $paymentRef);
    }

    sbp_log("Неизвестный tableType='$tableType' для paymentRef=$paymentRef");
    return 0;
}

function processPaymentStatus(string $paymentRef, bool $isAcquiring): array
{
    global $sbpApiBaseUrl, $acquiringApiBaseUrl, $authToken, $expectedMerchantId;

    if ($isAcquiring) {
        $statusUrl = rtrim($acquiringApiBaseUrl, '/') . '/payments/' . urlencode($paymentRef);
        $response  = apiGetRequest($statusUrl, $authToken);

        if (isset($response['error'])) {
            sbp_log("Ошибка проверки эквайринга operationId=$paymentRef: " . json_encode($response, JSON_UNESCAPED_UNICODE));
            return $response;
        }

        $operation    = $response['Data']['Operation'][0] ?? $response['Data'] ?? [];
        $status       = $operation['status'] ?? null;
        $opMerchantId = (string) ($operation['merchantId'] ?? '');

        if ($opMerchantId !== '' && $opMerchantId !== $expectedMerchantId) {
            sbp_log("Операция $paymentRef принадлежит другому merchantId=$opMerchantId, пропуск");
            return $response;
        }

        if ($status && in_array(strtoupper((string) $status), ['APPROVED', 'PAID', 'EXECUTED'], true)) {
            $activated = activate_order_by_ref($paymentRef);
            sbp_log("Оплата (эквайринг) подтверждена (status=$status, operationId=$paymentRef), активировано записей: $activated");
        } else {
            sbp_log("Статус эквайринга для operationId=$paymentRef: " . ($status ?? 'unknown'));
        }

        return $response;
    }

    // Старый прямой СБП по qrcId
    $statusUrl = sprintf(
        "%sqr-codes/%s/payment-status",
        rtrim($sbpApiBaseUrl, '/') . '/',
        urlencode($paymentRef)
    );
    $response = apiGetRequest($statusUrl, $authToken);

    if (isset($response['error'])) {
        sbp_log("Ошибка проверки СБП qrcId=$paymentRef: " . json_encode($response, JSON_UNESCAPED_UNICODE));
        return $response;
    }

    $payment = $response['Data']['paymentList'][0] ?? null;
    $status  = $payment['status'] ?? null;

    if ($status && in_array((string) $status, ['Executed', 'Accepted', 'Paid', 'SUCCESS'], true)) {
        $activated = activate_order_by_ref($paymentRef);
        sbp_log("Оплата (СБП) подтверждена (status=$status, qrcId=$paymentRef), активировано записей: $activated");
    } else {
        sbp_log("Статус СБП для qrcId=$paymentRef: " . ($status ?? 'unknown'));
    }

    return $response;
}

// 1. Входящий вебхук (JWT / JSON / GET / POST)
$rawInput    = file_get_contents('php://input') ?: '';
$webhookData = decode_tochka_webhook($rawInput);

if ($rawInput !== '') {
    $source = !empty($_SERVER['HTTP_X_FORWARDED_FROM']) ? 'forwarded:' . $_SERVER['HTTP_X_FORWARDED_FROM'] : 'direct';
    sbp_log("Входящий запрос ($source, " . ($_SERVER['CONTENT_TYPE'] ?? 'no-ct') . '): ' . mb_substr($rawInput, 0, 500));
}

$operationId = $_GET['operationId']
    ?? $_POST['operationId']
    ?? ($webhookData['operationId'] ?? null)
    ?? ($webhookData['Data']['operationId'] ?? null);

$qrcId = $_GET['qrcId']
    ?? $_POST['qrcId']
    ?? ($webhookData['qrcId'] ?? null)
    ?? ($webhookData['Data']['qrcId'] ?? null);

$paymentRef = $operationId ?: $qrcId;

if (!empty($paymentRef)) {
    $isAcquiring = !empty($operationId)
        || (($webhookData['webhookType'] ?? '') === 'acquiringInternetPayment')
        || is_uuid((string) $paymentRef);

    $response = processPaymentStatus((string) $paymentRef, $isAcquiring);

    http_response_code(200);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success'     => !isset($response['error']),
        'paymentRef'  => $paymentRef,
        'isAcquiring' => $isAcquiring,
        'response'    => $response,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// 2. Cron-режим (CLI или ?cron=1)
if (PHP_SAPI === 'cli' || isset($_GET['cron'])) {
    $pendingPayments = $data_base->selectAll(
        "SELECT DISTINCT qrcId FROM dt_payments WHERE paymentType IN ('qrc', 'card') AND status = 'Pending' AND qrcId IS NOT NULL LIMIT 100"
    );

    foreach ($pendingPayments as $row) {
        $ref = (string) $row['qrcId'];
        processPaymentStatus($ref, is_uuid($ref));
    }
}

http_response_code(200);
header('Content-Type: text/plain; charset=utf-8');
echo 'OK';
