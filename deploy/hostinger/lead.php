<?php
/**
 * Lead endpoint of the static site on Hostinger, the PHP twin of src/app/api/lead/route.ts. The form posts JSON to
 * /api/lead (rewritten here by .htaccess). The questions, their Polish labels and the experts come from
 * lead-form.json, written from src/lib/forms.ts at build time, so the sheet columns match the Vercel version.
 *
 * Secrets live outside public_html in ../../lead-config.php (see deploy/hostinger/lead-config.example.php). With
 * nothing configured the endpoint answers 503, never a false success.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function reply(int $status, bool $ok): never
{
    http_response_code($status);
    echo json_encode(['ok' => $ok]);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(405, false);

$configFile = dirname(__DIR__, 2) . '/lead-config.php';
$config = is_file($configFile) ? include $configFile : [];
if (!is_array($config)) $config = [];
$form = json_decode((string) @file_get_contents(__DIR__ . '/lead-form.json'), true);
if (!is_array($form)) reply(500, false);

// At most 6 leads per address in 10 minutes.
$ip = $_SERVER['REMOTE_ADDR'] ?? 'local';
$dir = sys_get_temp_dir() . '/matsura-leads';
if (!is_dir($dir)) @mkdir($dir, 0700, true);
$file = $dir . '/' . hash('sha256', $ip);
$now = time();
$hits = is_file($file) ? array_values(array_filter(array_map('intval', explode(',', (string) file_get_contents($file))), fn ($t) => $now - $t < 600)) : [];
$hits[] = $now;
@file_put_contents($file, implode(',', $hits), LOCK_EX);
if (count($hits) > 6) reply(429, false);

$raw = (string) file_get_contents('php://input');
if (strlen($raw) > 20000) reply(413, false);
$body = json_decode($raw, true);
if (!is_array($body)) reply(400, false);

$kind = $body['kind'] ?? '';
if (!in_array($kind, ['consultation', 'booking'], true)) reply(400, false);

// Bots get a normal-looking success and nothing is stored.
$startedAt = is_numeric($body['startedAt'] ?? null) ? (float) $body['startedAt'] : 0.0;
if (!empty($body['website']) || microtime(true) * 1000 - $startedAt < 2500) reply(200, true);

$values = $body['values'] ?? null;
if (!is_array($values) || ($values['consent'] ?? null) !== true) reply(400, false);

$fields = $form['fields'];
$clean = [];
foreach ($fields as $f) {
    $name = $f['name'];
    $v = $values[$name] ?? null;
    if ($f['type'] === 'checkbox') {
        $clean[$name] = $v === true;
        continue;
    }
    if ($v === null || $v === '') {
        if (!empty($f['required'])) reply(400, false);
        $clean[$name] = '';
        continue;
    }
    if (!is_string($v)) reply(400, false);
    $v = trim($v);
    if (mb_strlen($v) > 2000) reply(400, false);
    if (!empty($f['required']) && $v === '') reply(400, false);
    if ($name === 'name' && mb_strlen($v) < 2) reply(400, false);
    if ($f['type'] === 'tel' && !preg_match('/^\+?[\d\s()-]{9,20}$/', $v)) reply(400, false);
    if ($f['type'] === 'email' && !filter_var($v, FILTER_VALIDATE_EMAIL)) reply(400, false);
    if (!empty($f['options']) && !in_array($v, array_column($f['options'], 'value'), true)) reply(400, false);
    $clean[$name] = $v;
}

/** A stored answer in readable form: the Polish option label, or tak/nie for a checkbox. */
function answer(array $f, $v): string
{
    if ($f['type'] === 'checkbox') return $v ? 'tak' : 'nie';
    foreach ($f['options'] ?? [] as $o) if ($o['value'] === $v) return $o['label'];
    return (string) $v;
}

// Only a known expert is kept; anything else books with the office.
$expert = null;
foreach ($form['experts'] as $e) if ($e['id'] === ($body['expert'] ?? null)) $expert = $e;

$locale = mb_substr((string) ($body['locale'] ?? ''), 0, 8);
$page = mb_substr((string) ($body['page'] ?? ''), 0, 300);
$expertName = $expert['name'] ?? '';
$subjects = ['consultation' => 'konsultacja (formularz na stronie)', 'booking' => 'konsultacja (okno)'];
$subject = 'Nowe zgłoszenie: ' . $subjects[$kind] . ($expert ? ' · ' . $expertName : '');
$lines = [];
foreach ($fields as $f) if (empty($f['sensitive'])) $lines[] = $f['name'] . ': ' . answer($f, $clean[$f['name']]);
$text = implode("\n", array_merge([
    'Formularz: ' . $kind,
    'Ekspert: ' . ($expert ? $expertName : 'biuro (bez wyboru)'),
    'Język: ' . $locale,
    'Strona: ' . $page,
    '',
], $lines));

function post_json(string $url, array $payload, array $headers = []): array
{
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
        CURLOPT_HTTPHEADER => array_merge(['Content-Type: application/json'], $headers),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_TIMEOUT => 20,
    ]);
    $out = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    return [$status, is_string($out) ? $out : ''];
}

$delivered = false;
$attempted = false;

// Google Sheet through the Apps Script web app (docs/google-sheet-apps-script.gs).
if (!empty($config['sheet_webhook']) && !empty($config['sheet_secret'])) {
    $attempted = true;
    $headings = ['Data', 'Formularz', 'Język', 'Strona', 'Ekspert'];
    $row = [(new DateTime('now', new DateTimeZone('Europe/Warsaw')))->format('j.m.Y, H:i:s'), $kind, $locale, $page, $expertName];
    foreach ($fields as $f) {
        $headings[] = $f['heading'];
        $row[] = answer($f, $clean[$f['name']]);
    }
    [$status, $out] = post_json($config['sheet_webhook'], ['secret' => $config['sheet_secret'], 'expert' => $expertName, 'headers' => $headings, 'values' => $row]);
    $reply = json_decode($out, true);
    if ($status >= 200 && $status < 300 && !empty($reply['ok'])) $delivered = true;
    else error_log("[lead] sheet webhook failed: $status");
}

$to = array_values(array_filter([
    $config['email_to'] ?? '',
    $expert ? ($config['email_experts'][$expert['id']] ?? '') : '',
]));

if ($to) {
    if (!empty($config['resend_api_key']) && !empty($config['email_from'])) {
        // Email through resend.com, as on Vercel.
        $attempted = true;
        [$status] = post_json('https://api.resend.com/emails', ['from' => $config['email_from'], 'to' => $to, 'subject' => $subject, 'text' => $text], ['Authorization: Bearer ' . $config['resend_api_key']]);
        if ($status >= 200 && $status < 300) $delivered = true;
        else error_log("[lead] resend failed: $status");
    } elseif (!empty($config['email_from'])) {
        // Or the hosting's own mail; email_from must be a mailbox on this domain.
        $attempted = true;
        $headers = implode("\r\n", ['From: ' . $config['email_from'], 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit']);
        if (mail(implode(',', $to), mb_encode_mimeheader($subject, 'UTF-8'), $text, $headers)) $delivered = true;
        else error_log('[lead] mail() failed');
    }
}

// Never report success when the lead would be lost.
if (!$attempted) reply(503, false);
reply($delivered ? 200 : 502, $delivered);
