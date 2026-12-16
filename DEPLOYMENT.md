# NAMECHEAP STELLAR SHARED HOSTING DEPLOYMENT GUIDE

**System:** MARY'S SEND-OFF DIGITAL INVITATION & QR VALIDATION MANAGEMENT SYSTEM

---

## 1. REQUIREMENTS

- Namecheap Stellar / Stellar Plus Shared Hosting Account
- PHP 8.2+ Enabled in cPanel Select PHP Version
- MySQL 8+ / MariaDB Database
- SSL Certificate (Namecheap AutoSSL / Let's Encrypt enabled for HTTPS)

---

## 2. STEP-BY-STEP cPANEL DEPLOYMENT INSTRUCTIONS

### Step 1: Database Setup
1. Log into your Namecheap cPanel account.
2. Open **MySQL Database Wizard**.
3. Create a new database (e.g. `cpaneluser_marys_db`).
4. Create a database user (e.g. `cpaneluser_admin`) and set a strong password.
5. Grant **ALL PRIVILEGES** to the user.
6. Open **phpMyAdmin** from cPanel.
7. Select `cpaneluser_marys_db` and click **Import**.
8. Upload `php-version/schema.sql` and run the execution script.

### Step 2: Upload Web Files
1. In cPanel, open **File Manager**.
2. Navigate to `public_html` (or your subdomain directory e.g., `invitations.yourdomain.com`).
3. Upload the files from the `php-version/` directory or upload the repository assets.
4. Extract files into `public_html`.

### Step 3: Configure Database Credentials
1. Edit `config.php` in `public_html`.
2. Update the credentials to match your MySQL database:
```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'cpaneluser_marys_db');
define('DB_USER', 'cpaneluser_admin');
define('DB_PASS', 'YourSecurePasswordHere123!');
define('APP_URL', 'https://yourdomain.com');
```

### Step 4: Install PHP Dependencies (Optional / Included)
If using Composer on Namecheap SSH or cPanel Terminal:
```bash
composer install --no-dev --optimize-autoloader
```
*(If SSH is disabled on your shared hosting plan, all required static assets and QR generation scripts run seamlessly with embedded fallback HTTP APIs).*

### Step 5: Test Web Portal & Mobile QR Scanner
1. Visit `https://yourdomain.com/` to verify the public invitation lookup page.
2. Visit `https://yourdomain.com/login.php` to sign into the Admin Panel with the admin account you set up, then change its password.
3. Test the mobile camera scanner at `https://yourdomain.com/scanner.php`.

---

## 3. SECURITY & PRODUCTION CHECKLIST

- Ensure HTTPS/SSL is active (`.htaccess` automatically redirects HTTP to HTTPS).
- Change the default administrator password immediately upon first login in `ADMIN PANEL -> STAFF`.
- File Permissions: Folders `755`, PHP files `644`, `config.php` `600`.
- Regular cPanel Automated Backups enabled for MySQL database and uploaded images.
