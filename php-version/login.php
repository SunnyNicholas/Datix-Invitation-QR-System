<?php
require_once __DIR__ . '/config.php';

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? '');
    $password = $_POST['password'] ?? '';

    $db = get_db_connection();
    $stmt = $db->prepare("SELECT * FROM users WHERE username = ? AND status = 'ACTIVE' LIMIT 1");
    $stmt->execute([$username]);
    $user = $stmt->fetch();

    if ($user && password_verify($password, $user['password'])) {
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['username'] = $user['username'];
        $_SESSION['user_name'] = $user['name'];
        $_SESSION['user_role'] = $user['role'];
        $_SESSION['entrance_id'] = $user['entrance_id'];

        header("Location: dashboard.php");
        exit;
    } else {
        $error = "Invalid username or password.";
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sample Send-Off - Admin Login</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-[#050B0B] text-amber-50 font-sans min-h-screen flex items-center justify-center p-4">
    <div class="max-w-md w-full bg-[#101C1B] border border-amber-500/30 rounded-3xl p-8 space-y-6 shadow-2xl">
        <div class="text-center space-y-1">
            <h1 class="text-2xl font-serif font-bold text-amber-400">MARY'S SEND-OFF</h1>
            <p class="text-xs text-zinc-400 font-mono">cPanel PHP Admin Portal</p>
        </div>

        <?php if ($error): ?>
            <div class="bg-rose-950 border border-rose-500 text-rose-200 text-xs p-3 rounded-xl"><?= htmlspecialchars($error) ?></div>
        <?php endif; ?>

        <form method="POST" class="space-y-4">
            <div>
                <label class="text-xs text-zinc-400 block mb-1">Username</label>
                <input type="text" name="username" required class="w-full bg-zinc-950 border border-amber-500/30 rounded-xl px-4 py-3 text-sm text-white focus:outline-none" placeholder="admin" />
            </div>
            <div>
                <label class="text-xs text-zinc-400 block mb-1">Password</label>
                <input type="password" name="password" required class="w-full bg-zinc-950 border border-amber-500/30 rounded-xl px-4 py-3 text-sm text-white focus:outline-none" placeholder="••••••••" />
            </div>
            <button type="submit" class="w-full bg-amber-500 text-black font-bold py-3.5 rounded-xl text-sm hover:bg-amber-400">Sign In</button>
        </form>
    </div>
</body>
</html>
