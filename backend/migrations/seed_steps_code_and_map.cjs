const brainPool = require('../config/brainDb.cjs');

async function seedStepsCodeAndMap() {
  const conn = await brainPool.getConnection();
  try {
    console.log('--- Populating Flow Steps, Code References, and Relationship Map for All Masters ---');

    // 1. Flow Steps
    const flowSteps = [
      // Bank
      ['FST-BNK-01', 'FLW-BNK-01', 1, 'User enters commercial bank name, account number, IFSC code, and optional UPI ID', 0, null],
      ['FST-BNK-02', 'FLW-BNK-01', 2, 'Validate IFSC routing code against standard 11-character Indian banking regex', 1, 'If malformed reject with HTTP 400 Bad Request'],
      ['FST-BNK-03', 'FLW-BNK-01', 3, 'Check account number uniqueness in bank_master', 1, 'If account number exists reject with HTTP 409 Conflict'],
      ['FST-BNK-04', 'FLW-BNK-01', 4, 'Persist bank record with generated UUID and is_active = 1', 0, null],

      ['FST-BNK-05', 'FLW-BNK-02', 1, 'User updates branch name, UPI ID, or merchant QR code asset', 0, null],
      ['FST-BNK-06', 'FLW-BNK-02', 2, 'Persist updates with updated_at timestamp', 0, null],

      ['FST-BNK-07', 'FLW-BNK-04', 1, 'Admin attempts deactivation of commercial bank account', 0, null],
      ['FST-BNK-08', 'FLW-BNK-04', 2, 'Verify if target account is currently marked is_default = 1', 1, 'If default account reject deactivation to preserve checkout routing'],
      ['FST-BNK-09', 'FLW-BNK-04', 3, 'Execute soft deactivation: UPDATE bank_master SET is_active = 0', 0, null],

      // Company
      ['FST-CMP-01', 'FLW-CMP-01', 1, 'Admin opens Company Registration form and inputs company name, contact, address, GSTIN, and tax rates', 0, null],
      ['FST-CMP-02', 'FLW-CMP-01', 2, 'Validate GSTIN format (15 characters) if GST registration is toggled on', 1, 'If invalid syntax reject with HTTP 400'],
      ['FST-CMP-03', 'FLW-CMP-01', 3, 'Compute IGST percent as exact sum: cgst_percent + sgst_percent', 0, null],
      ['FST-CMP-04', 'FLW-CMP-01', 4, 'Persist updated singleton enterprise settings and refresh application cache', 0, null],

      // Dealer
      ['FST-DLR-01', 'FLW-DLR-01', 1, 'User inputs dealer_name, dealer_code (5 chars), 10-digit mobile_number, and city', 0, null],
      ['FST-DLR-02', 'FLW-DLR-01', 2, 'Validate dealer_name is alphabets only without spaces', 1, 'If spaces or special characters found reject with HTTP 400'],
      ['FST-DLR-03', 'FLW-DLR-01', 3, 'Check uniqueness of dealer_code, mobile_number, and dealer_name', 1, 'If duplicate detected reject with HTTP 409 Conflict'],
      ['FST-DLR-04', 'FLW-DLR-01', 4, 'Insert new dealer into dealer_master with generated UUID', 0, null],

      ['FST-DLR-05', 'FLW-DLR-02', 1, 'User submits edited dealer information', 0, null],
      ['FST-DLR-06', 'FLW-DLR-02', 2, 'Run collision checks excluding current dealer uid', 1, 'If conflict exists reject with HTTP 409'],
      ['FST-DLR-07', 'FLW-DLR-02', 3, 'Persist changes to dealer_master', 0, null],

      ['FST-DLR-08', 'FLW-DLR-03', 1, 'Admin requests deactivation/deletion of dealer', 0, null],
      ['FST-DLR-09', 'FLW-DLR-03', 2, 'Execute soft deletion: UPDATE dealer_master SET delete_datetime = NOW()', 0, null],

      // Customer
      ['FST-CUS-01', 'FLW-CUS-01', 1, 'User / Cashier enters customer name and 10-digit mobile number', 0, null],
      ['FST-CUS-02', 'FLW-CUS-01', 2, 'Validate mobile number format and check duplicate mobile in customer_master', 1, 'If duplicate exists return HTTP 409 or load existing profile'],
      ['FST-CUS-03', 'FLW-CUS-01', 3, 'Insert new customer record and return customer UID for billing association', 0, null],

      ['FST-CUS-04', 'FLW-CUS-02', 1, 'User edits customer delivery address, pincode, or email', 0, null],
      ['FST-CUS-05', 'FLW-CUS-02', 2, 'Update customer_master record with update_datetime', 0, null],

      // Employee
      ['FST-EMP-01', 'FLW-EMP-01', 1, 'Admin enters employee code, full name, 10-digit mobile, username, and role designation', 0, null],
      ['FST-EMP-02', 'FLW-EMP-01', 2, 'Check uniqueness of employee_code, mobile_number, and username', 1, 'If duplicate reject with HTTP 409 Conflict'],
      ['FST-EMP-03', 'FLW-EMP-01', 3, 'Insert into employee_master with hashed initial credentials', 0, null],

      ['FST-EMP-04', 'FLW-EMP-02', 1, 'Admin modifies role designation or contact details', 0, null],
      ['FST-EMP-05', 'FLW-EMP-02', 2, 'Persist changes to employee_master', 0, null],

      ['FST-EMP-06', 'FLW-EMP-03', 1, 'Admin requests employee account deactivation', 0, null],
      ['FST-EMP-07', 'FLW-EMP-03', 2, 'Guard check: Prevent deactivation of Super Admin personnel account', 1, 'If Super Admin reject with HTTP 403 Forbidden'],
      ['FST-EMP-08', 'FLW-EMP-03', 3, 'Set delete_datetime = NOW() to soft-delete employee', 0, null],

      // Role
      ['FST-ROL-01', 'FLW-ROL-01', 1, 'Admin inputs new role name and human description', 0, null],
      ['FST-ROL-02', 'FLW-ROL-01', 2, 'Check case-insensitive role_name uniqueness in role_master', 1, 'If exists reject with HTTP 409 Conflict'],
      ['FST-ROL-03', 'FLW-ROL-01', 3, 'Insert role with is_system = 0 and initialize baseline screen permissions', 0, null],

      ['FST-ROL-04', 'FLW-ROL-02', 1, 'Admin requests role removal', 0, null],
      ['FST-ROL-05', 'FLW-ROL-02', 2, 'Check if role is marked is_system = 1', 1, 'If system role reject with HTTP 400: System role cannot be deleted'],
      ['FST-ROL-06', 'FLW-ROL-02', 3, 'Deactivate role and revoke screen mappings', 0, null],

      // Screen Rights
      ['FST-SCR-01', 'FLW-SCR-01', 1, 'Admin toggles screen_access, can_edit, can_delete, or can_date_change for a role', 0, null],
      ['FST-SCR-02', 'FLW-SCR-01', 2, 'Validate user performing action possesses Super Admin privileges', 1, 'If unauthorized reject with HTTP 403'],
      ['FST-SCR-03', 'FLW-SCR-01', 3, 'Update role_screen_permissions record in inventory_erp and broadcast permission refresh', 0, null],

      // Rate Master
      ['FST-RAT-01', 'FLW-RAT-01', 1, 'Admin inputs purchase_rate, selling_rate, and MRP for product variant', 0, null],
      ['FST-RAT-02', 'FLW-RAT-01', 2, 'Validate purchase_rate <= selling_rate <= MRP', 1, 'If selling < purchase reject with HTTP 400 Bad Request'],
      ['FST-RAT-03', 'FLW-RAT-01', 3, 'Compute derived profit margin percentage: round(((selling - purchase) / purchase) * 100, 2)', 0, null],
      ['FST-RAT-04', 'FLW-RAT-01', 4, 'Persist commercial rates to stock_master record', 0, null],

      // Product Name
      ['FST-PRD-01', 'FLW-PRD-01', 1, 'User enters product_name, optional SKU code prefix, and statutory HSN code', 0, null],
      ['FST-PRD-02', 'FLW-PRD-01', 2, 'Check case-insensitive uniqueness of product_name', 1, 'If duplicate exists reject with HTTP 409 Conflict'],
      ['FST-PRD-03', 'FLW-PRD-01', 3, 'Insert new active product category into product_name_master', 0, null],

      ['FST-PRD-04', 'FLW-PRD-02', 1, 'User edits product title or HSN code', 0, null],
      ['FST-PRD-05', 'FLW-PRD-02', 2, 'Persist updates to product_name_master', 0, null],

      // Design Name
      ['FST-DSG-01', 'FLW-DSG-01', 1, 'User selects parent product category and inputs design_name, design_code, color_tone', 0, null],
      ['FST-DSG-02', 'FLW-DSG-01', 2, 'Check uniqueness of design_name under parent product family', 1, 'If duplicate exists reject with HTTP 409 Conflict'],
      ['FST-DSG-03', 'FLW-DSG-01', 3, 'Insert into design_name_master with active status', 0, null],

      ['FST-DSG-04', 'FLW-DSG-02', 1, 'User updates design pattern title or swatch catalog code', 0, null],
      ['FST-DSG-05', 'FLW-DSG-02', 2, 'Persist updates to design_name_master', 0, null],

      // Offers
      ['FST-OFR-01', 'FLW-OFR-01', 1, 'Admin inputs campaign title, discount type, value, min_qty, start_date, end_date', 0, null],
      ['FST-OFR-02', 'FLW-OFR-01', 2, 'Validate end_date >= start_date and discount value boundaries', 1, 'If dates inverted or invalid discount reject with HTTP 400'],
      ['FST-OFR-03', 'FLW-OFR-01', 3, 'Insert into offers_master with active status and promotional badge', 0, null],

      ['FST-OFR-04', 'FLW-OFR-02', 1, 'Admin clicks toggle active on promotional campaign', 0, null],
      ['FST-OFR-05', 'FLW-OFR-02', 2, 'Atomically update is_active flag in offers_master', 0, null]
    ];

    for (const [sid, fid, num, desc, isDec, branch] of flowSteps) {
      await conn.query(`
        INSERT INTO flow_steps (step_id, flow_id, step_number, step_description, is_decision_point, branch_condition)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE 
          step_description = VALUES(step_description),
          is_decision_point = VALUES(is_decision_point),
          branch_condition = VALUES(branch_condition)
      `, [sid, fid, num, desc, isDec, branch]);
    }

    // 2. Code References
    const codeRefs = [
      ['CODE-CMP-01', 'FLW-CMP-01', 'backend/controllers/companyController.cjs', 'updateRegistration', 'Node.js / Express'],
      ['CODE-DLR-01', 'FLW-DLR-01', 'backend/controllers/dealerController.cjs', 'create', 'Node.js / Express'],
      ['CODE-DLR-02', 'FLW-DLR-02', 'backend/controllers/dealerController.cjs', 'update', 'Node.js / Express'],
      ['CODE-DLR-03', 'FLW-DLR-03', 'backend/controllers/dealerController.cjs', 'remove', 'Node.js / Express'],
      ['CODE-CUS-01', 'FLW-CUS-01', 'backend/controllers/customerController.cjs', 'create', 'Node.js / Express'],
      ['CODE-CUS-02', 'FLW-CUS-02', 'backend/controllers/customerController.cjs', 'update', 'Node.js / Express'],
      ['CODE-EMP-01', 'FLW-EMP-01', 'backend/controllers/employeeController.cjs', 'create', 'Node.js / Express'],
      ['CODE-EMP-02', 'FLW-EMP-02', 'backend/controllers/employeeController.cjs', 'update', 'Node.js / Express'],
      ['CODE-EMP-03', 'FLW-EMP-03', 'backend/controllers/employeeController.cjs', 'remove', 'Node.js / Express'],
      ['CODE-ROL-01', 'FLW-ROL-01', 'backend/controllers/roleController.cjs', 'create', 'Node.js / Express'],
      ['CODE-ROL-02', 'FLW-ROL-02', 'backend/controllers/roleController.cjs', 'remove', 'Node.js / Express'],
      ['CODE-SCR-01', 'FLW-SCR-01', 'backend/controllers/screenController.cjs', 'updatePermission', 'Node.js / Express'],
      ['CODE-RAT-01', 'FLW-RAT-01', 'backend/controllers/rateMasterController.cjs', 'updateRates', 'Node.js / Express'],
      ['CODE-PRD-01', 'FLW-PRD-01', 'backend/controllers/productNameController.cjs', 'create', 'Node.js / Express'],
      ['CODE-PRD-02', 'FLW-PRD-02', 'backend/controllers/productNameController.cjs', 'update', 'Node.js / Express'],
      ['CODE-DSG-01', 'FLW-DSG-01', 'backend/controllers/designNameController.cjs', 'create', 'Node.js / Express'],
      ['CODE-DSG-02', 'FLW-DSG-02', 'backend/controllers/designNameController.cjs', 'update', 'Node.js / Express'],
      ['CODE-OFR-01', 'FLW-OFR-01', 'backend/controllers/offerController.cjs', 'create', 'Node.js / Express'],
      ['CODE-OFR-02', 'FLW-OFR-02', 'backend/controllers/offerController.cjs', 'toggleStatus', 'Node.js / Express']
    ];

    for (const [cid, fid, path, fn, tech] of codeRefs) {
      await conn.query(`
        INSERT INTO code_references (code_ref_id, flow_id, module_path, function_name, tech_used)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE 
          module_path = VALUES(module_path),
          function_name = VALUES(function_name),
          tech_used = VALUES(tech_used)
      `, [cid, fid, path, fn, tech]);
    }

    // 3. Brain Relationship Map
    const mapEntries = [
      ['MAP-017', 'PG-CMP', 'BR-CMP-002', 'FLW-CMP-01', 'CODE-CMP-01', 'Company GSTIN validation and tax rate persistence'],
      ['MAP-018', 'PG-DLR', 'BR-DLR-001', 'FLW-DLR-01', 'CODE-DLR-01', 'Dealer 5-character code and unique name enforcement'],
      ['MAP-019', 'PG-DLR', 'BR-DLR-003', 'FLW-DLR-03', 'CODE-DLR-03', 'Dealer soft-delete to preserve accounts payable history'],
      ['MAP-020', 'PG-CUS', 'BR-CUS-001', 'FLW-CUS-01', 'CODE-CUS-01', 'Customer unique 10-digit mobile number index check'],
      ['MAP-021', 'PG-EMP', 'BR-EMP-001', 'FLW-EMP-01', 'CODE-EMP-01', 'Employee code and mobile number uniqueness checks'],
      ['MAP-022', 'PG-EMP', 'BR-EMP-003', 'FLW-EMP-03', 'CODE-EMP-03', 'Super Admin employee protection during account deactivation'],
      ['MAP-023', 'PG-ROL', 'BR-ROL-002', 'FLW-ROL-02', 'CODE-ROL-02', 'System role immutable guard preventing removal'],
      ['MAP-024', 'PG-SCR', 'BR-SCR-001', 'FLW-SCR-01', 'CODE-SCR-01', 'Atomic granular permission toggling per role and screen'],
      ['MAP-025', 'PG-RAT', 'BR-RAT-001', 'FLW-RAT-01', 'CODE-RAT-01', 'Commercial purchase <= selling <= MRP price bounds validation'],
      ['MAP-026', 'PG-PRD', 'BR-PRD-001', 'FLW-PRD-01', 'CODE-PRD-01', 'Product line creation and statutory HSN classification'],
      ['MAP-027', 'PG-DSG', 'BR-DSG-001', 'FLW-DSG-01', 'CODE-DSG-01', 'Artistic finish pattern registration under parent product'],
      ['MAP-028', 'PG-OFR', 'BR-OFR-001', 'FLW-OFR-01', 'CODE-OFR-01', 'Promotional campaign validity date boundary checks']
    ];

    for (const [mid, pg, rid, fid, cid, notes] of mapEntries) {
      await conn.query(`
        INSERT INTO brain_relationship_map (map_id, page_code, rule_id, flow_id, code_ref_id, notes)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE 
          rule_id = VALUES(rule_id),
          flow_id = VALUES(flow_id),
          code_ref_id = VALUES(code_ref_id),
          notes = VALUES(notes)
      `, [mid, pg, rid, fid, cid, notes]);
    }

    console.log('--- Successfully Seeded Steps, References, and Mapping Entries! ---');
  } catch (err) {
    console.error('Error seeding steps/map:', err);
    throw err;
  } finally {
    conn.release();
    process.exit(0);
  }
}

seedStepsCodeAndMap().catch(() => process.exit(1));
