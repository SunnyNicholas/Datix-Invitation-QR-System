-- MySQL Schema for Sample Send-Off Digital Invitation Management System
-- Deployable on Namecheap Stellar Shared Hosting (PHP 8.2+ / MySQL 8+)

SET FOREIGN_KEY_CHECKS=0;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS check_ins;
DROP TABLE IF EXISTS invitations;
DROP TABLE IF EXISTS invitation_templates;
DROP TABLE IF EXISTS guests;
DROP TABLE IF EXISTS entrances;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS=1;

-- Users Table
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NULL,
  username VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('ADMIN', 'CHECK_IN_STAFF', 'VIEWER') NOT NULL DEFAULT 'ADMIN',
  entrance_id INT NULL,
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Events Table
CREATE TABLE events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  honoree VARCHAR(255) NOT NULL,
  date VARCHAR(100) NOT NULL,
  time VARCHAR(100) NOT NULL,
  venue VARCHAR(255) NOT NULL,
  dress_code VARCHAR(255) NOT NULL,
  contact_1 VARCHAR(255) NOT NULL,
  contact_2 VARCHAR(255) NOT NULL,
  logo VARCHAR(255) NULL,
  status ENUM('ACTIVE', 'COMPLETED', 'ARCHIVED') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Entrances Table
CREATE TABLE entrances (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  location VARCHAR(255) NULL,
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Guests Table
CREATE TABLE guests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NULL,
  email VARCHAR(100) NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'Guest',
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Invitation Templates Table
CREATE TABLE invitation_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT NULL,
  background_path TEXT NULL,
  width INT NOT NULL DEFAULT 1080,
  height INT NOT NULL DEFAULT 1350,
  orientation VARCHAR(50) NOT NULL DEFAULT 'PORTRAIT',
  canvas_json LONGTEXT NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Invitations Table
CREATE TABLE invitations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guest_id INT NOT NULL,
  event_id INT NOT NULL,
  template_id INT NULL,
  invitation_number VARCHAR(100) NOT NULL UNIQUE,
  invitation_type VARCHAR(100) NOT NULL DEFAULT 'Single',
  seats INT NOT NULL DEFAULT 1,
  custom_fields JSON NULL,
  token_raw VARCHAR(255) NOT NULL,
  token_hash VARCHAR(255) NOT NULL,
  status ENUM('VALID', 'CHECKED_IN', 'REVOKED', 'EXPIRED') NOT NULL DEFAULT 'VALID',
  expires_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (guest_id) REFERENCES guests(id) ON DELETE CASCADE,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (template_id) REFERENCES invitation_templates(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Check-ins Table (Atomic Unique Invitation ID constraint prevents duplicate check-ins)
CREATE TABLE check_ins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invitation_id INT NOT NULL UNIQUE,
  staff_id INT NULL,
  entrance_id INT NULL,
  checked_in_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  device_info VARCHAR(255) NULL,
  ip_address VARCHAR(100) NULL,
  FOREIGN KEY (invitation_id) REFERENCES invitations(id) ON DELETE CASCADE,
  FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (entrance_id) REFERENCES entrances(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Audit Logs Table
CREATE TABLE audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  action VARCHAR(255) NOT NULL,
  entity_type VARCHAR(100) NULL,
  entity_id INT NULL,
  metadata JSON NULL,
  ip_address VARCHAR(100) NULL,
  user_agent TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed Default Event
INSERT INTO events (id, name, honoree, date, time, venue, dress_code, contact_1, contact_2, status) VALUES
(1, "Sample Send-Off", 'Jane Doe', '15/08/2026', '11:00 Jioni', 'Sample Hall - Dar es Salaam', 'Black & Gold', 'Host: 0700000001', 'Co-host: 0700000002', 'ACTIVE');

-- Seed Default Entrances
INSERT INTO entrances (id, event_id, name, location, status) VALUES
(1, 1, 'Main Entrance', 'Gate A - Sample Hall', 'ACTIVE'),
(2, 1, 'VIP Entrance', 'Gate B - Sample Hall', 'ACTIVE');

-- Seed Default Users (password hashes below are placeholders: set real passwords after install)
INSERT INTO users (id, name, phone, username, password, role, entrance_id, status) VALUES
(1, 'Administrator', '0700000001', 'admin', '$2y$10$eO1f5x0O.A.kH13vW8D.6.f.kL1.9/9jO8A3X3n13d2D4K5Y6Z7S', 'ADMIN', NULL, 'ACTIVE'),
(2, 'Check-in Staff 1', '0700000003', 'staff1', '$2y$10$eO1f5x0O.A.kH13vW8D.6.f.kL1.9/9jO8A3X3n13d2D4K5Y6Z7S', 'CHECK_IN_STAFF', 1, 'ACTIVE');
