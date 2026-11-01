-- =====================================================================
-- PAGE ANALYSIS TRACKING DATABASE: FINAL (MySQL / phpMyAdmin)
-- Includes: pages, files, CODE INDEX (scope), scenarios, decisions,
-- review rounds, bugs, test results, schema snapshot, dependencies,
-- change log, scope log, progress view.
-- Run once: phpMyAdmin -> SQL tab -> paste -> Go
-- If you already ran the earlier file, drop the old database first
-- (or use a new name) so this clean version is created.
-- Tip: backup your real DB first. Create a separate MySQL user for the AI:
--      WRITE on page_analysis only, READ-ONLY on your application DB.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS page_analysis
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE page_analysis;

-- 1. PAGES ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ap_pages (
  page_id           INT AUTO_INCREMENT PRIMARY KEY,
  page_name         VARCHAR(150) NOT NULL UNIQUE,
  module_name       VARCHAR(150),
  page_type         ENUM('MASTER','ENTRY','REPORT','DASHBOARD','SETTINGS','OTHER') DEFAULT 'OTHER',
  route_or_path     VARCHAR(255),
  status            ENUM('NOT_STARTED','IN_PROGRESS','PARTIAL','FULL_CLAIMED',
                         'UNDER_REVIEW','APPROVED_100') DEFAULT 'NOT_STARTED',
  index_status      ENUM('NOT_BUILT','BUILT_UNCONFIRMED','LOCKED','STALE') DEFAULT 'NOT_BUILT',
  current_version   INT DEFAULT 1,
  total_files       INT DEFAULT 0,
  total_lines       INT DEFAULT 0,
  total_size_bytes  BIGINT DEFAULT 0,
  total_scenarios   INT DEFAULT 0,
  pending_decisions INT DEFAULT 0,
  started_at        DATETIME NULL,
  index_locked_at   DATETIME NULL,
  approved_by       VARCHAR(100) NULL,
  approved_at       DATETIME NULL,
  notes             TEXT
);

-- 2. FILES: every code file of a page (lines, size, hash) ---------------
CREATE TABLE IF NOT EXISTS ap_files (
  file_id           INT AUTO_INCREMENT PRIMARY KEY,
  page_id           INT NOT NULL,
  file_path         VARCHAR(500) NOT NULL,
  file_name         VARCHAR(255) NOT NULL,
  file_type         ENUM('UI','API','SERVICE','VALIDATOR','SQL_PROC','TRIGGER',
                         'VIEW','MIGRATION','CONFIG','PERMISSION','JOB_CRON',
                         'SHARED','OTHER') DEFAULT 'OTHER',
  line_count        INT,
  size_bytes        BIGINT,
  file_hash         CHAR(64),                 -- SHA-256, detects later changes
  shared_with_pages VARCHAR(500),             -- other pages using this file
  analysed          ENUM('YES','PARTIAL','NO') DEFAULT 'NO',
  scanned_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (page_id) REFERENCES ap_pages(page_id) ON DELETE CASCADE,
  UNIQUE KEY uq_page_file (page_id, file_path)
);

-- 3. CODE INDEX (SCOPE MAP) --------------------------------------------
--    The AI may work ONLY inside these ranges after the index is LOCKED.
--    scope_level: CORE     = code owned by this page
--                 SHARED   = used by other pages too (edit only with approval)
--                 BOUNDARY = context only (callers/callees), read-only
CREATE TABLE IF NOT EXISTS ap_code_map (
  map_id               INT AUTO_INCREMENT PRIMARY KEY,
  page_id              INT NOT NULL,
  file_id              INT NOT NULL,
  item_type            ENUM('FIELD','BUTTON','RULE','CALCULATION','SEARCH','VALIDATION',
                            'STATUS_CHECK','PERMISSION','API','QUERY','SQL_OBJECT',
                            'MESSAGE','SETTING','OTHER'),
  item_name            VARCHAR(255) NOT NULL,   -- e.g. "Customer search", "IFSC validation"
  function_name        VARCHAR(255),            -- names survive edits; lines shift
  start_line           INT,
  end_line             INT,
  scope_level          ENUM('CORE','SHARED','BOUNDARY') DEFAULT 'CORE',
  access_mode          ENUM('EDITABLE','READ_ONLY') DEFAULT 'EDITABLE',
  file_hash_at_mapping CHAR(64),                -- if != ap_files.file_hash, range is STALE
  scenario_nos         VARCHAR(500),
  mapped_version       INT DEFAULT 1,
  mapped_at            DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (page_id) REFERENCES ap_pages(page_id) ON DELETE CASCADE,
  FOREIGN KEY (file_id) REFERENCES ap_files(file_id) ON DELETE CASCADE
);

-- 4. SCENARIOS ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS ap_scenarios (
  scenario_id        INT AUTO_INCREMENT PRIMARY KEY,
  page_id            INT NOT NULL,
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
  retired_in_version INT NULL,                 -- retired, never deleted
  FOREIGN KEY (page_id) REFERENCES ap_pages(page_id) ON DELETE CASCADE,
  FOREIGN KEY (evidence_file_id) REFERENCES ap_files(file_id) ON DELETE SET NULL,
  UNIQUE KEY uq_page_scenario (page_id, scenario_no)
);

-- 5. DECISIONS (A=bug fix later, B=fix now, C=leave, D=investigate, E=other)
CREATE TABLE IF NOT EXISTS ap_decisions (
  decision_id   INT AUTO_INCREMENT PRIMARY KEY,
  page_id       INT NOT NULL,
  scenario_id   INT NULL,
  question_no   INT,
  decision      ENUM('A','B','C','D','E'),
  notes         TEXT,
  decided_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (page_id) REFERENCES ap_pages(page_id) ON DELETE CASCADE,
  FOREIGN KEY (scenario_id) REFERENCES ap_scenarios(scenario_id) ON DELETE SET NULL
);

-- 6. REVIEW ROUNDS ------------------------------------------------------
CREATE TABLE IF NOT EXISTS ap_review_rounds (
  round_id      INT AUTO_INCREMENT PRIMARY KEY,
  page_id       INT NOT NULL,
  round_no      INT NOT NULL,
  ai_claim      ENUM('PARTIAL','FULL') NOT NULL,
  ai_summary    TEXT,
  user_result   ENUM('NOT_COVERED','APPROVED') NULL,
  missed_items  TEXT,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (page_id) REFERENCES ap_pages(page_id) ON DELETE CASCADE,
  UNIQUE KEY uq_page_round (page_id, round_no)
);

-- 7. BUGS ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ap_bugs (
  bug_id        INT AUTO_INCREMENT PRIMARY KEY,
  page_id       INT NOT NULL,
  scenario_id   INT NULL,
  title         VARCHAR(255) NOT NULL,
  description   TEXT,
  severity      ENUM('HIGH','MEDIUM','LOW'),
  status        ENUM('OPEN','FIXED','RETESTED_OK','REOPENED','WONT_FIX') DEFAULT 'OPEN',
  fixed_in_file VARCHAR(500) NULL,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  closed_at     DATETIME NULL,
  FOREIGN KEY (page_id) REFERENCES ap_pages(page_id) ON DELETE CASCADE,
  FOREIGN KEY (scenario_id) REFERENCES ap_scenarios(scenario_id) ON DELETE SET NULL
);

-- 8. TEST RESULTS (your manual testing) ----------------------------------
CREATE TABLE IF NOT EXISTS ap_test_results (
  test_id          INT AUTO_INCREMENT PRIMARY KEY,
  scenario_id      INT NOT NULL,
  tested_by        VARCHAR(100),
  result           ENUM('PASS','FAIL','BLOCKED','NOT_TESTED') DEFAULT 'NOT_TESTED',
  actual_behaviour TEXT,
  tested_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (scenario_id) REFERENCES ap_scenarios(scenario_id) ON DELETE CASCADE
);

-- 9. SCHEMA SNAPSHOT (DB-side objects used by the page) -------------------
CREATE TABLE IF NOT EXISTS ap_schema_snapshot (
  snapshot_id   INT AUTO_INCREMENT PRIMARY KEY,
  page_id       INT NOT NULL,
  object_type   ENUM('TABLE','COLUMN','FOREIGN_KEY','INDEX','TRIGGER',
                     'PROCEDURE','FUNCTION','VIEW','EVENT'),
  object_name   VARCHAR(255),
  definition    TEXT,
  snapshot_hash CHAR(64),
  captured_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (page_id) REFERENCES ap_pages(page_id) ON DELETE CASCADE
);

-- 10. PAGE DEPENDENCIES ----------------------------------------------------
CREATE TABLE IF NOT EXISTS ap_page_dependencies (
  page_id            INT NOT NULL,
  depends_on_page_id INT NOT NULL,
  PRIMARY KEY (page_id, depends_on_page_id),
  FOREIGN KEY (page_id) REFERENCES ap_pages(page_id) ON DELETE CASCADE,
  FOREIGN KEY (depends_on_page_id) REFERENCES ap_pages(page_id) ON DELETE CASCADE
);

-- 11. CHANGE LOG (enhancements, fixes, DB changes after approval) ----------
CREATE TABLE IF NOT EXISTS ap_change_log (
  change_id         INT AUTO_INCREMENT PRIMARY KEY,
  page_id           INT NOT NULL,
  version_no        INT NOT NULL,              -- 1 = original approval, 2 = first change...
  change_title      VARCHAR(255) NOT NULL,
  change_type       ENUM('ENHANCEMENT','BUG_FIX','REFACTOR','DB_CHANGE','SETTING_CHANGE'),
  description       TEXT,
  files_changed     TEXT,
  scenarios_added   INT DEFAULT 0,
  scenarios_changed INT DEFAULT 0,
  scenarios_retired INT DEFAULT 0,
  affected_pages    VARCHAR(500),
  status            ENUM('PLANNED','IN_PROGRESS','CODED','RETESTING','APPROVED') DEFAULT 'PLANNED',
  approved_at       DATETIME NULL,
  created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (page_id) REFERENCES ap_pages(page_id) ON DELETE CASCADE
);

-- 12. SCOPE LOG (parking lot) ---------------------------------------------
--     Anything the AI notices OUTSIDE the index, or any request to go
--     outside it, is recorded here. The AI never acts on it by itself.
CREATE TABLE IF NOT EXISTS ap_scope_log (
  scope_id      INT AUTO_INCREMENT PRIMARY KEY,
  page_id       INT NOT NULL,
  change_id     INT NULL,
  file_path     VARCHAR(500),
  start_line    INT NULL,
  end_line      INT NULL,
  kind          ENUM('OUTSIDE_INDEX_NEEDED','OBSERVATION','SHARED_EDIT_REQUEST','STALE_RANGE'),
  reason        TEXT,
  user_decision ENUM('PENDING','ADD_READ_ONLY','ADD_EDITABLE','IGNORE','SEPARATE_TASK') DEFAULT 'PENDING',
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  decided_at    DATETIME NULL,
  FOREIGN KEY (page_id) REFERENCES ap_pages(page_id) ON DELETE CASCADE,
  FOREIGN KEY (change_id) REFERENCES ap_change_log(change_id) ON DELETE SET NULL
);

-- 13. PROGRESS VIEW --------------------------------------------------------
CREATE OR REPLACE VIEW v_page_progress AS
SELECT p.page_id, p.page_name, p.status, p.index_status, p.current_version,
       p.total_files, p.total_lines, p.total_size_bytes, p.total_scenarios,
       (SELECT COUNT(*) FROM ap_scenarios s
         WHERE s.page_id = p.page_id AND s.retired_in_version IS NULL
           AND s.user_decision = 'PENDING'
           AND s.code_status IN ('BROKEN','NOT_HANDLED','UNCLEAR','NO_PROVISION')) AS pending_decisions_live,
       (SELECT COUNT(*) FROM ap_bugs b
         WHERE b.page_id = p.page_id AND b.status IN ('OPEN','REOPENED')) AS open_bugs,
       (SELECT COUNT(*) FROM ap_bugs b
         WHERE b.page_id = p.page_id AND b.status IN ('OPEN','REOPENED')
           AND b.severity = 'HIGH') AS open_high_bugs,
       (SELECT COUNT(*) FROM ap_files f
         WHERE f.page_id = p.page_id AND f.analysed <> 'YES') AS files_not_fully_analysed,
       (SELECT COUNT(*) FROM ap_code_map m
          JOIN ap_files f2 ON f2.file_id = m.file_id
         WHERE m.page_id = p.page_id AND m.file_hash_at_mapping <> f2.file_hash) AS stale_index_rows,
       (SELECT COUNT(*) FROM ap_scope_log l
         WHERE l.page_id = p.page_id AND l.user_decision = 'PENDING') AS pending_scope_items,
       p.approved_by, p.approved_at
FROM ap_pages p;

-- =====================================================================
-- USEFUL QUERIES
-- =====================================================================
-- Progress of all pages:          SELECT * FROM v_page_progress;
-- Index of one page:              SELECT f.file_path, m.item_type, m.item_name, m.function_name,
--                                        m.start_line, m.end_line, m.scope_level, m.access_mode
--                                 FROM ap_code_map m JOIN ap_files f USING (file_id)
--                                 WHERE m.page_id = 1 ORDER BY f.file_path, m.start_line;
-- Stale index rows (file changed): SELECT f.file_path, m.item_name
--                                 FROM ap_code_map m JOIN ap_files f USING (file_id)
--                                 WHERE m.file_hash_at_mapping <> f.file_hash;
-- Shared (risky) code:            SELECT * FROM ap_code_map WHERE scope_level = 'SHARED';
-- Pending scope questions:        SELECT * FROM ap_scope_log WHERE user_decision = 'PENDING';
-- Open bugs:                      SELECT p.page_name, b.title, b.severity, b.status
--                                 FROM ap_bugs b JOIN ap_pages p USING (page_id)
--                                 WHERE b.status IN ('OPEN','REOPENED');
-- Failed manual tests:            SELECT s.scenario_no, s.scenario_text, t.actual_behaviour
--                                 FROM ap_test_results t JOIN ap_scenarios s USING (scenario_id)
--                                 WHERE t.result = 'FAIL';
-- Change history of a page:       SELECT version_no, change_title, change_type, status, approved_at
--                                 FROM ap_change_log WHERE page_id = 1 ORDER BY version_no;
