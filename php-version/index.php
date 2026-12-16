<?php
require_once __DIR__ . '/config.php';

$db = get_db_connection();
$stmt = $db->query("SELECT * FROM events WHERE status = 'ACTIVE' LIMIT 1");
$event = $stmt->fetch();

$search_num = $_GET['inv'] ?? '';
$guest_inv = null;

if (!empty($search_num)) {
    $stmt = $db->prepare("SELECT i.*, g.name as guest_name, g.category, e.name as event_name, e.honoree, e.date, e.time, e.venue, e.dress_code FROM invitations i JOIN guests g ON i.guest_id = g.id JOIN events e ON i.event_id = e.id WHERE i.invitation_number = ? OR i.token_raw = ? LIMIT 1");
    $stmt->execute([$search_num, $search_num]);
    $guest_inv = $stmt->fetch();
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sample Send-Off - Digital Invitation Portal</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-[#050B0B] text-amber-50 font-sans min-h-screen flex flex-col justify-between">
    <header class="border-b border-amber-500/20 bg-[#101C1B] px-6 py-4 flex justify-between items-center">
        <div className="font-serif font-bold text-amber-400 text-lg">MARY'S SEND-OFF</div>
        <div class="space-x-3">
            <a href="scanner.php" class="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold">Scanner</a>
            <a href="login.php" class="bg-zinc-900 border border-amber-500/30 text-amber-300 px-3.5 py-2 rounded-xl text-xs">Admin Login</a>
        </div>
    </header>

    <main class="max-w-3xl mx-auto px-4 py-12 text-center space-y-6">
        <h1 class="text-4xl font-serif font-bold text-white"><?= htmlspecialchars($event['name'] ?? "Sample Send-Off") ?></h1>
        <p class="text-zinc-400 text-sm">Honoring: <span class="text-amber-300 font-bold"><?= htmlspecialchars($event['honoree'] ?? "Jane Doe") ?></span></p>

        <form method="GET" class="max-w-md mx-auto bg-[#101C1B] border border-amber-500/30 p-2 rounded-2xl flex">
            <input type="text" name="inv" placeholder="Enter Invitation No e.g. SAMPLE-2026-0001" value="<?= htmlspecialchars($search_num) ?>" class="flex-1 bg-transparent px-3 py-2 text-xs font-mono text-white focus:outline-none" />
            <button type="submit" class="bg-amber-500 text-black px-4 py-2 rounded-xl font-bold text-xs">View Pass</button>
        </form>

        <?php if ($guest_inv): ?>
            <div class="bg-[#101C1B] border-2 border-amber-500/50 p-6 rounded-3xl text-left space-y-4 max-w-md mx-auto shadow-2xl">
                <div class="text-xs text-amber-400 font-mono">INV NO: <?= htmlspecialchars($guest_inv['invitation_number']) ?></div>
                <div class="text-2xl font-serif font-bold text-white"><?= htmlspecialchars($guest_inv['guest_name']) ?></div>
                <div class="text-amber-300 font-bold text-sm"><?= htmlspecialchars($guest_inv['invitation_type']) ?> INVITATION • <?= htmlspecialchars($guest_inv['seats']) ?> SEATS</div>
                <div class="bg-white p-3 rounded-2xl inline-block">
                    <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=<?= urlencode(APP_URL . "/validate.php?token=" . $guest_inv['token_raw']) ?>" class="w-40 h-40" />
                </div>
                <div class="text-xs text-zinc-300 space-y-1">
                    <div>Date: <?= htmlspecialchars($guest_inv['date']) ?></div>
                    <div>Venue: <?= htmlspecialchars($guest_inv['venue']) ?></div>
                    <div>Dress Code: <span class="text-amber-400 font-bold"><?= htmlspecialchars($guest_inv['dress_code']) ?></span></div>
                </div>
            </div>
        <?php endif; ?>
    </main>

    <footer class="py-6 text-center text-xs text-zinc-600 border-t border-amber-500/10">
        © Digital Invitation & QR Validation Management System
    </footer>
</body>
</html>
