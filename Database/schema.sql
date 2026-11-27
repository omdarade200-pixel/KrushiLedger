
USE krishiledger;

-- =========================================
-- 1. FARMER AND AUTHENTICATION
-- =========================================

CREATE TABLE users (
    user_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    mobile_number VARCHAR(15) NOT NULL UNIQUE,
    preferred_language VARCHAR(5) NOT NULL DEFAULT 'en',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_user_language
        CHECK (preferred_language IN ('en', 'mr', 'hi'))
) ENGINE=InnoDB;

CREATE TABLE otp_verifications (
    otp_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    mobile_number VARCHAR(15) NOT NULL,
    otp_hash VARCHAR(255) NOT NULL,
    expires_at DATETIME NOT NULL,
    attempts INT UNSIGNED NOT NULL DEFAULT 0,
    verified_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_otp_mobile_created (mobile_number, created_at),
    INDEX idx_otp_expiry (expires_at)
) ENGINE=InnoDB;

-- =========================================
-- 2. FARM AND PLOT MANAGEMENT
-- =========================================

CREATE TABLE farms (
    farm_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    farm_name VARCHAR(100) NOT NULL,
    village VARCHAR(100),
    taluka VARCHAR(100),
    district VARCHAR(100),
    state VARCHAR(100) DEFAULT 'Maharashtra',
    pincode VARCHAR(10),
    latitude DECIMAL(10,7),
    longitude DECIMAL(10,7),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_farms_user
        FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON DELETE RESTRICT,
    INDEX idx_farms_user (user_id)
) ENGINE=InnoDB;

CREATE TABLE farm_plots (
    plot_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    farm_id BIGINT UNSIGNED NOT NULL,
    plot_name VARCHAR(100) NOT NULL,
    area DECIMAL(12,4) NOT NULL,
    area_unit VARCHAR(20) NOT NULL DEFAULT 'acre',
    soil_type VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_plots_farm
        FOREIGN KEY (farm_id) REFERENCES farms(farm_id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_plot_area CHECK (area > 0),
    CONSTRAINT chk_plot_area_unit
        CHECK (area_unit IN ('acre', 'hectare', 'guntha')),
    INDEX idx_plots_farm (farm_id)
) ENGINE=InnoDB;

-- =========================================
-- 3. CROPS AND CULTIVATION
-- =========================================

CREATE TABLE crops (
    crop_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    crop_code VARCHAR(30) NOT NULL UNIQUE,
    name_en VARCHAR(100) NOT NULL,
    name_mr VARCHAR(100) NOT NULL,
    name_hi VARCHAR(100) NOT NULL,
    category VARCHAR(50),
    quantity_unit VARCHAR(20) NOT NULL DEFAULT 'kg',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE expense_categories (
    category_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name_en VARCHAR(100) NOT NULL,
    name_mr VARCHAR(100) NOT NULL,
    name_hi VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_expense_category_en (name_en)
) ENGINE=InnoDB;

CREATE TABLE crop_expense_templates (
    template_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    crop_id BIGINT UNSIGNED NOT NULL,
    category_id BIGINT UNSIGNED NOT NULL,
    is_required BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INT NOT NULL DEFAULT 0,
    CONSTRAINT fk_template_crop
        FOREIGN KEY (crop_id) REFERENCES crops(crop_id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_template_category
        FOREIGN KEY (category_id)
        REFERENCES expense_categories(category_id)
        ON DELETE RESTRICT,
    UNIQUE KEY uq_crop_template (crop_id, category_id)
) ENGINE=InnoDB;

CREATE TABLE cultivation_cycles (
    cycle_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    plot_id BIGINT UNSIGNED NOT NULL,
    crop_id BIGINT UNSIGNED NOT NULL,
    season_name VARCHAR(50) NOT NULL,
    season_year SMALLINT UNSIGNED NOT NULL,
    area_used DECIMAL(12,4) NOT NULL,
    area_unit VARCHAR(20) NOT NULL DEFAULT 'acre',
    sowing_date DATE,
    expected_harvest_date DATE,
    actual_harvest_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'planned',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_cycle_plot
        FOREIGN KEY (plot_id) REFERENCES farm_plots(plot_id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_cycle_crop
        FOREIGN KEY (crop_id) REFERENCES crops(crop_id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_cycle_area CHECK (area_used > 0),
    CONSTRAINT chk_cycle_status
        CHECK (status IN ('planned', 'active', 'harvested', 'completed')),
    INDEX idx_cycles_plot (plot_id),
    INDEX idx_cycles_crop (crop_id),
    INDEX idx_cycles_season (season_year, season_name)
) ENGINE=InnoDB;

-- =========================================
-- 4. EXPENSES AND HARVEST
-- =========================================

CREATE TABLE cultivation_expenses (
    expense_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cycle_id BIGINT UNSIGNED NOT NULL,
    category_id BIGINT UNSIGNED NOT NULL,
    description VARCHAR(255),
    amount DECIMAL(14,2) NOT NULL,
    expense_date DATE NOT NULL,
    quantity DECIMAL(14,3),
    quantity_unit VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_expense_cycle
        FOREIGN KEY (cycle_id)
        REFERENCES cultivation_cycles(cycle_id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_expense_category
        FOREIGN KEY (category_id)
        REFERENCES expense_categories(category_id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_expense_amount CHECK (amount > 0),
    CONSTRAINT chk_expense_quantity
        CHECK (quantity IS NULL OR quantity > 0),
    INDEX idx_expenses_cycle (cycle_id),
    INDEX idx_expenses_date (expense_date)
) ENGINE=InnoDB;

CREATE TABLE harvest_batches (
    harvest_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cycle_id BIGINT UNSIGNED NOT NULL,
    batch_number INT UNSIGNED NOT NULL,
    harvest_date DATE NOT NULL,
    quantity DECIMAL(14,3) NOT NULL,
    quantity_unit VARCHAR(20) NOT NULL DEFAULT 'kg',
    quality_grade VARCHAR(30),
    damaged_quantity DECIMAL(14,3) NOT NULL DEFAULT 0,
    storage_location VARCHAR(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_harvest_cycle
        FOREIGN KEY (cycle_id)
        REFERENCES cultivation_cycles(cycle_id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_harvest_quantity CHECK (quantity > 0),
    CONSTRAINT chk_damaged_quantity
        CHECK (
            damaged_quantity >= 0
            AND damaged_quantity <= quantity
        ),
    UNIQUE KEY uq_cycle_batch (cycle_id, batch_number),
    INDEX idx_harvest_cycle (cycle_id)
) ENGINE=InnoDB;

-- =========================================
-- 5. SALES AND DEDUCTIONS
-- =========================================

CREATE TABLE sales (
    sale_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cycle_id BIGINT UNSIGNED NOT NULL,
    buyer_name VARCHAR(100),
    market_name VARCHAR(150),
    sale_date DATE NOT NULL,
    transport_cost DECIMAL(14,2) NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sale_cycle
        FOREIGN KEY (cycle_id)
        REFERENCES cultivation_cycles(cycle_id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_transport_cost CHECK (transport_cost >= 0),
    INDEX idx_sales_cycle (cycle_id),
    INDEX idx_sales_date (sale_date)
) ENGINE=InnoDB;

CREATE TABLE sale_items (
    sale_item_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    sale_id BIGINT UNSIGNED NOT NULL,
    harvest_id BIGINT UNSIGNED NOT NULL,
    quantity_sold DECIMAL(14,3) NOT NULL,
    quantity_unit VARCHAR(20) NOT NULL DEFAULT 'kg',
    price_per_unit DECIMAL(14,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_item_sale
        FOREIGN KEY (sale_id) REFERENCES sales(sale_id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_item_harvest
        FOREIGN KEY (harvest_id) REFERENCES harvest_batches(harvest_id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_sold_quantity CHECK (quantity_sold > 0),
    CONSTRAINT chk_sale_price CHECK (price_per_unit >= 0),
    INDEX idx_sale_items_sale (sale_id),
    INDEX idx_sale_items_harvest (harvest_id)
) ENGINE=InnoDB;

CREATE TABLE sale_deductions (
    deduction_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    sale_id BIGINT UNSIGNED NOT NULL,
    deduction_type VARCHAR(50) NOT NULL,
    amount DECIMAL(14,2) NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_deduction_sale
        FOREIGN KEY (sale_id) REFERENCES sales(sale_id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_deduction_amount CHECK (amount >= 0),
    INDEX idx_deductions_sale (sale_id)
) ENGINE=InnoDB;

-- =========================================
-- 6. MARKET PRICE INFORMATION
-- =========================================

CREATE TABLE market_prices (
    market_price_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    crop_id BIGINT UNSIGNED NOT NULL,
    market_name VARCHAR(150) NOT NULL,
    district VARCHAR(100),
    price_date DATE NOT NULL,
    min_price DECIMAL(14,2),
    max_price DECIMAL(14,2),
    modal_price DECIMAL(14,2),
    price_unit VARCHAR(20) NOT NULL DEFAULT 'quintal',
    data_source VARCHAR(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_market_crop
        FOREIGN KEY (crop_id) REFERENCES crops(crop_id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_market_prices CHECK (
        (min_price IS NULL OR min_price >= 0)
        AND (max_price IS NULL OR max_price >= 0)
        AND (modal_price IS NULL OR modal_price >= 0)
    ),
    INDEX idx_market_crop_date (crop_id, price_date)
) ENGINE=InnoDB;

-- =========================================
-- 7. WEATHER FORECASTS AND RAIN ALERTS
-- =========================================

CREATE TABLE weather_forecasts (
    forecast_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    farm_id BIGINT UNSIGNED NOT NULL,
    forecast_time DATETIME NOT NULL,
    temperature DECIMAL(5,2),
    humidity DECIMAL(5,2),
    rain_probability DECIMAL(5,2),
    rainfall_mm DECIMAL(8,2),
    wind_speed DECIMAL(7,2),
    weather_condition VARCHAR(100),
    fetched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_weather_farm
        FOREIGN KEY (farm_id) REFERENCES farms(farm_id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_rain_probability
        CHECK (
            rain_probability IS NULL
            OR rain_probability BETWEEN 0 AND 100
        ),
    CONSTRAINT chk_rainfall
        CHECK (rainfall_mm IS NULL OR rainfall_mm >= 0),
    INDEX idx_weather_farm_time (farm_id, forecast_time)
) ENGINE=InnoDB;

CREATE TABLE weather_alerts (
    alert_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    farm_id BIGINT UNSIGNED NOT NULL,
    alert_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    message VARCHAR(500) NOT NULL,
    forecast_start DATETIME,
    forecast_end DATETIME,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_alert_farm
        FOREIGN KEY (farm_id) REFERENCES farms(farm_id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_alert_severity
        CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    CONSTRAINT chk_alert_status
        CHECK (status IN ('active', 'read', 'dismissed')),
    INDEX idx_alert_farm_status (farm_id, status)
) ENGINE=InnoDB;

-- =========================================
-- 8. NOTIFICATIONS AND AUDIT HISTORY
-- =========================================

CREATE TABLE notifications (
    notification_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(200) NOT NULL,
    message VARCHAR(500) NOT NULL,
    language VARCHAR(5) NOT NULL DEFAULT 'en',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notification_user
        FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_notification_language
        CHECK (language IN ('en', 'mr', 'hi')),
    INDEX idx_notifications_user (user_id, is_read)
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
    log_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    action VARCHAR(50) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id BIGINT UNSIGNED NOT NULL,
    old_values JSON,
    new_values JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_user
        FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON DELETE RESTRICT,
    INDEX idx_audit_user (user_id),
    INDEX idx_audit_entity (entity_type, entity_id)
) ENGINE=InnoDB;
