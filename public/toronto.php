<?php
// Shared hosting equivalent of the Sites Toronto observation route.
header('Content-Type: application/json');
header('Cache-Control: private, no-store');
ini_set('display_errors', '0');

function captureSky($last) {
    $ch = curl_init('https://opendata.toronto.ca/transportation/tmc/rescucameraimages/CameraImages/loc9207.jpg');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true, CURLOPT_FILETIME => true,
        CURLOPT_TIMEOUT => 9, CURLOPT_MAXFILESIZE => 6500000,
    ]);
    $bytes = curl_exec($ch);
    $published = curl_getinfo($ch, CURLINFO_FILETIME);
    if (!$bytes || curl_getinfo($ch, CURLINFO_HTTP_CODE) !== 200 ||
        $published <= $last || $published > time() || time() - $published >= 900 ||
        intdiv($published, 900) === intdiv($last, 900) ||
        strlen($bytes) < 10000 || strlen($bytes) > 6500000) return null;
    $size = @getimagesizefromstring($bytes);
    if (!$size || $size[0] !== 1920 || $size[1] !== 1080 || $size[2] !== IMAGETYPE_PNG) return null;
    $image = @imagecreatefromstring($bytes);
    if (!$image || !imageistruecolor($image)) return null;

    // Sample only the upper skyline, excluding the road and the camera overlay.
    $pixels = [];
    for ($y = 10; $y < 305; $y += 4) {
        for ($x = 20; $x < 1190; $x += 4) {
            $rgb = imagecolorat($image, $x, $y) & 0xffffff;
            $r = $rgb >> 16;
            $g = ($rgb >> 8) & 255;
            $b = $rgb & 255;
            if (max($r,$g,$b) < 5 || min($r,$g,$b) > 250) continue;
            $pixels[] = [54*$r + 183*$g + 19*$b, $rgb];
        }
    }
    usort($pixels, fn($a,$b) => $a[0] <=> $b[0]);
    $n = count($pixels);
    $at = fn($q) => $pixels[(int)($q*$n)];
    if ($n < 2000 || $at(.995)[0] - $at(.02)[0] < 3072) return null;
    $colours = array_map(fn($q) => sprintf('#%06X', $at($q)[1]), [.045,.27,.56,.85,.996]);
    if (count(array_unique($colours)) < 4) return null;
    return ['published' => $published * 1000, 'colours' => $colours];
}

// Keep only timestamps and colours outside the document root.
$path = dirname(__DIR__) . '/.chromatic-sky.json';
$rows = [];
$lock = @fopen($path . '.lock', 'c+');
$owned = $lock && flock($lock, LOCK_EX | LOCK_NB);
$history = json_decode(@file_get_contents($path) ?: '[]', true);
foreach ($history ?: [] as $row) {
    if ($row['published'] > (time()-87300)*1000) $rows[] = $row;
}
if ($owned && time() - (int)stream_get_contents($lock) >= 90) {
    rewind($lock);
    fwrite($lock, (string)time());
    $last = intdiv($rows[0]['published'] ?? 0, 1000);
    try {
        if (intdiv(time(),900) !== intdiv($last,900) && ($frame = captureSky($last))) {
            array_unshift($rows, $frame);
            if (file_put_contents($path.'.tmp', json_encode($rows)) !== false) rename($path.'.tmp', $path);
        }
    } catch (Throwable $e) {
        error_log('Toronto camera unavailable: '.$e->getMessage());
    }
}
echo json_encode(['observations' => $rows]);

