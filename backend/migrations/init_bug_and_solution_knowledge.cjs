const brainPool = require('../config/brainDb.cjs');

async function migrate() {
  console.log('--- Migrating Solution Knowledge & Bug Lifecycle Tracking ---');

  // 1. Create solution_knowledge table
  await brainPool.query(`
    CREATE TABLE IF NOT EXISTS solution_knowledge (
      solution_id VARCHAR(20) PRIMARY KEY,
      solution_name VARCHAR(150) NOT NULL,
      problem_type VARCHAR(100) NOT NULL,
      solution_type VARCHAR(100) NOT NULL,
      description TEXT,
      fix_pattern_code TEXT,
      best_practices TEXT,
      reusability_scope VARCHAR(100) DEFAULT 'GLOBAL_ALL_MASTERS',
      status VARCHAR(20) DEFAULT 'VERIFIED',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      KEY idx_prob (problem_type),
      KEY idx_sol (solution_type)
    );
  `);
  console.log('✓ solution_knowledge table ready');

  // 2. Alter bug_knowledge to include problem_type, solution_type, solution_id, solved_at, solved_by, resolution_notes, updated_at
  const [cols] = await brainPool.query(`SHOW COLUMNS FROM bug_knowledge LIKE 'problem_type'`);
  if (cols.length === 0) {
    await brainPool.query(`
      ALTER TABLE bug_knowledge
      ADD COLUMN problem_type VARCHAR(100) AFTER rule_id,
      ADD COLUMN solution_type VARCHAR(100) AFTER problem_type,
      ADD COLUMN solution_id VARCHAR(20) AFTER solution_type,
      ADD COLUMN solved_at DATETIME NULL AFTER status,
      ADD COLUMN solved_by VARCHAR(100) NULL AFTER solved_at,
      ADD COLUMN resolution_notes TEXT NULL AFTER solved_by,
      ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER resolution_notes;
    `);
    console.log('✓ bug_knowledge columns added');
  } else {
    console.log('✓ bug_knowledge columns already exist');
  }

  // Map existing status values to UNSOLVED / SOLVED
  await brainPool.query(`UPDATE bug_knowledge SET status = 'SOLVED' WHERE status = 'RESOLVED'`);
  await brainPool.query(`UPDATE bug_knowledge SET status = 'UNSOLVED' WHERE status != 'SOLVED'`);

  // Ensure status uses 'SOLVED' / 'UNSOLVED'
  await brainPool.query(`
    ALTER TABLE bug_knowledge 
    MODIFY COLUMN status ENUM('UNSOLVED', 'SOLVED') DEFAULT 'UNSOLVED'
  `);
  console.log('✓ bug_knowledge status enum standardized to UNSOLVED / SOLVED');

  // 3. Create bug_logs table for audit trail (storing dates, times, actors, actions, notes)
  await brainPool.query(`
    CREATE TABLE IF NOT EXISTS bug_logs (
      log_id INT AUTO_INCREMENT PRIMARY KEY,
      bug_id VARCHAR(20) NOT NULL,
      action_type VARCHAR(50) NOT NULL,
      previous_status VARCHAR(20),
      new_status VARCHAR(20),
      action_by VARCHAR(100) NOT NULL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      KEY idx_bug (bug_id),
      KEY idx_action (action_type)
    );
  `);
  console.log('✓ bug_logs table ready');

  // 4. Seed Standardized Solution Knowledge Patterns
  const solutions = [
    {
      solution_id: 'SOL-001',
      solution_name: 'Pre-Commit Strict Regex Input Validation & HTTP 400 Guard',
      problem_type: 'SYNTAX_VALIDATION_GAP',
      solution_type: 'API_INPUT_VALIDATION_REGEX',
      description: 'Enforces strict pattern checking (e.g. 11-char IFSC code, GSTIN, PAN, phone number) at model/controller layer before hitting database. Rejects invalid formats immediately with HTTP 400 Bad Request.',
      fix_pattern_code: `const patternRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;\nif (!patternRegex.test(inputField)) {\n  throw Object.assign(new Error('Invalid format following standard conventions.'), { status: 400 });\n}`,
      best_practices: 'Validate format prior to database access. Return precise, actionable error messages mentioning standard syntax expectations.',
      reusability_scope: 'GLOBAL_ALL_MASTERS'
    },
    {
      solution_id: 'SOL-002',
      solution_name: 'Schema Column Expansion with Non-Breaking Defaults & Audit Columns',
      problem_type: 'SCHEMA_MISSING_COLUMN',
      solution_type: 'DATABASE_SCHEMA_MIGRATION',
      description: 'Executes non-breaking DDL ALTER TABLE adding missing business-required columns (e.g. opening_balance, settlement_type) with sensible NOT NULL DEFAULT values, and updates model SELECT and INSERT lists.',
      fix_pattern_code: `ALTER TABLE table_name ADD COLUMN column_name DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER prev_column;`,
      best_practices: 'Always assign DEFAULT values to avoid NULL pointer exceptions in legacy queries. Update model allow-lists and select projections simultaneously.',
      reusability_scope: 'GLOBAL_ALL_TABLES'
    },
    {
      solution_id: 'SOL-003',
      solution_name: 'Composite Multi-Column Active Record Collision Guard',
      problem_type: 'DATA_DUPLICATE_COLLISION',
      solution_type: 'COMPOSITE_INDEX_PRE_CHECK',
      description: 'Checks multi-column business uniqueness (e.g. width_ft × height_ft × thickness_mm in Size Master) against active records before insertion, throwing HTTP 409 Conflict if collision occurs.',
      fix_pattern_code: `const [[dup]] = await pool.query(\n  \`SELECT uid FROM \${TABLE} WHERE col1 = ? AND col2 = ? AND col3 = ? AND \${ACTIVE_FILTER}\`,\n  [val1, val2, val3]\n);\nif (dup) {\n  throw Object.assign(new Error('Record with these attributes already exists.'), { status: 409 });\n}`,
      best_practices: 'Exclude current UID when editing. Always filter by active/non-deleted records using the standard audit filter.',
      reusability_scope: 'GLOBAL_ALL_MASTERS'
    },
    {
      solution_id: 'SOL-004',
      solution_name: 'Automated Double-Entry Chart of Accounts Ledger Node Provisioning',
      problem_type: 'ACCOUNTING_LEDGER_OMISSION',
      solution_type: 'ACCOUNTING_COA_AUTO_PROVISION',
      description: 'When a master entity representing an accounting party (Bank, Expense Category, Dealer, Customer) is created, automatically provision a ledger account node in chart_of_accounts within the same database transaction.',
      fix_pattern_code: `await conn.query(\n  \`INSERT INTO chart_of_accounts (account_code, account_name, account_type, party_uid, is_active)\n   VALUES (?, ?, 'EXPENSE', ?, 1)\`,\n  [accountCode, entityName, entityUid]\n);`,
      best_practices: 'Execute within withTransaction to ensure atomicity. Rollback master record if COA creation fails.',
      reusability_scope: 'ACCOUNTING_AND_FINANCE'
    },
    {
      solution_id: 'SOL-005',
      solution_name: 'Dynamic Field Derivation & Metric Projection',
      problem_type: 'DERIVED_CALCULATION_GAP',
      solution_type: 'DYNAMIC_METRIC_PROJECTION',
      description: 'Computes derived metrics (e.g. total_sqft = width_ft * height_ft) both in API responses and SQL SELECT statements, ensuring downstream pricing and valuation engines receive valid values without redundant manual entry.',
      fix_pattern_code: `row.total_sqft = parseFloat((Number(row.width_ft) * Number(row.height_ft)).toFixed(2));`,
      best_practices: 'Never rely on the client frontend to send computed metrics; calculate authoritatively on server.',
      reusability_scope: 'GLOBAL_CALCULATION_ENGINES'
    }
  ];

  for (const sol of solutions) {
    await brainPool.query(`
      INSERT INTO solution_knowledge (
        solution_id, solution_name, problem_type, solution_type,
        description, fix_pattern_code, best_practices, reusability_scope, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        solution_name = VALUES(solution_name),
        problem_type = VALUES(problem_type),
        solution_type = VALUES(solution_type),
        description = VALUES(description),
        fix_pattern_code = VALUES(fix_pattern_code),
        best_practices = VALUES(best_practices),
        reusability_scope = VALUES(reusability_scope),
        status = VALUES(status);
    `, [
      sol.solution_id, sol.solution_name, sol.problem_type, sol.solution_type,
      sol.description, sol.fix_pattern_code, sol.best_practices, sol.reusability_scope, sol.status
    ]);
  }
  console.log('✓ Standardized Solution Knowledge seeded');

  // 5. Update existing bugs with problem_type, solution_type, solution_id, and correct SOLVED/UNSOLVED status
  await brainPool.query(`
    UPDATE bug_knowledge
    SET 
      problem_type = 'SYNTAX_VALIDATION_GAP',
      solution_type = 'API_INPUT_VALIDATION_REGEX',
      solution_id = 'SOL-001',
      status = 'SOLVED',
      solved_at = '2026-09-26 19:07:44',
      solved_by = 'Lead QA Authority / Architect',
      resolution_notes = 'Added 11-char IFSC regex validation (/^[A-Z]{4}0[A-Z0-9]{6}$/) and opening_balance column to bank_master with automated branch defaulting. Verified with active API test.'
    WHERE bug_id = 'BUG-BNK-001';
  `);

  await brainPool.query(`
    UPDATE bug_knowledge
    SET 
      problem_type = 'DATA_DUPLICATE_COLLISION',
      solution_type = 'COMPOSITE_INDEX_PRE_CHECK',
      solution_id = 'SOL-003',
      status = 'UNSOLVED'
    WHERE bug_id = 'BUG-SIZ-001';
  `);

  await brainPool.query(`
    UPDATE bug_knowledge
    SET 
      problem_type = 'ACCOUNTING_LEDGER_OMISSION',
      solution_type = 'ACCOUNTING_COA_AUTO_PROVISION',
      solution_id = 'SOL-004',
      status = 'UNSOLVED'
    WHERE bug_id = 'BUG-EXC-001';
  `);

  await brainPool.query(`
    UPDATE bug_knowledge
    SET 
      problem_type = 'SCHEMA_MISSING_COLUMN',
      solution_type = 'DATABASE_SCHEMA_MIGRATION',
      solution_id = 'SOL-002',
      status = 'UNSOLVED'
    WHERE bug_id = 'BUG-PAY-001';
  `);

  // 6. Seed initial audit logs in bug_logs
  await brainPool.query(`
    INSERT INTO bug_logs (bug_id, action_type, previous_status, new_status, action_by, notes, created_at)
    VALUES
    ('BUG-BNK-001', 'REPORTED', NULL, 'UNSOLVED', 'QA Lead', 'Identified unvalidated IFSC syntax and missing opening balance in Bank Master API', '2026-09-26 19:16:04'),
    ('BUG-BNK-001', 'SOLVED', 'UNSOLVED', 'SOLVED', 'Lead QA Authority / Architect', 'Applied SOL-001 & SOL-002: IFSC regex validation + opening_balance column + branch address auto-resolution. Live verification passed HTTP 201.', '2026-09-26 19:37:44'),
    ('BUG-SIZ-001', 'REPORTED', NULL, 'UNSOLVED', 'QA Lead', 'Identified missing total_sqft computation and lack of active composite duplicate check in Size Master', '2026-09-26 19:16:04'),
    ('BUG-EXC-001', 'REPORTED', NULL, 'UNSOLVED', 'QA Lead', 'Identified lack of Chart of Accounts indirect expense ledger provisioning on Expense Category creation', '2026-09-26 19:16:04'),
    ('BUG-PAY-001', 'REPORTED', NULL, 'UNSOLVED', 'QA Lead', 'Identified payment_mode_master schema missing settlement_type and mandatory reference number enforcement flag', '2026-09-26 19:16:04');
  `);
  console.log('✓ Initial bug logs seeded');

  console.log('--- Migration Complete Successfully ---');
  process.exit(0);
}

migrate().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
