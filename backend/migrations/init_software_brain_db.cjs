const brainPool = require('../config/brainDb.cjs');

async function initSoftwareBrain() {
  const conn = await brainPool.getConnection();
  try {
    console.log('--- Updating Software AI Brain DB: Generic Pages & Page Fields ---');
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');

    // Drop legacy master-specific table names if they exist
    await conn.query('DROP TABLE IF EXISTS master_page_fields');
    await conn.query('DROP TABLE IF EXISTS master_relationships');
    await conn.query('DROP TABLE IF EXISTS master_pages');

    // 1. business_modules
    await conn.query(`
      CREATE TABLE IF NOT EXISTS business_modules (
        module_id        VARCHAR(20) PRIMARY KEY,
        module_name      VARCHAR(100) NOT NULL,
        business_purpose TEXT,
        status           VARCHAR(20) DEFAULT 'ACTIVE'
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 2. pages (Stores ALL system pages: Master, Transactional, Reports, Portal)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS pages (
        page_code        VARCHAR(20) PRIMARY KEY,
        page_name        VARCHAR(150) NOT NULL,
        page_type        VARCHAR(50) DEFAULT 'MASTER', -- 'MASTER' | 'TRANSACTION' | 'REPORT' | 'PORTAL'
        module_id        VARCHAR(20),
        route_path       VARCHAR(150),
        purpose          TEXT,
        owner_module     VARCHAR(100),
        status           VARCHAR(20) DEFAULT 'ACTIVE',
        created_date     DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_module (module_id),
        INDEX idx_page_type (page_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 3. page_fields (Generic: Stores fields belonging to ANY page)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS page_fields (
        field_id         VARCHAR(20) PRIMARY KEY,
        page_code        VARCHAR(20),
        field_name       VARCHAR(100),
        data_type        VARCHAR(50),
        is_mandatory     BOOLEAN,
        validation_rule  TEXT,
        source_of_truth  VARCHAR(100),
        INDEX idx_page (page_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 4. business_rules
    await conn.query(`
      CREATE TABLE IF NOT EXISTS business_rules (
        rule_id          VARCHAR(20) PRIMARY KEY,
        page_code        VARCHAR(20),
        rule_description TEXT,
        evidence_type    VARCHAR(20), -- 'DOCUMENTED' | 'ASSUMED'
        version          INT DEFAULT 1,
        status           VARCHAR(20) DEFAULT 'VALIDATED',
        validated_by     VARCHAR(100),
        effective_date   DATE,
        INDEX idx_page_rule (page_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 5. page_relationships
    await conn.query(`
      CREATE TABLE IF NOT EXISTS page_relationships (
        relationship_id   VARCHAR(20) PRIMARY KEY,
        from_page_code    VARCHAR(20),
        to_page_code      VARCHAR(20),
        relationship_type VARCHAR(10), -- '1:1' | '1:N' | 'N:N'
        description       TEXT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 6. flows
    await conn.query(`
      CREATE TABLE IF NOT EXISTS flows (
        flow_id          VARCHAR(20) PRIMARY KEY,
        flow_name        VARCHAR(150),
        page_code        VARCHAR(20),
        trigger_type     VARCHAR(100),
        description      TEXT,
        status           VARCHAR(20) DEFAULT 'LIVE',
        INDEX idx_page_flow (page_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 7. flow_steps
    await conn.query(`
      CREATE TABLE IF NOT EXISTS flow_steps (
        step_id           VARCHAR(20) PRIMARY KEY,
        flow_id           VARCHAR(20),
        step_number       INT,
        step_description  TEXT,
        is_decision_point BOOLEAN DEFAULT FALSE,
        branch_condition  TEXT,
        INDEX idx_flow_step (flow_id, step_number)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 8. flow_permissions
    await conn.query(`
      CREATE TABLE IF NOT EXISTS flow_permissions (
        id               INT AUTO_INCREMENT PRIMARY KEY,
        flow_id          VARCHAR(20),
        role_name        VARCHAR(100),
        allowed_action   VARCHAR(50),
        INDEX idx_flow_perm (flow_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 9. code_references
    await conn.query(`
      CREATE TABLE IF NOT EXISTS code_references (
        code_ref_id      VARCHAR(20) PRIMARY KEY,
        flow_id          VARCHAR(20),
        module_path      VARCHAR(255),
        function_name    VARCHAR(150),
        tech_used        VARCHAR(100),
        last_updated     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_flow_code (flow_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 10. brain_relationship_map
    await conn.query(`
      CREATE TABLE IF NOT EXISTS brain_relationship_map (
        map_id           VARCHAR(20) PRIMARY KEY,
        page_code        VARCHAR(20),
        rule_id          VARCHAR(20),
        flow_id          VARCHAR(20),
        code_ref_id      VARCHAR(20),
        notes            TEXT,
        INDEX idx_page_map (page_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('Tables initialized with pages and page_fields structure.');

    // Clean existing seed
    await conn.query('DELETE FROM brain_relationship_map');
    await conn.query('DELETE FROM code_references');
    await conn.query('DELETE FROM flow_permissions');
    await conn.query('DELETE FROM flow_steps');
    await conn.query('DELETE FROM flows');
    await conn.query('DELETE FROM page_relationships');
    await conn.query('DELETE FROM business_rules');
    await conn.query('DELETE FROM page_fields');
    await conn.query('DELETE FROM pages');
    await conn.query('DELETE FROM business_modules');

    console.log('--- Seeding Pages & Page Fields Data ---');

    // 1. Modules
    await conn.query(`
      INSERT INTO business_modules (module_id, module_name, business_purpose) VALUES
      ('MOD-INV', 'Inventory & Catalog', 'Governs decorative surface specifications, dimensions, designs, and warehouse stock tracking'),
      ('MOD-EXP', 'Expense & Cost Center', 'Taxonomy and control of daily operational, freight, logistics, and store overhead expenses'),
      ('MOD-TRS', 'Treasury & Settlement', 'Payment tenders, customer advance accounting, and cash receipt channels'),
      ('MOD-BNK', 'Banking & Accounts', 'Commercial accounts, IFSC routing, dynamic merchant payment QR, and financial reconciliation');
    `);

    // 2. Pages (with page_type: MASTER)
    await conn.query(`
      INSERT INTO pages (page_code, page_name, page_type, module_id, route_path, purpose, owner_module, status) VALUES
      ('PG-SIZ', 'Size Master', 'MASTER', 'MOD-INV', '/size-master', 'Single source of truth for sheet dimensions (length, width, thickness, unit) for decorative panels, louvers, and sheets.', 'Inventory & Catalog', 'ACTIVE'),
      ('PG-EXC', 'Expense Category Master', 'MASTER', 'MOD-EXP', '/expense-category-master', 'Standardized classification taxonomy for operational, logistics, and store overhead expenditures.', 'Expense & Accounting', 'ACTIVE'),
      ('PG-PAY', 'Payment Mode Master', 'MASTER', 'MOD-TRS', '/transaction-master', 'Governs supported financial settlement methods (Cash, UPI, NEFT, Cheque, Customer Credit).', 'Treasury & Settlement', 'ACTIVE'),
      ('PG-BNK', 'Bank Master', 'MASTER', 'MOD-BNK', '/bank-master', 'Manages commercial bank accounts, branch IFSCs, UPI IDs, and default merchant payment QR codes.', 'Banking & Treasury', 'ACTIVE');
    `);

    // 3. Page Fields (stored in page_fields table)
    await conn.query(`
      INSERT INTO page_fields (field_id, page_code, field_name, data_type, is_mandatory, validation_rule, source_of_truth) VALUES
      ('FLD-SIZ-01', 'PG-SIZ', 'uid', 'uuid', 1, 'Auto-generated RFC4122 UUID', 'System'),
      ('FLD-SIZ-02', 'PG-SIZ', 'width_ft', 'number', 1, 'Positive decimal > 0', 'User Input'),
      ('FLD-SIZ-03', 'PG-SIZ', 'height_ft', 'number', 1, 'Positive decimal > 0', 'User Input'),
      ('FLD-SIZ-04', 'PG-SIZ', 'thickness_mm', 'number', 1, 'Positive decimal >= 0', 'User Input'),
      ('FLD-SIZ-05', 'PG-SIZ', 'is_deleted', 'boolean', 1, 'Default false; true on soft deletion', 'System'),
      
      ('FLD-EXC-01', 'PG-EXC', 'uid', 'uuid', 1, 'Auto-generated RFC4122 UUID', 'System'),
      ('FLD-EXC-02', 'PG-EXC', 'category_name', 'text', 1, 'Case-insensitive unique non-empty string', 'User Input'),
      ('FLD-EXC-03', 'PG-EXC', 'is_active', 'boolean', 1, 'Default 1 (Active)', 'System'),

      ('FLD-PAY-01', 'PG-PAY', 'uid', 'uuid', 1, 'Auto-generated RFC4122 UUID', 'System'),
      ('FLD-PAY-02', 'PG-PAY', 'mode_name', 'text', 1, 'Unique non-empty tender title', 'User Input'),
      ('FLD-PAY-03', 'PG-PAY', 'is_active', 'boolean', 1, 'Default 1 (Active)', 'System'),

      ('FLD-BNK-01', 'PG-BNK', 'uid', 'uuid', 1, 'Auto-generated RFC4122 UUID', 'System'),
      ('FLD-BNK-02', 'PG-BNK', 'bank_name', 'text', 1, 'Commercial Bank display name', 'User Input'),
      ('FLD-BNK-03', 'PG-BNK', 'account_number', 'text', 1, 'Unique bank account number', 'User Input'),
      ('FLD-BNK-04', 'PG-BNK', 'ifsc_code', 'text', 1, '11-character Indian routing code syntax', 'User Input'),
      ('FLD-BNK-05', 'PG-BNK', 'branch_name', 'text', 0, 'Branch locality', 'User Input'),
      ('FLD-BNK-06', 'PG-BNK', 'upi_id', 'text', 0, 'Valid VPA address', 'User Input'),
      ('FLD-BNK-07', 'PG-BNK', 'is_default', 'boolean', 1, 'At most one true per active system state', 'User Input / System'),
      ('FLD-BNK-08', 'PG-BNK', 'is_active', 'boolean', 1, 'Default 1 (Active)', 'System');
    `);

    // 4. Business Rules
    await conn.query(`
      INSERT INTO business_rules (rule_id, page_code, rule_description, evidence_type, version, status, validated_by, effective_date) VALUES
      ('BR-SIZ-001', 'PG-SIZ', 'A size cannot be hard-deleted once saved; soft-delete preserves historical bills & inward batches.', 'DOCUMENTED', 1, 'VALIDATED', 'Lead Architect', '2026-01-01'),
      ('BR-SIZ-002', 'PG-SIZ', 'The combination of width_ft, height_ft, and thickness_mm must be unique across all records.', 'DOCUMENTED', 1, 'VALIDATED', 'Lead Architect', '2026-01-01'),
      ('BR-SIZ-003', 'PG-SIZ', 'Active inventory stock items referencing a size should trigger warning before deletion.', 'ASSUMED', 1, 'VALIDATED', 'Product Team', '2026-01-01'),
      ('BR-SIZ-004', 'PG-SIZ', 'Dimensions must be positive numeric values.', 'DOCUMENTED', 1, 'VALIDATED', 'Lead Architect', '2026-01-01'),

      ('BR-EXC-001', 'PG-EXC', 'Expense categories must never be hard-deleted to preserve ledger transaction trails.', 'DOCUMENTED', 1, 'VALIDATED', 'Finance Team', '2026-01-01'),
      ('BR-EXC-002', 'PG-EXC', 'Category name must be case-insensitively unique across the organization.', 'DOCUMENTED', 1, 'VALIDATED', 'Finance Team', '2026-01-01'),
      ('BR-EXC-003', 'PG-EXC', 'Categories cannot be deleted if active sub-categories or open unposted vouchers exist.', 'ASSUMED', 1, 'VALIDATED', 'Accounts Lead', '2026-01-01'),
      ('BR-EXC-004', 'PG-EXC', 'A category with recorded expenses in current period must remain selectable for reporting.', 'ASSUMED', 1, 'VALIDATED', 'Accounts Lead', '2026-01-01'),

      ('BR-PAY-001', 'PG-PAY', 'Payment modes cannot be permanently deleted; only deactivated via is_active = 0.', 'DOCUMENTED', 1, 'VALIDATED', 'Finance Team', '2026-01-01'),
      ('BR-PAY-002', 'PG-PAY', 'System default payment mode CASH can never be deactivated or deleted.', 'DOCUMENTED', 1, 'VALIDATED', 'Finance Team', '2026-01-01'),
      ('BR-PAY-003', 'PG-PAY', 'Bank Transfer / Digital payment modes should map to active treasury settlement accounts.', 'ASSUMED', 1, 'VALIDATED', 'Treasury Lead', '2026-01-01'),
      ('BR-PAY-004', 'PG-PAY', 'Tender selection on POS counter bills must enforce transaction reference validation where required.', 'DOCUMENTED', 1, 'VALIDATED', 'Audit Team', '2026-01-01'),

      ('BR-BNK-001', 'PG-BNK', 'Bank master records must never be hard-deleted to ensure double-entry reconciliation integrity.', 'DOCUMENTED', 1, 'VALIDATED', 'Finance Team', '2026-01-01'),
      ('BR-BNK-002', 'PG-BNK', 'Bank account numbers must be unique across all active accounts.', 'DOCUMENTED', 1, 'VALIDATED', 'Treasury Lead', '2026-01-01'),
      ('BR-BNK-003', 'PG-BNK', 'Exactly one bank account can be flagged as is_default at any given time.', 'DOCUMENTED', 1, 'VALIDATED', 'Lead Architect', '2026-01-01'),
      ('BR-BNK-004', 'PG-BNK', 'A bank account with non-zero ledger balance cannot be deactivated without balance transfer.', 'ASSUMED', 1, 'VALIDATED', 'Accounts Lead', '2026-01-01'),
      ('BR-BNK-005', 'PG-BNK', 'IFSC code must adhere to standard 11-character formatting syntax.', 'DOCUMENTED', 1, 'VALIDATED', 'Compliance Lead', '2026-01-01');
    `);

    // 5. Page Relationships
    await conn.query(`
      INSERT INTO page_relationships (relationship_id, from_page_code, to_page_code, relationship_type, description) VALUES
      ('REL-001', 'PG-SIZ', 'PG-SIZ', '1:N', 'Size Page links to Stock Master (1 Size -> Many Stock Items)'),
      ('REL-002', 'PG-PAY', 'PG-BNK', 'N:1', 'Payment Modes route financial settlements to Bank Page'),
      ('REL-003', 'PG-EXC', 'PG-EXC', '1:N', 'Expense Category self-hierarchical parent to child mapping');
    `);

    // 6. Flows
    await conn.query(`
      INSERT INTO flows (flow_id, flow_name, page_code, trigger_type, description, status) VALUES
      ('FLW-SIZ-01', 'Create Size', 'PG-SIZ', 'User submits form', 'Validates dimensions, duplicate check, and inserts active size record', 'LIVE'),
      ('FLW-SIZ-02', 'Edit Size', 'PG-SIZ', 'User clicks Edit', 'Modifies size metadata and safeguards against corrupting past inwards', 'LIVE'),
      ('FLW-SIZ-03', 'Deactivate Size', 'PG-SIZ', 'User clicks Delete', 'Performs soft deletion, preserving historical bills and inventory', 'LIVE'),
      ('FLW-SIZ-04', 'Filter Sizes', 'PG-SIZ', 'Search or page change', 'Returns paginated and filtered list of active sizes', 'LIVE'),

      ('FLW-EXC-01', 'Create Expense Category', 'PG-EXC', 'User submits modal', 'Enforces uniqueness and creates active expense category', 'LIVE'),
      ('FLW-EXC-02', 'Edit Expense Category', 'PG-EXC', 'User clicks Edit', 'Updates category name and logs timestamp', 'LIVE'),
      ('FLW-EXC-03', 'Deactivate Expense Category', 'PG-EXC', 'User clicks Delete', 'Deactivates category without breaking historical expense ledger entries', 'LIVE'),
      ('FLW-EXC-04', 'Filter Expense Categories', 'PG-EXC', 'Search query input', 'Retrieves filtered category taxonomy', 'LIVE'),

      ('FLW-PAY-01', 'Create Payment Mode', 'PG-PAY', 'Admin clicks Add Mode', 'Registers new tender option for cashier and checkout billing', 'LIVE'),
      ('FLW-PAY-02', 'Edit Payment Mode', 'PG-PAY', 'User clicks Edit', 'Updates mode label and settlement parameters', 'LIVE'),
      ('FLW-PAY-03', 'Deactivate Payment Mode', 'PG-PAY', 'Admin deactivates', 'Guards CASH from removal and soft-deletes custom payment modes', 'LIVE'),
      ('FLW-PAY-04', 'List Active Modes for POS', 'PG-PAY', 'POS billing mounts', 'Fetches all active tender options for cashier receipting', 'LIVE'),

      ('FLW-BNK-01', 'Create Bank Account', 'PG-BNK', 'Finance Manager submits', 'Validates IFSC, duplicate account number, and saves bank', 'LIVE'),
      ('FLW-BNK-02', 'Edit Bank Account', 'PG-BNK', 'User clicks Edit', 'Updates branch, IFSC, UPI ID, or QR asset', 'LIVE'),
      ('FLW-BNK-03', 'Set Primary Default Bank', 'PG-BNK', 'User clicks Set Default', 'Atomically resets other defaults and elects this account as primary', 'LIVE'),
      ('FLW-BNK-04', 'Deactivate Bank Account', 'PG-BNK', 'Admin clicks Delete', 'Guards default account and soft-deletes inactive bank', 'LIVE');
    `);

    // 7. Flow Steps
    await conn.query(`
      INSERT INTO flow_steps (step_id, flow_id, step_number, step_description, is_decision_point, branch_condition) VALUES
      ('FST-0001', 'FLW-SIZ-01', 1, 'User enters width_ft, height_ft, thickness_mm', 0, NULL),
      ('FST-0002', 'FLW-SIZ-01', 2, 'Validate values are positive numbers', 1, 'If <= 0 reject with HTTP 400'),
      ('FST-0003', 'FLW-SIZ-01', 3, 'Check duplicate dimensions in size_master', 1, 'If exists reject with HTTP 409'),
      ('FST-0004', 'FLW-SIZ-01', 4, 'Insert record with generated UUID and is_deleted = false', 0, NULL),

      ('FST-0005', 'FLW-SIZ-02', 1, 'Fetch existing size by uid', 1, 'If not found return HTTP 404'),
      ('FST-0006', 'FLW-SIZ-02', 2, 'Validate updated dimension payload', 0, NULL),
      ('FST-0007', 'FLW-SIZ-02', 3, 'Persist updates with updated_at timestamp', 0, NULL),

      ('FST-0008', 'FLW-SIZ-03', 1, 'User requests deletion of size', 0, NULL),
      ('FST-0009', 'FLW-SIZ-03', 2, 'Execute softDelete: UPDATE size_master SET is_deleted = true', 0, NULL),

      ('FST-0010', 'FLW-SIZ-04', 1, 'Parse query params: page, pageSize, search, sortBy, sortDir', 0, NULL),
      ('FST-0011', 'FLW-SIZ-04', 2, 'Execute filtered SQL query where is_deleted = false', 0, NULL),

      ('FST-0012', 'FLW-EXC-01', 1, 'User inputs category_name', 0, NULL),
      ('FST-0013', 'FLW-EXC-01', 2, 'Trim name and check case-insensitive duplicate', 1, 'If exists reject with HTTP 409'),
      ('FST-0014', 'FLW-EXC-01', 3, 'Insert into expense_category_master', 0, NULL),

      ('FST-0015', 'FLW-EXC-03', 1, 'User clicks delete on category', 0, NULL),
      ('FST-0016', 'FLW-EXC-03', 2, 'Soft-delete record to protect past expense ledger vouchers', 0, NULL),

      ('FST-0017', 'FLW-PAY-03', 1, 'Admin initiates deactivation of payment mode', 0, NULL),
      ('FST-0018', 'FLW-PAY-03', 2, 'Check if mode is default CASH', 1, 'If CASH reject with error: Default system mode cannot be deactivated'),
      ('FST-0019', 'FLW-PAY-03', 3, 'Soft-delete or deactivate record', 0, NULL),

      ('FST-0020', 'FLW-BNK-03', 1, 'Admin clicks Set Default on bank account', 0, NULL),
      ('FST-0021', 'FLW-BNK-03', 2, 'Begin SQL transaction: reset is_default = 0 on all rows', 0, NULL),
      ('FST-0022', 'FLW-BNK-03', 3, 'Set is_default = 1 on selected bank and commit transaction', 0, NULL);
    `);

    // 8. Permissions
    await conn.query(`
      INSERT INTO flow_permissions (flow_id, role_name, allowed_action) VALUES
      ('FLW-SIZ-01', 'Admin', 'CREATE'),
      ('FLW-SIZ-01', 'Inventory Manager', 'CREATE'),
      ('FLW-SIZ-02', 'Admin', 'EDIT'),
      ('FLW-SIZ-03', 'Admin', 'DEACTIVATE'),
      ('FLW-EXC-01', 'Admin', 'CREATE'),
      ('FLW-EXC-01', 'Finance Manager', 'CREATE'),
      ('FLW-PAY-01', 'Admin', 'CREATE'),
      ('FLW-PAY-03', 'Admin', 'DEACTIVATE'),
      ('FLW-BNK-01', 'Admin', 'CREATE'),
      ('FLW-BNK-01', 'Finance Manager', 'CREATE'),
      ('FLW-BNK-03', 'Admin', 'APPROVE');
    `);

    // 9. Code References
    await conn.query(`
      INSERT INTO code_references (code_ref_id, flow_id, module_path, function_name, tech_used) VALUES
      ('CODE-SIZ-01', 'FLW-SIZ-01', 'backend/controllers/sizeController.cjs', 'create', 'Node.js / Express'),
      ('CODE-SIZ-02', 'FLW-SIZ-02', 'backend/controllers/sizeController.cjs', 'update', 'Node.js / Express'),
      ('CODE-SIZ-03', 'FLW-SIZ-03', 'backend/controllers/sizeController.cjs', 'remove', 'Node.js / Express'),
      ('CODE-SIZ-04', 'FLW-SIZ-04', 'backend/controllers/sizeController.cjs', 'list', 'Node.js / Express'),

      ('CODE-EXC-01', 'FLW-EXC-01', 'backend/controllers/expenseCategoryController.cjs', 'create', 'Node.js / Express'),
      ('CODE-EXC-02', 'FLW-EXC-02', 'backend/controllers/expenseCategoryController.cjs', 'update', 'Node.js / Express'),
      ('CODE-EXC-03', 'FLW-EXC-03', 'backend/controllers/expenseCategoryController.cjs', 'remove', 'Node.js / Express'),
      ('CODE-EXC-04', 'FLW-EXC-04', 'backend/controllers/expenseCategoryController.cjs', 'list', 'Node.js / Express'),

      ('CODE-PAY-01', 'FLW-PAY-01', 'backend/controllers/paymentModeController.cjs', 'create', 'Node.js / Express'),
      ('CODE-PAY-02', 'FLW-PAY-02', 'backend/controllers/paymentModeController.cjs', 'update', 'Node.js / Express'),
      ('CODE-PAY-03', 'FLW-PAY-03', 'backend/controllers/paymentModeController.cjs', 'remove', 'Node.js / Express'),
      ('CODE-PAY-04', 'FLW-PAY-04', 'backend/controllers/paymentModeController.cjs', 'list', 'Node.js / Express'),

      ('CODE-BNK-01', 'FLW-BNK-01', 'backend/controllers/bankController.cjs', 'create', 'Node.js / Express'),
      ('CODE-BNK-02', 'FLW-BNK-02', 'backend/controllers/bankController.cjs', 'update', 'Node.js / Express'),
      ('CODE-BNK-03', 'FLW-BNK-03', 'backend/controllers/bankController.cjs', 'update', 'Node.js / Express'),
      ('CODE-BNK-04', 'FLW-BNK-04', 'backend/controllers/bankController.cjs', 'remove', 'Node.js / Express');
    `);

    // 10. Brain Relationship Map
    await conn.query(`
      INSERT INTO brain_relationship_map (map_id, page_code, rule_id, flow_id, code_ref_id, notes) VALUES
      ('MAP-001', 'PG-SIZ', 'BR-SIZ-001', 'FLW-SIZ-03', 'CODE-SIZ-03', 'Soft delete protects historical order lines'),
      ('MAP-002', 'PG-SIZ', 'BR-SIZ-002', 'FLW-SIZ-01', 'CODE-SIZ-01', 'Duplicate dimension guard on creation'),
      ('MAP-003', 'PG-SIZ', 'BR-SIZ-002', 'FLW-SIZ-02', 'CODE-SIZ-02', 'Duplicate check on dimension edit'),
      ('MAP-004', 'PG-SIZ', 'BR-SIZ-004', 'FLW-SIZ-01', 'CODE-SIZ-01', 'Positive dimension validation'),
      ('MAP-005', 'PG-SIZ', NULL,         'FLW-SIZ-04', 'CODE-SIZ-04', 'Listing and search filtering'),

      ('MAP-006', 'PG-EXC', 'BR-EXC-001', 'FLW-EXC-03', 'CODE-EXC-03', 'Deactivation rather than hard delete'),
      ('MAP-007', 'PG-EXC', 'BR-EXC-002', 'FLW-EXC-01', 'CODE-EXC-01', 'Case-insensitive category name check'),
      ('MAP-008', 'PG-EXC', 'BR-EXC-002', 'FLW-EXC-02', 'CODE-EXC-02', 'Duplicate guard on edit'),
      ('MAP-009', 'PG-EXC', NULL,         'FLW-EXC-04', 'CODE-EXC-04', 'Listing and taxonomy query'),

      ('MAP-010', 'PG-PAY', 'BR-PAY-001', 'FLW-PAY-01', 'CODE-PAY-01', 'Payment mode create flow'),
      ('MAP-011', 'PG-PAY', 'BR-PAY-002', 'FLW-PAY-03', 'CODE-PAY-03', 'CASH payment mode immutable protection'),
      ('MAP-012', 'PG-PAY', 'BR-PAY-004', 'FLW-PAY-04', 'CODE-PAY-04', 'POS counter tender selection'),

      ('MAP-013', 'PG-BNK', 'BR-BNK-001', 'FLW-BNK-04', 'CODE-BNK-04', 'Bank account soft deactivation'),
      ('MAP-014', 'PG-BNK', 'BR-BNK-002', 'FLW-BNK-01', 'CODE-BNK-01', 'Unique bank account number validation'),
      ('MAP-015', 'PG-BNK', 'BR-BNK-003', 'FLW-BNK-03', 'CODE-BNK-03', 'Atomic default receipt account toggle'),
      ('MAP-016', 'PG-BNK', 'BR-BNK-005', 'FLW-BNK-01', 'CODE-BNK-01', 'IFSC syntax check');
    `);

    console.log('--- Migration to pages and page_fields Completed Successfully! ---');
  } catch (err) {
    console.error('Error initializing Software Brain DB:', err);
    throw err;
  } finally {
    conn.release();
    process.exit(0);
  }
}

initSoftwareBrain().catch(() => process.exit(1));
