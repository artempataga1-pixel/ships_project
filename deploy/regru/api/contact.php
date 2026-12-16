<?php
/* ── Приём заявок с формы «Контакты» на хостинге Reg.ru ───────────────────

   Повторяет src/app/api/contact/route.ts (тот работает на Vercel): та же
   проверка полей и то же письмо. Telegram не подключён — по просьбе
   заказчика (01.12.2026) заявки идут только на почту.

   Настройки почты — в lead-config.php рядом (в репозиторий не кладётся,
   образец: lead-config.example.php). Есть SMTP — письмо уходит через него
   (Яндекс 360: smtp.yandex.ru, 465, пароль приложения). Нет — через mail()
   хостинга. Адрес /api/contact ведёт сюда правилом в .htaccess.

   Совместим с PHP 7.3 (на хостинге стояла 7.3): без стрелочных функций. */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, ['ok' => false, 'error' => 'method']);
}

/* Только JSON и только со своего сайта */
$contentType = strtolower($_SERVER['CONTENT_TYPE'] ?? '');
if (strpos($contentType, 'application/json') !== 0) {
    respond(415, ['ok' => false, 'error' => 'bad_request']);
}
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $originHost = parse_url($origin, PHP_URL_HOST) ?: '';
    $host = preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '');
    if (strcasecmp($originHost, $host) !== 0) {
        respond(403, ['ok' => false, 'error' => 'forbidden']);
    }
}

$raw = file_get_contents('php://input', false, null, 0, 64 * 1024);
$body = json_decode($raw ?: '', true);
if (!is_array($body) || array_is_list_compat($body)) {
    respond(400, ['ok' => false, 'error' => 'bad_request']);
}

function array_is_list_compat(array $a): bool
{
    return $a !== [] && array_keys($a) === range(0, count($a) - 1);
}

function str_field(array $b, string $key): string
{
    return isset($b[$key]) && is_string($b[$key]) ? trim($b[$key]) : '';
}

function mb_len(string $s): int
{
    return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen($s);
}

$name = str_field($body, 'name');
$phone = preg_replace('/\D/', '', str_field($body, 'phone'));
$email = str_field($body, 'email');
$practice = str_field($body, 'practice');
$contactWay = str_field($body, 'contactWay');
$message = str_field($body, 'message');
$honeypot = str_field($body, 'hp_note');
$consent = ($body['consent'] ?? null) === true;
// Согласие на рассылку — отдельное, необязательное
$marketingConsent = ($body['marketingConsent'] ?? null) === true;
$pageRaw = str_field($body, 'page');
$page = (strpos($pageRaw, '/') === 0 && strpos($pageRaw, '//') !== 0 && mb_len($pageRaw) <= 300) ? $pageRaw : '';

/* Honeypot: поле людям не видно — заполнено ботом. Фейковый успех. */
if ($honeypot !== '') {
    respond(200, ['ok' => true]);
}

$valid = $consent
    && $name !== '' && mb_len($name) <= 200
    && strlen($phone) === 11 && ($phone[0] === '7' || $phone[0] === '8')
    && mb_len($message) <= 2000
    && mb_len($email) <= 200
    && mb_len($contactWay) <= 200
    && mb_len($practice) <= 200;
if (!$valid) {
    respond(400, ['ok' => false, 'error' => 'validation']);
}

/* Не больше 5 заявок за 10 минут с одного IP (счётчик — файл во временной папке) */
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$rateFile = rtrim(sys_get_temp_dir(), '/') . '/shp-lead-' . md5($ip);
$now = time();
$hits = [];
if (is_file($rateFile)) {
    $hits = array_filter(array_map('intval', explode(',', (string) @file_get_contents($rateFile))), function ($t) use ($now) {
        return $now - $t < 600;
    });
}
if (count($hits) >= 5) {
    respond(429, ['ok' => false, 'error' => 'rate_limited']);
}
$hits[] = $now;
@file_put_contents($rateFile, implode(',', $hits));

/* Источник перехода (utm_*, referrer) из sessionStorage посетителя */
function clip($v): string
{
    return is_string($v) ? mb_substr_compat(trim($v), 300) : '';
}
function mb_substr_compat(string $s, int $len): string
{
    return function_exists('mb_substr') ? mb_substr($s, 0, $len, 'UTF-8') : substr($s, 0, $len);
}
$sourceText = '';
if (isset($body['source']) && is_array($body['source'])) {
    $src = $body['source'];
    $parts = [];
    $utm = [];
    if (isset($src['utm']) && is_array($src['utm'])) {
        foreach (['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as $k) {
            $v = clip($src['utm'][$k] ?? '');
            if ($v !== '') $utm[] = "$k=$v";
        }
    }
    if ($utm) $parts[] = implode(', ', $utm);
    $ref = clip($src['referrer'] ?? '');
    if ($ref !== '') $parts[] = "переход с $ref";
    $landing = clip($src['landing'] ?? '');
    if ($parts && strpos($landing, '/') === 0 && strpos($landing, '//') !== 0) $parts[] = 'вход на ' . rawurldecode($landing);
    $sourceText = implode('; ', $parts);
}

$moscow = new DateTime('now', new DateTimeZone('Europe/Moscow'));
$number = '#' . $moscow->format('dm-Hi');
$time = $moscow->format('d.m.Y, H:i') . ' (МСК)';
$phoneFmt = sprintf('+7 (%s) %s-%s-%s', substr($phone, 1, 3), substr($phone, 4, 3), substr($phone, 7, 2), substr($phone, 9, 2));

$rows = [
    ['Имя', $name],
    ['Телефон', $phoneFmt],
    ['Как удобнее связаться', $contactWay !== '' ? $contactWay : '—'],
];
if ($email !== '') $rows[] = ['E-mail', $email];
$rows[] = ['Сообщение', $message !== '' ? $message : '—'];
$rows[] = ['Практика (по странице)', $practice !== '' ? $practice : '—'];
$rows[] = ['Страница', $page !== '' ? rawurldecode($page) : '—'];
$rows[] = ['Источник', $sourceText !== '' ? $sourceText : 'прямой заход'];
$rows[] = ['Согласие на обработку ПДн', "получено $time (редакция № 1 от 16.12.2026, /docs/personal-data-consent.docx)"];
$rows[] = ['Согласие на рассылку', $marketingConsent ? "получено $time (редакция № 1 от 16.12.2026, /docs/marketing-consent.docx)" : 'не дано'];

$h = function (string $s): string {
    return htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
};
$subject = "Заявка с сайта $number: $name";
$text = "Новая заявка $number\n\n" . implode("\n", array_map(function ($r) {
    return "{$r[0]}: {$r[1]}";
}, $rows)) . "\n\n$time";
$html = '<h2 style="font-family:Arial,sans-serif">Новая заявка ' . $h($number) . '</h2>'
    . '<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">'
    . implode('', array_map(function ($r) use ($h) {
        return '<tr><td style="color:#666;vertical-align:top;white-space:nowrap">' . $h($r[0])
            . '</td><td style="white-space:pre-wrap">' . $h($r[1]) . '</td></tr>';
    }, $rows))
    . '</table><p style="font-family:Arial,sans-serif;color:#888;font-size:12px">' . $h($time) . '</p>';

$configFile = __DIR__ . '/lead-config.php';
$config = is_file($configFile) ? (include $configFile) : [];
if (!is_array($config)) $config = [];
$to = array_values(array_filter(array_map('trim', explode(',', (string) ($config['lead_email_to'] ?? '')))));
if (!$to) {
    error_log('[contact] не настроен lead_email_to в lead-config.php');
    respond(500, ['ok' => false, 'error' => 'config']);
}

$delivered = send_lead($config, $to, $subject, $text, $html);
error_log("[contact] заявка $number, телефон +7 *** ***-**-" . substr($phone, -2) . ($delivered ? '' : ' — НЕ доставлена'));
if (!$delivered) {
    respond(502, ['ok' => false, 'error' => 'delivery']);
}
respond(200, ['ok' => true]);

/* ── Отправка письма ── */

function encode_header(string $s): string
{
    return '=?UTF-8?B?' . base64_encode($s) . '?=';
}

function build_message(string $from, array $to, string $subject, string $text, string $html, bool $withHeaders): array
{
    $boundary = 'b' . bin2hex(random_bytes(12));
    $headers = [
        'MIME-Version: 1.0',
        'From: ' . encode_header('Сайт «Шумская и партнёры»') . " <$from>",
        'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
    ];
    if ($withHeaders) {
        array_unshift($headers, 'Date: ' . date('r'), 'To: ' . implode(', ', $to), 'Subject: ' . encode_header($subject));
        $headers[] = 'Message-ID: <' . bin2hex(random_bytes(10)) . '@' . (explode('@', $from)[1] ?? 'localhost') . '>';
    }
    $body = "--$boundary\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($text))
        . "--$boundary\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($html))
        . "--$boundary--\r\n";
    return [$headers, $body];
}

function send_lead(array $c, array $to, string $subject, string $text, string $html): bool
{
    $host = (string) ($c['smtp_host'] ?? '');
    $user = (string) ($c['smtp_user'] ?? '');
    $pass = (string) ($c['smtp_pass'] ?? '');
    $from = (string) ($c['lead_email_from'] ?? '') ?: $user;

    if ($host !== '' && $user !== '' && $pass !== '') {
        return smtp_send($host, (int) ($c['smtp_port'] ?? 465) ?: 465, $user, $pass, $from, $to, $subject, $text, $html);
    }
    /* Без SMTP — mail() хостинга. Отправитель — ящик на домене сайта. */
    if ($from === '') $from = 'no-reply@' . preg_replace('/^www\./', '', $_SERVER['HTTP_HOST'] ?? 'localhost');
    [$headers, $body] = build_message($from, $to, $subject, $text, $html, false);
    return @mail(implode(', ', $to), encode_header($subject), $body, implode("\r\n", $headers), '-f' . $from);
}

function smtp_send(string $host, int $port, string $user, string $pass, string $from, array $to, string $subject, string $text, string $html): bool
{
    $remote = ($port === 465 ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]);
    $fp = @stream_socket_client($remote, $errno, $errstr, 8, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) {
        error_log("[contact] SMTP: нет соединения с $remote: $errstr");
        return false;
    }
    stream_set_timeout($fp, 10);

    $read = function () use ($fp): string {
        $data = '';
        while (($line = fgets($fp, 1024)) !== false) {
            $data .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') break;
        }
        return $data;
    };
    $cmd = function (string $line, array $ok) use ($fp, $read): bool {
        if ($line !== '') fwrite($fp, $line . "\r\n");
        $resp = $read();
        $code = (int) substr($resp, 0, 3);
        if (!in_array($code, $ok, true)) {
            /* В лог — только код и ответ сервера, без логина и пароля */
            error_log('[contact] SMTP ответил ' . trim($resp));
            return false;
        }
        return true;
    };

    $ehlo = 'EHLO ' . (preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? 'localhost'));
    $ok = $cmd('', [220]) && $cmd($ehlo, [250]);
    if ($ok && $port !== 465) {
        /* На 587 — только с шифрованием, без отката на открытый канал */
        $ok = $cmd('STARTTLS', [220])
            && stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT)
            && $cmd($ehlo, [250]);
    }
    $ok = $ok && $cmd('AUTH LOGIN', [334]) && $cmd(base64_encode($user), [334]) && $cmd(base64_encode($pass), [235])
        && $cmd("MAIL FROM:<$from>", [250]);
    foreach ($to as $rcpt) {
        $ok = $ok && $cmd("RCPT TO:<$rcpt>", [250, 251]);
    }
    if ($ok) {
        [$headers, $body] = build_message($from, $to, $subject, $text, $html, true);
        $data = implode("\r\n", $headers) . "\r\n\r\n" . $body;
        $data = preg_replace('/^\./m', '..', $data);
        $ok = $cmd('DATA', [354]) && $cmd($data . "\r\n.", [250]);
    }
    @fwrite($fp, "QUIT\r\n");
    fclose($fp);
    return $ok;
}
