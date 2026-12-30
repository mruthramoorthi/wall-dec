require('dotenv').config();
const brainPool = require('../config/brainDb.cjs');

async function migrate() {
  const conn = await brainPool.getConnection();
  try {
    console.log('Running init_testing_chatbot migration on software_ai_brain...');

    await conn.query(`
      CREATE TABLE IF NOT EXISTS registered_software (
        id INT AUTO_INCREMENT PRIMARY KEY,
        software_code VARCHAR(60) NOT NULL UNIQUE,
        software_name VARCHAR(150) NOT NULL,
        description TEXT NULL,
        base_url VARCHAR(500) NOT NULL,
        health_path VARCHAR(255) NOT NULL DEFAULT '/api/health',
        environment ENUM('LOCAL', 'DEV', 'STAGING', 'PROD') NOT NULL DEFAULT 'LOCAL',
        auth_type ENUM('HMAC_SHA256', 'BEARER_TOKEN', 'API_KEY') NOT NULL DEFAULT 'HMAC_SHA256',
        api_key_id VARCHAR(80) NOT NULL,
        encrypted_secret TEXT NULL,
        secret_iv VARCHAR(64) NULL,
        secret_tag VARCHAR(64) NULL,
        encrypted_api_key TEXT NULL,
        api_key_iv VARCHAR(64) NULL,
        api_key_tag VARCHAR(64) NULL,
        allowed_origins TEXT NULL,
        allowed_ips TEXT NULL,
        tls_enforce TINYINT(1) NOT NULL DEFAULT 1,
        allow_mutating_actions TINYINT(1) NOT NULL DEFAULT 0,
        status ENUM('ACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
        last_handshake_at DATETIME NULL,
        last_handshake_status VARCHAR(40) NULL,
        last_handshake_message VARCHAR(500) NULL,
        created_by VARCHAR(120) NULL,
        updated_by VARCHAR(120) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_rs_status (status),
        INDEX idx_rs_env (environment)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS ai_chatbot_config (
        id INT PRIMARY KEY DEFAULT 1,
        provider VARCHAR(40) NOT NULL DEFAULT 'GEMINI',
        model_name VARCHAR(100) NOT NULL DEFAULT 'gemini-2.0-flash',
        encrypted_api_key TEXT NULL,
        api_key_iv VARCHAR(64) NULL,
        api_key_tag VARCHAR(64) NULL,
        api_key_hint VARCHAR(32) NULL,
        max_requests_per_min INT NOT NULL DEFAULT 15,
        max_prompt_chars INT NOT NULL DEFAULT 2000,
        strict_testing_only TINYINT(1) NOT NULL DEFAULT 1,
        allow_live_execution TINYINT(1) NOT NULL DEFAULT 1,
        updated_by VARCHAR(120) NULL,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await conn.query(`
      INSERT IGNORE INTO ai_chatbot_config (id, provider, model_name, max_requests_per_min, max_prompt_chars, strict_testing_only, allow_live_execution)
      VALUES (1, 'GEMINI', 'gemini-2.0-flash', 15, 2000, 1, 1);
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS ai_test_sessions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        session_uid VARCHAR(64) NOT NULL UNIQUE,
        software_id INT NOT NULL,
        page_code VARCHAR(60) NULL,
        title VARCHAR(200) NOT NULL,
        admin_user_id VARCHAR(80) NULL,
        admin_username VARCHAR(120) NULL,
        status ENUM('ACTIVE', 'CLOSED') NOT NULL DEFAULT 'ACTIVE',
        started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        ended_at DATETIME NULL,
        CONSTRAINT fk_ats_software FOREIGN KEY (software_id) REFERENCES registered_software(id) ON DELETE CASCADE,
        INDEX idx_ats_software (software_id),
        INDEX idx_ats_admin (admin_user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS ai_test_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        session_id INT NOT NULL,
        role ENUM('USER', 'ASSISTANT', 'SYSTEM', 'BLOCKED') NOT NULL,
        content LONGTEXT NOT NULL,
        intent_verdict ENUM('ALLOWED_TEST', 'BLOCKED_NON_TESTING', 'BLOCKED_INJECTION', 'SYSTEM_INFO') NOT NULL DEFAULT 'ALLOWED_TEST',
        test_plan_json LONGTEXT NULL,
        execution_result_json LONGTEXT NULL,
        latency_ms INT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_atm_session FOREIGN KEY (session_id) REFERENCES ai_test_sessions(id) ON DELETE CASCADE,
        INDEX idx_atm_session (session_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS ai_security_audit_logs (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        actor_user_id VARCHAR(80) NULL,
        actor_username VARCHAR(120) NULL,
        action VARCHAR(100) NOT NULL,
        resource_type VARCHAR(60) NULL,
        resource_id VARCHAR(120) NULL,
        software_id INT NULL,
        ip_address VARCHAR(80) NULL,
        user_agent VARCHAR(300) NULL,
        status ENUM('SUCCESS', 'DENIED', 'ERROR', 'BLOCKED') NOT NULL DEFAULT 'SUCCESS',
        details_json LONGTEXT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_asal_action (action),
        INDEX idx_asal_status (status),
        INDEX idx_asal_created (created_at),
        INDEX idx_asal_software (software_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    console.log('init_testing_chatbot migration completed successfully.');
  } finally {
    conn.release();
  }
}

if (require.main === module) {
  migrate()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}

module.exports = { migrate };
