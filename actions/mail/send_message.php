<?php

include $_SERVER['DOCUMENT_ROOT'] . '/actions/database/functions.php';
include $_SERVER['DOCUMENT_ROOT'] . '/functions.php';
include $_SERVER['DOCUMENT_ROOT'] . '/actions/mail/send_mail.php';

require_once __DIR__ . '/../../libs/securimage/securimage.php';

//Социальные сети
$socials = get_all_social();
$social_html = '<tr style="border-collapse:collapse">';
foreach ($socials as $social) {
    if (!empty($social['link'])) {

        if ($social['alt'] === 'Telegram') {
            continue;
        }

        $image_src = 'https://yogoort.ru/assets/img/login-parol/';
        $height = 24;
        $width = 30;

        switch ($social['alt']) {
            case 'Youtube':
                $image_src .= $social['image'];
                $height = 24;
                $width = 30;
                break;
            /* case 'Telegram':
                $image_src .= $social['image'];
                $height = 24;
                $width = 24;
                break; */
            case 'Vk':
                $image_src .= $social['image'];
                $height = 24;
                $width = 24;
                break;
            case 'MAX':
                $image_src .= $social['image'];
                $height = 24;
                $width = 24;
                break;
            case 'Yandex':
                $image_src .= $social['image'];
                $height = 24;
                $width = 24;
                break;
            default:
                $image_src .= $social['image'];
                break;
        }

        $social_html .= '
            <td align="center" valign="top" style="padding:0;Margin:0;padding-right:15px">
                <a target="_blank" href="' . htmlspecialchars($social['link']) . '" 
                   style="-webkit-text-size-adjust:none;-ms-text-size-adjust:none;mso-line-height-rule:exactly;text-decoration:none;color:#3E8EB8;font-size:14px">
                    <img src="' . $image_src . '" 
                         alt="' . htmlspecialchars($social['alt']) . '" 
                         title="' . ucfirst(htmlspecialchars($social['alt'])) . '" 
                         height="' . $height . '" 
                         width="' . $width . '" 
                         style="display:block;border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic">
                </a>
            </td>';
    }
}

$social_html .= '</tr>';

$support_site_url = ((!empty($_SERVER['HTTPS'])) ? 'https' : 'http') . '://' . $_SERVER['HTTP_HOST'];
$support_link = $support_site_url . '/o-proekte';


$forbidden_words = getForbiddenWords();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $securimage = new Securimage();

    $fields_to_check = ['name', 'contactInfo', 'message'];

    $errors = [];

    foreach ($_POST as $key => $value) {
        if (in_array($key, $fields_to_check)) {
            $foundItems = containsForbiddenWords($value, $forbidden_words);

            if ($foundItems) {
                $elements = [];
                $words = [];

                foreach ($foundItems as $item) {
                    if ($item['type'] === 'element') {
                        $elements[] = '"' . $item['value'] . '"';
                    } elseif ($item['type'] === 'word') {
                        $words[] = '"' . $item['value'] . '"';
                    }
                }

                if (!empty($elements) && !empty($words)) {
                    $allItems = array_unique(array_merge($elements, $words));
                    $errors[$key][] = 'Обнаружены запрещённые слова и элементы: ' . implode(', ', $allItems) . '.';
                } elseif (!empty($elements)) {
                    $uniqueElements = array_unique($elements);
                    $errors[$key][] = 'Обнаружены запрещённые элементы: ' . implode(', ', $uniqueElements) . '.';
                } elseif (!empty($words)) {
                    $uniqueWords = array_unique($words);
                    $errors[$key][] = 'Обнаружены запрещённые слова: ' . implode(', ', $uniqueWords) . '.';
                }
            }
        }

        $data[$key] = clean_elem_form($value);
    }

    $captchaCode = $_POST['captcha_code'] ?? '';
    $captchaId   = $_POST['captcha_id'] ?? null;

    // Проверка капчи
    /* if (!$captchaCode) {
        $errors['captcha_error'] = 'Введите цифры с картинки.';
    } elseif (!$captchaId || !$securimage->check($captchaCode, $captchaId)) {
        $errors['captcha_error'] = 'Неправильный код каптчи. Попробуйте снова.';
    } */

    // Проверка остальных полей
    $email             = filter_var($_POST['email'] ?? '', FILTER_SANITIZE_EMAIL);
    $name              = htmlspecialchars($_POST['name'] ?? '');
    $contactInfo       = htmlspecialchars($_POST['contactInfo'] ?? '');
    $rawMessage        = (string)($_POST['message'] ?? '');
    $normalizedMessage = preg_replace("/\r\n?|\r/u", "\n", trim($rawMessage));
    $specialist_name   = htmlspecialchars($_POST['specialist_name'] ?? '');

    $message = $normalizedMessage;

    $messageHtml = $normalizedMessage !== ''
        ? '<br><br>' . nl2br(htmlspecialchars($normalizedMessage, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'), false)
        : '';

    if (empty($name)) {
        $errors['name'] = 'Укажите ваше имя';
    }

    if (empty($email)) {
        $errors['email'] = 'Укажите email';
    }

    if (empty($contactInfo)) {
        $errors['contactInfo'] = 'Укажите контактные данные';
    }

    /* if (empty($message)) {
        $errors['message'] = 'Введите сообщение';
    } */

    // Если есть ошибки, возвращаем их все сразу
    if (!empty($errors)) {
        echo json_encode(['success' => false, 'error' => $errors]);
        exit;
    }

    /* $result = add_user_request(
        (int) $_POST['specialist_id'],
        $_POST['name'],
        $_POST['contactInfo'],
        $_POST['message']
    ); */

    // Определяем, email или телефон
    if (filter_var($contactInfo, FILTER_VALIDATE_EMAIL)) {
        $contactDetail = "Email: <a href=\"mailto:$contactInfo\">$contactInfo</a>";
    } else {
        // Очищаем для ссылки: оставляем только цифры и плюс
        $cleanPhone = preg_replace('/[^\d+]/', '', $contactInfo);
        $contactDetail = "Телефон: <a href=\"tel:$cleanPhone\">$contactInfo</a>";
    }

    $site_url = $link_url = ((!empty($_SERVER['HTTPS'])) ? 'https' : 'http') . '://' . $_SERVER['HTTP_HOST'];
    $link_url .= '/cabinet';
    $title = 'Запрос клиента с сайта yogoort.ru';

    $body = <<<EOF
    <html dir="ltr" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office" lang="ru" style="padding:0;Margin:0"><head>
<meta charset="UTF-8">
<meta content="width=device-width, initial-scale=1" name="viewport">
<meta name="x-apple-disable-message-reformatting">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta content="telephone=no" name="format-detection">
<title>Детали клиентского запроса:</title><!--[if (mso 16)]>
<style type="text/css">
a {text-decoration: none;}
</style>
<![endif]--><!--[if gte mso 9]><style>sup { font-size: 100% !important; }</style><![endif]--><!--[if gte mso 9]>
<xml>
<o:OfficeDocumentSettings>
<o:AllowPNG></o:AllowPNG>
<o:PixelsPerInch>96</o:PixelsPerInch>
</o:OfficeDocumentSettings>
</xml>
<![endif]-->
<style type="text/css">
#outlook a {
padding:0;
}
.ExternalClass {
width:100%;
}
.ExternalClass,
.ExternalClass p,
.ExternalClass span,
.ExternalClass font,
.ExternalClass td,
.ExternalClass div {
line-height:100%;
}
.es-button {
mso-style-priority:100!important;
text-decoration:none!important;
}
a[x-apple-data-detectors] {
color:inherit!important;
text-decoration:none!important;
font-size:inherit!important;
line-height:inherit!important;
}
.es-desk-hidden {
display:none;
float:left;
overflow:hidden;
width:0;
max-height:0;
line-height:0;
mso-hide:all;
}
@media only screen and (max-width: 650px) {
                .es-m-txt-l h3 {
                    padding-top: 14px !important; /* Mimics <br> spacing for mobile */
                }
            }
@media only screen and (max-width:600px) {p, ul li, ol li, a { line-height:150%!important } h1, h2, h3, h1 a, h2 a, h3 a { line-height:120%!important } h1 { font-size:30px!important; text-align:left } h2 { font-size:18px!important; text-align:left } h3 { font-size:14px!important; text-align:left } h1 a { text-align:left } .es-header-body h1 a, .es-content-body h1 a, .es-footer-body h1 a { font-size:30px!important } h2 a { text-align:left } .es-header-body h2 a, .es-content-body h2 a, .es-footer-body h2 a { font-size:18px!important } h3 a { text-align:left } .es-header-body h3 a, .es-content-body h3 a, .es-footer-body h3 a { font-size:14px!important } .es-menu td a { font-size:10px!important } .es-header-body p, .es-header-body ul li, .es-header-body ol li, .es-header-body a { font-size:12px!important } .es-content-body p, .es-content-body ul li, .es-content-body ol li, .es-content-body a { font-size:10px!important } .es-footer-body p, .es-footer-body ul li, .es-footer-body ol li, .es-footer-body a { font-size:12px!important } .es-infoblock p, .es-infoblock ul li, .es-infoblock ol li, .es-infoblock a { font-size:12px!important } *[class="gmail-fix"] { display:none!important } .es-m-txt-c, .es-m-txt-c h1, .es-m-txt-c h2, .es-m-txt-c h3 { text-align:center!important } .es-m-txt-r, .es-m-txt-r h1, .es-m-txt-r h2, .es-m-txt-r h3 { text-align:right!important } .es-m-txt-l, .es-m-txt-l h1, .es-m-txt-l h2, .es-m-txt-l h3 { text-align:left!important } .es-m-txt-r img, .es-m-txt-c img, .es-m-txt-l img { display:inline!important } .es-button-border { display:block!important } a.es-button, button.es-button { font-size:12px!important; display:block!important; border-left-width:0px!important; border-right-width:0px!important; padding-left:0px!important; padding-right:0px!important } .es-btn-fw { border-width:10px 0px!important; text-align:center!important } .es-adaptive table, .es-btn-fw, .es-btn-fw-brdr, .es-left, .es-right { width:100%!important } .es-content table, .es-header table, .es-footer table, .es-content, .es-footer, .es-header { width:100%!important; max-width:600px!important } .es-adapt-td { display:block!important; width:100%!important } .adapt-img { width:100%!important; height:auto!important } .es-m-p0 { padding:0!important } .es-m-p0r { padding-right:0!important } .es-m-p0l { padding-left:0!important } .es-m-p0t { padding-top:0!important } .es-m-p0b { padding-bottom:0!important } .es-m-p20b { padding-bottom:20px!important } .es-mobile-hidden, .es-hidden { display:none!important } tr.es-desk-hidden, td.es-desk-hidden, table.es-desk-hidden { width:auto!important; overflow:visible!important; float:none!important; max-height:inherit!important; line-height:inherit!important } tr.es-desk-hidden { display:table-row!important } table.es-desk-hidden { display:table!important } td.es-desk-menu-hidden { display:table-cell!important } .es-menu td { width:1%!important } table.es-table-not-adapt, .esd-block-html table { width:auto!important } table.es-social { display:inline-block!important } table.es-social td { display:inline-block!important } .es-desk-hidden { display:table-row!important; width:auto!important; overflow:visible!important; max-height:inherit!important } .es-m-p5 { padding:5px!important } .es-m-p5t { padding-top:5px!important } .es-m-p5b { padding-bottom:5px!important } .es-m-p5r { padding-right:5px!important } .es-m-p5l { padding-left:5px!important } .es-m-p10 { padding:10px!important } .es-m-p10t { padding-top:10px!important } .es-m-p10b { padding-bottom:10px!important } .es-m-p10r { padding-right:10px!important } .es-m-p10l { padding-left:10px!important } .es-m-p15 { padding:15px!important } .es-m-p15t { padding-top:15px!important } .es-m-p15b { padding-bottom:15px!important } .es-m-p15r { padding-right:15px!important } .es-m-p15l { padding-left:15px!important } .es-m-p20 { padding:20px!important } .es-m-p20t { padding-top:20px!important } .es-m-p20r { padding-right:20px!important } .es-m-p20l { padding-left:20px!important } .es-m-p25 { padding:25px!important } .es-m-p25t { padding-top:25px!important } .es-m-p25b { padding-bottom:25px!important } .es-m-p25r { padding-right:25px!important } .es-m-p25l { padding-left:25px!important } .es-m-p30 { padding:30px!important } .es-m-p30t { padding-top:30px!important } .es-m-p30b { padding-bottom:30px!important } .es-m-p30r { padding-right:30px!important } .es-m-p30l { padding-left:30px!important } .es-m-p35 { padding:35px!important } .es-m-p35t { padding-top:35px!important } .es-m-p35b { padding-bottom:35px!important } .es-m-p35r { padding-right:35px!important } .es-m-p35l { padding-left:35px!important } .es-m-p40 { padding:40px!important } .es-m-p40t { padding-top:40px!important } .es-m-p40b { padding-bottom:40px!important } .es-m-p40r { padding-right:40px!important } .es-m-p40l { padding-left:40px!important } .es-m-margin { padding-left:5px!important; padding-right:5px!important; padding-top:5px!important; padding-bottom:5px!important } }
@media screen and (max-width:384px) {.mail-message-content { width:414px!important } }
</style>
</head>
<body style="/* font-family:helvetica, 'helvetica neue', arial, verdana, sans-serif;width:100%;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;padding:0;Margin:0 */">
<div dir="ltr" class="es-wrapper-color" lang="ru" style="background-color:#F5F5F5"><!--[if gte mso 9]>
        <v:background xmlns:v="urn:schemas-microsoft-com:vml" fill="t">
            <v:fill type="tile" color="#f5f5f5"></v:fill>
        </v:background>
    <![endif]-->
<table class="es-wrapper" width="100%" cellspacing="0" cellpadding="0" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;padding:0;Margin:0;width:100%;height:100%;background-repeat:repeat;background-position:center top;background-color:#F5F5F5">
<tbody><tr style="border-collapse:collapse">
<td class="es-m-margin" valign="top" style="padding:0;Margin:0">
<table class="es-content es-mobile-hidden" cellspacing="0" cellpadding="0" align="center" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;table-layout:fixed !important;width:100%">
    <tbody><tr style="border-collapse:collapse">
    <td align="center" style="padding:0;Margin:0;">
    <table class="es-content-body" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;background-color:transparent;width:600px" cellspacing="0" cellpadding="0" align="center" role="none">
        <tbody><tr style="border-collapse:collapse">
        <td align="left" style="padding:0;Margin:0">
        <table width="100%" cellspacing="0" cellpadding="0" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
            <tbody><tr style="border-collapse:collapse">
            <td valign="top" align="center" style="padding:0;Margin:0;width:600px">
            <table width="100%" cellspacing="0" cellpadding="0" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                <tbody><tr style="border-collapse:collapse">
                <td align="center" height="20" style="padding:0;Margin:0;"></td>
                </tr>
            </tbody></table></td>
            </tr>
        </tbody></table></td>
        </tr>
    </tbody></table></td>
    </tr>
</tbody></table>
<table cellpadding="0" cellspacing="0" class="es-content" align="center" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;table-layout:fixed !important;width:100%">
    <tbody><tr style="border-collapse:collapse">
    <td align="center" style="padding:0;Margin:0;">
    <table class="es-content-body" cellspacing="0" cellpadding="0" align="center" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:separate;border-spacing:0px;background-color:#ededed;border-radius:25px;width:600px" bgcolor="#EDEDED" role="none">
        <tbody><tr style="border-collapse:collapse">
        <td align="left" style="padding:0;Margin:0">
        <table cellpadding="0" cellspacing="0" width="100%" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
            <tbody><tr style="border-collapse:collapse">
            <td align="center" valign="top" style="padding:0;Margin:0;width:600px">
            <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                <tbody><tr class="es-mobile-hidden" style="border-collapse:collapse">
                <td align="center" style="padding:0;Margin:0;font-size:0px"><img class="adapt-img" src="https://yogoort.ru/assets/img/login-parol/client_request.png?ver=2" alt="" style="display:block;border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic" width="600" height="226"></td>
                </tr><!--[if !mso]><!-- -->
                <tr class="es-desk-hidden" style="display:none;float:left;overflow:hidden;width:0;max-height:0;line-height:0;mso-hide:all;border-collapse:collapse">
                <td align="center" style="padding:0;Margin:0;font-size:0px"><img class="adapt-img" src="https://yogoort.ru/assets/img/login-parol/client_request_mob.png?ver=2" alt="" style="display:block;border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic" width="600" height="377"></td>
                </tr><!--<![endif]-->
            </tbody></table></td>
            </tr>
        </tbody></table></td>
        </tr>
        <tr style="border-collapse:collapse">
        <td class="es-m-p20r es-m-p20l" align="left" bgcolor="#ffffff" style="Margin:0;padding-bottom:15px;padding-top:30px;padding-left:30px;padding-right:30px;background-color:#ffffff;border-radius:0px 0px 25px 25px">
        <table cellpadding="0" cellspacing="0" width="100%" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
            <tbody><tr style="border-collapse:collapse">
            <td align="center" valign="top" style="padding:0;Margin:0;width:540px">
            <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                <tbody><tr style="border-collapse:collapse">
                <td class="es-m-txt-l" align="left" style="padding:0;Margin:0"><h2 style="Margin:0;line-height:22px;mso-line-height-rule:exactly;font-family:helvetica, 'helvetica neue', arial, verdana, sans-serif;font-size:18px;font-style:normal;font-weight:normal;color:#373737">Детали клиентского запроса</h2></td>
                </tr>
                <tr style="border-collapse:collapse">
                <td class="es-m-txt-l es-m-p15b" align="left" style="padding:0;Margin:0;padding-top:30px;padding-bottom:30px"><h3 style="Margin:0;line-height:17px;mso-line-height-rule:exactly;font-family:helvetica, 'helvetica neue', arial, verdana, sans-serif;font-size:14px;font-style:normal;font-weight:normal;color:#373737">Имя: $name<br>$contactDetail $messageHtml</h3></td>
                </tr>
                <tr style="border-collapse:collapse">
                <td class="es-m-txt-l es-m-p15b" align="left" style="padding:0;Margin:0;padding-bottom:30px"><h3 style="Margin:0;line-height:17px;mso-line-height-rule:exactly;font-family:helvetica, 'helvetica neue', arial, verdana, sans-serif;font-size:14px;font-style:normal;font-weight:normal;color:#373737">Свяжитесь с клиентом по указанным в запросе данным.</h3></td>
                </tr>
                <tr style="border-collapse:collapse">
                <td class="es-m-txt-c" align="center" style="padding:0;Margin:0;padding-top:15px"></td>
                </tr>
            </tbody></table></td>
            </tr>
        </tbody></table></td>
        </tr>
        <tr style="border-collapse:collapse">
        <td class="es-m-p20r es-m-p20l" align="left" style="padding:40px;Margin:0">
        <table cellpadding="0" cellspacing="0" width="100%" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
            <tbody><tr style="border-collapse:collapse">
            <td align="center" valign="top" style="padding:0;Margin:0;width:520px">
            <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                <tbody><tr style="border-collapse:collapse">
                <td align="center" class="es-m-p0t" style="padding:0;Margin:0;padding-top:20px;padding-bottom:40px;font-size:0">
                <table cellpadding="0" cellspacing="0" class="es-table-not-adapt es-social" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                    <tbody>{$social_html}
                    </tbody></table></td>
                    </tr>
                    <tr style="border-collapse:collapse">
                    <td class="es-m-txt-l es-m-p0t" align="left" style="padding:0;Margin:0;padding-top:10px"><p style="Margin:0;-webkit-text-size-adjust:none;-ms-text-size-adjust:none;mso-line-height-rule:exactly;font-family:helvetica, 'helvetica neue', arial, verdana, sans-serif;line-height:14px;color:#373737;font-size:12px">Поддержка: осуществляется через форму обратной связи на странице сайта <a target="_blank" href="{$support_link}" style="-webkit-text-size-adjust:none;-ms-text-size-adjust:none;mso-line-height-rule:exactly;text-decoration:none;font-size:12px">&#8220;О проекте&#8221;.</a></strong></p></td>
                    </tr>
                    <tr style="border-collapse:collapse">
                    <td class="es-m-txt-l" align="left" style="padding:0;Margin:0;padding-top:10px"><p style="Margin:0;-webkit-text-size-adjust:none;-ms-text-size-adjust:none;mso-line-height-rule:exactly;font-family:helvetica, 'helvetica neue', arial, verdana, sans-serif;line-height:14px;color:#373737;font-size:12px">ИП Швырков ИД ИНН 772788549260</p></td>
                    </tr>
                    <tr style="border-collapse:collapse">
                    <td class="es-m-txt-l es-m-p0b" align="left" style="padding:0;Margin:0;padding-bottom:10px;padding-top:15px"><p style="Margin:0;-webkit-text-size-adjust:none;-ms-text-size-adjust:none;mso-line-height-rule:exactly;font-family:helvetica, 'helvetica neue', arial, verdana, sans-serif;line-height:14px;color:#373737;font-size:12px">Вы получили это письмо, так как по этому адресу был зарегистрирован аккаунт на <a target="_blank" href="{$site_url}">yogoort.ru</a> Если вы не регистрировались на сайте, просто проигнорируйте это сообщение.</p></td>
                    </tr>
                    <tr style="border-collapse:collapse">
                <td class="es-m-txt-c es-m-p35t" align="center" style="padding:0;Margin:0;padding-top:40px"><p style="Margin:0;-webkit-text-size-adjust:none;-ms-text-size-adjust:none;mso-line-height-rule:exactly;font-family:helvetica, 'helvetica neue', arial, verdana, sans-serif;line-height:17px;color:#373737;font-size:14px">ЙОГУРТ 2020 © - удобный сервис по поиску лучших студий йоги. Все права защищены.</p></td>
                </tr>
                    <tr style="border-collapse:collapse">
                    <td align="center" style="padding:0;Margin:0;padding-top:25px;font-size:0px"><a target="_blank" href="{$site_url}" style="-webkit-text-size-adjust:none;-ms-text-size-adjust:none;mso-line-height-rule:exactly;text-decoration:none;color:#3E8EB8;font-size:14px"><img src="https://yogoort.ru/assets/img/login-parol/yogoortru.png" alt="" style="display:block;border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic" width="105" height="18"></a></td>
                    </tr>
                </tbody></table></td>
            </tr>
        </tbody></table></td>
        </tr>
    </tbody></table></td>
    </tr>
</tbody></table></td>
</tr>
</tbody></table>
</div>

</body></html>
EOF;

    if (send_mail_smtp($email, $title, $body)) {
        $json['success'] = 'Для подтверждения прав мы направили на указанную вами электронную почту письмо с инструкциями.';
    } else {
        $json['error'] = 'Ошибка при отправке письма. Повторите попытку позже или обратитесь в поддержку.';
    }

    responseJson($json);
}
