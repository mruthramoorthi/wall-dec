const mysql = require('mysql2/promise');
require('dotenv').config({ path: __dirname + '/../.env' });

async function migrate() {
  const conn = await mysql.createConnection({
    host: process.env.BRAIN_DB_HOST || process.env.DB_HOST || 'localhost',
    user: process.env.BRAIN_DB_USER || process.env.DB_USER || 'root',
    password: process.env.BRAIN_DB_PASS || process.env.DB_PASS || '',
    database: process.env.BRAIN_DB_NAME || 'software_ai_brain',
    multipleStatements: true
  });

  console.log('Connected to software_ai_brain. Running upgrade migration...');

  // 1. Add Code Indexing columns to pages table if not exists
  const [cols] = await conn.query("SHOW COLUMNS FROM pages LIKE 'index_status'");
  if (cols.length === 0) {
    console.log('Adding code index & tracking columns to pages table...');
    await conn.query(`
      ALTER TABLE pages
      ADD COLUMN index_status ENUM('NOT_BUILT','BUILT_UNCONFIRMED','LOCKED','STALE') DEFAULT 'NOT_BUILT',
      ADD COLUMN index_locked_at DATETIME NULL,
      ADD COLUMN total_files INT DEFAULT 0,
      ADD COLUMN total_lines INT DEFAULT 0,
      ADD COLUMN total_size_bytes BIGINT DEFAULT 0,
      ADD COLUMN total_scenarios INT DEFAULT 0,
      ADD COLUMN pending_decisions INT DEFAULT 0,
      ADD COLUMN current_version INT DEFAULT 1;
    `);
  }

  // 2. Create brain_files table
  await conn.query(`
    CREATE TABLE IF NOT EXISTS brain_files (
      file_id           INT AUTO_INCREMENT PRIMARY KEY,
      page_code         VARCHAR(20) NOT NULL,
      file_path         VARCHAR(500) NOT NULL,
      file_name         VARCHAR(255) NOT NULL,
      file_type         ENUM('UI','API','SERVICE','VALIDATOR','SQL_PROC','TRIGGER',
                             'VIEW','MIGRATION','CONFIG','PERMISSION','JOB_CRON',
                             'SHARED','OTHER') DEFAULT 'OTHER',
      line_count        INT,
      size_bytes        BIGINT,
      file_hash         CHAR(64),
      shared_with_pages VARCHAR(500),
      analysed          ENUM('YES','PARTIAL','NO') DEFAULT 'NO',
      scanned_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (page_code) REFERENCES pages(page_code) ON DELETE CASCADE,
      UNIQUE KEY uq_brain_page_file (page_code, file_path)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);

  // 3. Create brain_code_map table (The Scope Lock boundary)
  await conn.query(`
    CREATE TABLE IF NOT EXISTS brain_code_map (
      map_id               INT AUTO_INCREMENT PRIMARY KEY,
      page_code            VARCHAR(20) NOT NULL,
      file_id              INT NOT NULL,
      item_type            ENUM('FIELD','BUTTON','RULE','CALCULATION','SEARCH','VALIDATION',
                                'STATUS_CHECK','PERMISSION','API','QUERY','SQL_OBJECT',
                                'MESSAGE','SETTING','OTHER'),
      item_name            VARCHAR(255) NOT NULL,
      function_name        VARCHAR(255),
      start_line           INT,
      end_line             INT,
      scope_level          ENUM('CORE','SHARED','BOUNDARY') DEFAULT 'CORE',
      access_mode          ENUM('EDITABLE','READ_ONLY') DEFAULT 'EDITABLE',
      file_hash_at_mapping CHAR(64),
      scenario_nos         VARCHAR(500),
      mapped_version       INT DEFAULT 1,
      mapped_at            DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (page_code) REFERENCES pages(page_code) ON DELETE CASCADE,
      FOREIGN KEY (file_id) REFERENCES brain_files(file_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);

  // 4. Create brain_scenarios table (17 Categories Real-Code Verification)
  await conn.query(`
    CREATE TABLE IF NOT EXISTS brain_scenarios (
      scenario_id        INT AUTO_INCREMENT PRIMARY KEY,
      page_code          VARCHAR(20) NOT NULL,
      scenario_no        INT NOT NULL,
      category           VARCHAR(100),
      scenario_text      TEXT NOT NULL,
      code_status        ENUM('WORKS','BLOCKED_BY_DESIGN','NO_PROVISION','BROKEN',
                              'NOT_HANDLED','UNCLEAR'),
      evidence_file_id   INT NULL,
      evidence_line      VARCHAR(50),
      what_happens       TEXT,
      workaround         TEXT,
      risk               ENUM('HIGH','MEDIUM','LOW'),
      user_decision      ENUM('BUG_FIX_LATER','FIX_NOW','LEAVE_AS_IS',
                              'INVESTIGATE','OTHER','PENDING') DEFAULT 'PENDING',
      verification       ENUM('PENDING','VERIFIED','MISSED') DEFAULT 'PENDING',
      added_in_version   INT DEFAULT 1,
      retired_in_version INT NULL,
      FOREIGN KEY (page_code) REFERENCES pages(page_code) ON DELETE CASCADE,
      FOREIGN KEY (evidence_file_id) REFERENCES brain_files(file_id) ON DELETE SET NULL,
      UNIQUE KEY uq_brain_page_scenario (page_code, scenario_no)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);

  // 5. Create brain_decisions table (Structured A/B/C/D/E Batches)
  await conn.query(`
    CREATE TABLE IF NOT EXISTS brain_decisions (
      decision_id   INT AUTO_INCREMENT PRIMARY KEY,
      page_code     VARCHAR(20) NOT NULL,
      scenario_id   INT NULL,
      question_no   INT,
      question_text TEXT,
      decision      ENUM('A','B','C','D','E'),
      notes         TEXT,
      decided_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (page_code) REFERENCES pages(page_code) ON DELETE CASCADE,
      FOREIGN KEY (scenario_id) REFERENCES brain_scenarios(scenario_id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);

  // 6. Create brain_schema_snapshot table (Detects DB drift)
  await conn.query(`
    CREATE TABLE IF NOT EXISTS brain_schema_snapshot (
      snapshot_id   INT AUTO_INCREMENT PRIMARY KEY,
      page_code     VARCHAR(20) NOT NULL,
      object_type   ENUM('TABLE','COLUMN','FOREIGN_KEY','INDEX','TRIGGER',
                         'PROCEDURE','FUNCTION','VIEW','EVENT'),
      object_name   VARCHAR(255),
      definition    TEXT,
      snapshot_hash CHAR(64),
      captured_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (page_code) REFERENCES pages(page_code) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);

  // 7. Create brain_scope_log table (The Out-of-Scope Parking Lot)
  await conn.query(`
    CREATE TABLE IF NOT EXISTS brain_scope_log (
      scope_id      INT AUTO_INCREMENT PRIMARY KEY,
      page_code     VARCHAR(20) NOT NULL,
      file_path     VARCHAR(500),
      start_line    INT NULL,
      end_line      INT NULL,
      kind          ENUM('OUTSIDE_INDEX_NEEDED','OBSERVATION','SHARED_EDIT_REQUEST','STALE_RANGE'),
      reason        TEXT,
      user_decision ENUM('PENDING','ADD_READ_ONLY','ADD_EDITABLE','IGNORE','SEPARATE_TASK') DEFAULT 'PENDING',
      created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
      decided_at    DATETIME NULL,
      FOREIGN KEY (page_code) REFERENCES pages(page_code) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);

  // 8. Create brain_review_rounds table
  await conn.query(`
    CREATE TABLE IF NOT EXISTS brain_review_rounds (
      round_id      INT AUTO_INCREMENT PRIMARY KEY,
      page_code     VARCHAR(20) NOT NULL,
      round_no      INT NOT NULL,
      ai_claim      ENUM('PARTIAL','FULL') NOT NULL,
      ai_summary    TEXT,
      user_result   ENUM('NOT_COVERED','APPROVED') NULL,
      missed_items  TEXT,
      created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (page_code) REFERENCES pages(page_code) ON DELETE CASCADE,
      UNIQUE KEY uq_brain_page_round (page_code, round_no)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);

  // 9. Create brain_change_log table
  await conn.query(`
    CREATE TABLE IF NOT EXISTS brain_change_log (
      change_id         INT AUTO_INCREMENT PRIMARY KEY,
      page_code         VARCHAR(20) NOT NULL,
      version_no        INT NOT NULL,
      change_title      VARCHAR(255) NOT NULL,
      change_type       ENUM('ENHANCEMENT','BUG_FIX','REFACTOR','DB_CHANGE','SETTING_CHANGE'),
      description       TEXT,
      files_changed     TEXT,
      scenarios_added   INT DEFAULT 0,
      scenarios_changed INT DEFAULT 0,
      scenarios_retired INT DEFAULT 0,
      status            ENUM('PLANNED','IN_PROGRESS','CODED','RETESTING','APPROVED') DEFAULT 'PLANNED',
      approved_at       DATETIME NULL,
      created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (page_code) REFERENCES pages(page_code) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);

  // 10. Create v_brain_page_progress View
  await conn.query(`
    CREATE OR REPLACE VIEW v_brain_page_progress AS
    SELECT p.page_code, p.page_name, p.page_type, p.route_path, p.approval_status,
           COALESCE(p.index_status, 'NOT_BUILT') AS index_status,
           p.total_files, p.total_lines, p.total_size_bytes, p.total_scenarios,
           (SELECT COUNT(*) FROM brain_scenarios s
             WHERE s.page_code = p.page_code AND s.retired_in_version IS NULL
               AND s.user_decision = 'PENDING'
               AND s.code_status IN ('BROKEN','NOT_HANDLED','UNCLEAR','NO_PROVISION')) AS pending_decisions_live,
           (SELECT COUNT(*) FROM bug_knowledge b
             WHERE b.page_code = p.page_code AND b.status = 'UNSOLVED') AS open_bugs,
           (SELECT COUNT(*) FROM brain_code_map m
              JOIN brain_files f ON f.file_id = m.file_id
             WHERE m.page_code = p.page_code AND m.file_hash_at_mapping <> f.file_hash) AS stale_index_rows,
           (SELECT COUNT(*) FROM brain_scope_log l
             WHERE l.page_code = p.page_code AND l.user_decision = 'PENDING') AS pending_scope_items,
           p.approved_by, p.approved_at
    FROM pages p;
  `);

  console.log('software_ai_brain upgrade migration applied successfully!');
  await conn.end();
}

migrate().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
