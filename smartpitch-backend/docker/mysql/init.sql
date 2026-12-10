CREATE DATABASE IF NOT EXISTS smartpitch_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE smartpitch_db;

-- 1. Bảng tài khoản (2 vai trò: CUSTOMER, ADMIN)
CREATE TABLE users (
                       id BIGINT AUTO_INCREMENT PRIMARY KEY,
                       full_name VARCHAR(100) NOT NULL,
                       phone VARCHAR(20) NOT NULL,
                       email VARCHAR(120) NOT NULL,
                       password_hash VARCHAR(255) NOT NULL,
                       role ENUM('CUSTOMER', 'ADMIN') NOT NULL DEFAULT 'CUSTOMER',
                       created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                       UNIQUE KEY uq_users_phone (phone),
                       UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

-- 2. Bảng sân bóng
CREATE TABLE pitches (
                         id BIGINT AUTO_INCREMENT PRIMARY KEY,
                         name VARCHAR(50) NOT NULL,
                         pitch_type ENUM('5', '7', '9') NOT NULL,
                         is_composite BOOLEAN NOT NULL DEFAULT FALSE,
                         status ENUM('ACTIVE', 'MAINTENANCE') NOT NULL DEFAULT 'ACTIVE',
                         description VARCHAR(255) NULL
) ENGINE=InnoDB;

-- 3. Bảng quan hệ gộp/tách sân (Parent - Child)
CREATE TABLE pitch_relations (
                                 id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                 parent_pitch_id BIGINT NOT NULL,
                                 child_pitch_id BIGINT NOT NULL,
                                 UNIQUE KEY uq_pitch_relation (parent_pitch_id, child_pitch_id),
                                 CONSTRAINT fk_rel_parent FOREIGN KEY (parent_pitch_id) REFERENCES pitches(id) ON DELETE CASCADE,
                                 CONSTRAINT fk_rel_child FOREIGN KEY (child_pitch_id) REFERENCES pitches(id) ON DELETE CASCADE,
                                 CONSTRAINT chk_not_self CHECK (parent_pitch_id <> child_pitch_id)
) ENGINE=InnoDB;

-- 4. Bảng ma trận giá động theo loại sân, loại ngày và khung giờ
CREATE TABLE pricing_rules (
                               id BIGINT AUTO_INCREMENT PRIMARY KEY,
                               pitch_type ENUM('5', '7', '9') NOT NULL,
                               day_type ENUM('WEEKDAY', 'WEEKEND') NOT NULL,
                               start_time TIME NOT NULL,
                               end_time TIME NOT NULL,
                               price_per_hour DECIMAL(12, 2) NOT NULL,
                               INDEX idx_pricing_lookup (pitch_type, day_type, start_time, end_time),
                               CONSTRAINT chk_pricing_time CHECK (start_time < end_time)
) ENGINE=InnoDB;

-- 5. Bảng đơn đặt sân
CREATE TABLE bookings (
                          id BIGINT AUTO_INCREMENT PRIMARY KEY,
                          booking_code VARCHAR(30) NOT NULL,
                          pitch_id BIGINT NOT NULL,
                          user_id BIGINT NULL COMMENT 'NULL nếu khách vãng lai đặt tại quầy (Walk-in)',
                          customer_name VARCHAR(100) NOT NULL,
                          customer_phone VARCHAR(20) NOT NULL,
                          booking_date DATE NOT NULL,
                          start_time TIME NOT NULL,
                          end_time TIME NOT NULL,
                          pitch_price DECIMAL(12, 2) NOT NULL,
                          price_breakdown_json JSON NOT NULL COMMENT 'Lưu snapshot chi tiết tách giá từng khung giờ',
                          deposit_amount DECIMAL(12, 2) NOT NULL,
                          status ENUM(
        'PENDING_PAYMENT',
        'CONFIRMED',
        'IN_PROGRESS',
        'COMPLETED',
        'CANCELLED',
        'EXPIRED'
    ) NOT NULL DEFAULT 'PENDING_PAYMENT',
                          expired_at DATETIME NULL,
                          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                          UNIQUE KEY uq_booking_code (booking_code),
                          INDEX idx_booking_conflict (booking_date, pitch_id, status, start_time, end_time),
                          INDEX idx_booking_expire_job (status, expired_at),
                          CONSTRAINT fk_booking_pitch FOREIGN KEY (pitch_id) REFERENCES pitches(id),
                          CONSTRAINT fk_booking_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
                          CONSTRAINT chk_booking_time CHECK (start_time < end_time)
) ENGINE=InnoDB;

-- 6. Bảng giao dịch thanh toán (Cọc VietQR + Thanh toán cuối giờ + Chống lặp Webhook)
CREATE TABLE payments (
                          id BIGINT AUTO_INCREMENT PRIMARY KEY,
                          booking_id BIGINT NOT NULL,
                          payment_type ENUM('DEPOSIT', 'FINAL') NOT NULL,
                          method ENUM('VIETQR', 'CASH') NOT NULL,
                          amount DECIMAL(12, 2) NOT NULL,
                          gateway_tx_id VARCHAR(100) NULL COMMENT 'Mã giao dịch từ PayOS/SePay để đảm bảo Idempotency',
                          status ENUM('SUCCESS', 'LATE_PAYMENT_NEEDS_REVIEW') NOT NULL DEFAULT 'SUCCESS',
                          paid_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                          UNIQUE KEY uq_gateway_tx (gateway_tx_id),
                          INDEX idx_payment_booking (booking_id),
                          CONSTRAINT fk_payment_booking FOREIGN KEY (booking_id) REFERENCES bookings(id)
) ENGINE=InnoDB;

-- ==========================================================
-- SEED DATA MẪU (Mật khẩu mẫu: "123456" - hash BCrypt)
-- ==========================================================
INSERT INTO users (full_name, phone, email, password_hash, role) VALUES
                                                                     ('Chủ Sân SmartPitch', '0901000001', 'admin@smartpitch.vn', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'ADMIN'),
                                                                     ('Nguyễn Văn Khách', '0901000002', 'khach@smartpitch.vn', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'CUSTOMER');

INSERT INTO pitches (id, name, pitch_type, is_composite, status, description) VALUES
                                                                                  (1, 'Sân 5A', '5', FALSE, 'ACTIVE', 'Sân cỏ nhân tạo 5 người - Vạch trắng số 1'),
                                                                                  (2, 'Sân 5B', '5', FALSE, 'ACTIVE', 'Sân cỏ nhân tạo 5 người - Vạch trắng số 2'),
                                                                                  (3, 'Sân 5C', '5', FALSE, 'ACTIVE', 'Sân cỏ nhân tạo 5 người - Vạch trắng số 3'),
                                                                                  (4, 'Sân Lớn (7/9 người)', '7', TRUE, 'ACTIVE', 'Sân lớn vạch vàng - Ghép từ 5A + 5B + 5C');

INSERT INTO pitch_relations (parent_pitch_id, child_pitch_id) VALUES
                                                                  (4, 1),
                                                                  (4, 2),
                                                                  (4, 3);

INSERT INTO pricing_rules (pitch_type, day_type, start_time, end_time, price_per_hour) VALUES
                                                                                           ('5', 'WEEKDAY', '05:00:00', '15:00:00', 200000.00),
                                                                                           ('5', 'WEEKDAY', '15:00:00', '17:30:00', 300000.00),
                                                                                           ('5', 'WEEKDAY', '17:30:00', '20:30:00', 500000.00),
                                                                                           ('5', 'WEEKDAY', '20:30:00', '23:00:00', 350000.00),
                                                                                           ('5', 'WEEKEND', '05:00:00', '15:00:00', 250000.00),
                                                                                           ('5', 'WEEKEND', '15:00:00', '17:30:00', 350000.00),
                                                                                           ('5', 'WEEKEND', '17:30:00', '20:30:00', 550000.00),
                                                                                           ('5', 'WEEKEND', '20:30:00', '23:00:00', 400000.00),
                                                                                           ('7', 'WEEKDAY', '05:00:00', '15:00:00', 500000.00),
                                                                                           ('7', 'WEEKDAY', '15:00:00', '17:30:00', 750000.00),
                                                                                           ('7', 'WEEKDAY', '17:30:00', '20:30:00', 1200000.00),
                                                                                           ('7', 'WEEKDAY', '20:30:00', '23:00:00', 850000.00),
                                                                                           ('7', 'WEEKEND', '05:00:00', '15:00:00', 600000.00),
                                                                                           ('7', 'WEEKEND', '15:00:00', '17:30:00', 850000.00),
                                                                                           ('7', 'WEEKEND', '17:30:00', '20:30:00', 1400000.00),
                                                                                           ('7', 'WEEKEND', '20:30:00', '23:00:00', 950000.00);