const brainPool = require('../config/brainDb.cjs');

async function coverAllDeleteAndRemainingFlows() {
  const conn = await brainPool.getConnection();
  try {
    console.log('=== COVERING ALL DELETE FLOWS & TEST CASES ACROSS ALL MASTERS ===');
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');

    // 1. Rename existing flows to match exact UI terminology and insert missing Delete flows
    console.log('1. Standardizing Delete Flows & Adding Missing Delete Flows...');
    const flowUpdates = [
      // Rename to "Delete Dealer"
      {
        id: 'FLW-DLR-03', page: 'PG-DLR', name: 'Delete Dealer',
        trigger: 'User clicks Delete in Actions table column',
        desc: 'Prompts confirmation modal ("Delete Dealer? This action cannot be undone."). Upon confirmation, performs soft deletion setting delete_datetime = NOW(), safeguarding purchase inward history and AP ledgers.',
        ai: 'Soft-deletes dealer record setting delete_datetime = NOW() while guarding historical vendor inward batches and accounts payable ledgers.'
      },
      // Missing Delete Customer flow
      {
        id: 'FLW-CUS-03', page: 'PG-CUS', name: 'Delete Customer',
        trigger: 'User clicks Delete button on customer row',
        desc: 'Displays Delete Confirmation modal. Checks for open credit receivables or ledger balances, then executes soft deletion (delete_datetime = NOW()).',
        ai: 'Soft-deletes customer profile preserving sales bills, delivery challans, and customer advance records.'
      },
      // Missing Delete Product flow
      {
        id: 'FLW-PRD-03', page: 'PG-PRD', name: 'Delete Product',
        trigger: 'User clicks Delete button on product card/row',
        desc: 'Displays Delete Modal. Checks whether active designs or stock inward records reference this product line. Soft-deletes with delete_datetime = NOW().',
        ai: 'Soft-deletes product line category while guarding child design patterns and warehouse inventory stock.'
      },
      // Missing Delete Design Pattern flow
      {
        id: 'FLW-DSG-03', page: 'PG-DSG', name: 'Delete Design Pattern',
        trigger: 'User clicks Delete button on design pattern card/row',
        desc: 'Displays Delete Modal. Verifies warehouse stock on hand is zero before executing soft delete (delete_datetime = NOW()).',
        ai: 'Soft-deletes design finish pattern preserving past billing lines and swatch references.'
      },
      // Missing Delete Promotional Offer flow
      {
        id: 'FLW-OFR-03', page: 'PG-OFR', name: 'Delete Promotional Offer',
        trigger: 'Admin clicks Delete button on offer card',
        desc: 'Prompts Delete Modal ("Delete Offer? This action cannot be undone."). Removes campaign from active catalog display and soft-deletes record.',
        ai: 'Soft-deletes promotional campaign rule, deactivating discount incentives in customer catalog and checkout.'
      },
      // Rename Employee Delete
      {
        id: 'FLW-EMP-03', page: 'PG-EMP', name: 'Delete Employee',
        trigger: 'Admin clicks Delete in staff roster',
        desc: 'Displays confirmation modal. Validates target is not a Super Admin account. Soft-deletes employee record (delete_datetime = NOW()) and terminates active JWT sessions.',
        ai: 'Soft-deletes employee credentials and organizational assignment while guarding administrative Super Admin accounts.'
      },
      // Rename Role Delete
      {
        id: 'FLW-ROL-02', page: 'PG-ROL', name: 'Delete Role',
        trigger: 'Admin clicks Delete on custom role card',
        desc: 'Validates that role is not a protected system role (is_system = 0) and has no active assigned employees. Deactivates and soft-deletes role.',
        ai: 'Guards system default roles and deletes unassigned custom roles with cascading permission cleanup.'
      },
      // Rename Bank Delete
      {
        id: 'FLW-BNK-04', page: 'PG-BNK', name: 'Delete Bank Account',
        trigger: 'Admin clicks Delete on commercial bank row',
        desc: 'Prompts delete confirmation. Checks that account is not flagged is_default = 1. Sets is_active = 0, preserving bank reconciliation statements.',
        ai: 'Guards primary default merchant receipt account and soft-deactivates bank ledger.'
      },
      // Rename Payment Mode Delete
      {
        id: 'FLW-PAY-03', page: 'PG-PAY', name: 'Delete Payment Mode',
        trigger: 'Admin clicks Delete tender option',
        desc: 'Guards default CASH and UPI tender methods from removal. Sets is_active = 0 for custom tenders, preserving past POS bill payment lines.',
        ai: 'Guards default system cash tender and soft-deactivates custom checkout payment modes.'
      },
      // Rename Expense Category Delete
      {
        id: 'FLW-EXC-03', page: 'PG-EXC', name: 'Delete Expense Category',
        trigger: 'User clicks Delete on category row',
        desc: 'Guards historical indirect expense vouchers. Deactivates category by setting is_active = 0.',
        ai: 'Soft-deactivates expense classification head without breaking historical double-entry accounting ledgers.'
      },
      // Rename Size Delete
      {
        id: 'FLW-SIZ-03', page: 'PG-SIZ', name: 'Delete Size',
        trigger: 'User clicks Delete in dimensions table',
        desc: 'Prompts DeleteModal. Verifies no active warehouse stock inward items reference this dimension. Sets is_deleted = 1.',
        ai: 'Soft-deletes dimensional specification while guarding historical sales bills and inward batch lots.'
      }
    ];

    for (const f of flowUpdates) {
      await conn.query(`
        INSERT INTO flows (flow_id, flow_name, page_code, trigger_type, description, ai_description, status, approval_status)
        VALUES (?, ?, ?, ?, ?, ?, 'LIVE', 'PENDING_APPROVAL')
        ON DUPLICATE KEY UPDATE
          flow_name = VALUES(flow_name),
          page_code = VALUES(page_code),
          trigger_type = VALUES(trigger_type),
          description = VALUES(description),
          ai_description = VALUES(ai_description)
      `, [f.id, f.name, f.page, f.trigger, f.desc, f.ai]);
    }

    // 2. Add Flow Steps for Delete Flows & All Remaining Flows
    console.log('2. Upserting Flow Steps for All Delete & Remaining Flows...');
    const flowSteps = [
      // Dealer Delete Steps
      ['FST-DLR-10', 'FLW-DLR-03', 1, 'User clicks trash icon button in Actions column of dealer table', 0, null],
      ['FST-DLR-11', 'FLW-DLR-03', 2, 'UI renders confirmation modal: "Delete Dealer? This action cannot be undone."', 0, null],
      ['FST-DLR-12', 'FLW-DLR-03', 3, 'User clicks "Yes, Delete"; client dispatches DELETE /api/dealers/:uid', 0, null],
      ['FST-DLR-13', 'FLW-DLR-03', 4, 'Controller verifies dealer existence and checks if active stock inward batches reference this dealer', 1, 'If active unbilled stock exists, warn or block to protect audit trail'],
      ['FST-DLR-14', 'FLW-DLR-03', 5, 'Model executes soft delete: UPDATE dealer_master SET delete_datetime = NOW() WHERE uid = ?', 0, null],
      ['FST-DLR-15', 'FLW-DLR-03', 6, 'Return HTTP 204 / 200; UI closes modal and reloads paginated dealer list', 0, null],

      // Customer Delete Steps
      ['FST-CUS-06', 'FLW-CUS-03', 1, 'User clicks Delete button on customer profile in customer table', 0, null],
      ['FST-CUS-07', 'FLW-CUS-03', 2, 'UI renders Delete Confirmation modal displaying customer name', 0, null],
      ['FST-CUS-08', 'FLW-CUS-03', 3, 'Client calls DELETE /api/customers/:uid upon confirmation', 0, null],
      ['FST-CUS-09', 'FLW-CUS-03', 4, 'Backend checks for unsettled customer credit or pending advance balances', 1, 'If customer owes unsettled balance, reject deletion with HTTP 400'],
      ['FST-CUS-10', 'FLW-CUS-03', 5, 'Model executes soft deletion: UPDATE customer_master SET delete_datetime = NOW() WHERE uid = ?', 0, null],
      ['FST-CUS-11', 'FLW-CUS-03', 6, 'UI dismisses modal and refreshes active customer directory', 0, null],

      // Product Delete Steps
      ['FST-PRD-06', 'FLW-PRD-03', 1, 'User clicks Delete button on product category row', 0, null],
      ['FST-PRD-07', 'FLW-PRD-03', 2, 'UI opens confirmation dialog asking user to confirm deletion of product category', 0, null],
      ['FST-PRD-08', 'FLW-PRD-03', 3, 'Client dispatches DELETE /api/product-names/:uid', 0, null],
      ['FST-PRD-09', 'FLW-PRD-03', 4, 'Backend checks if child design patterns exist under this product_name_uid', 1, 'If active child designs exist, reject with HTTP 400: Cannot delete product with active designs'],
      ['FST-PRD-10', 'FLW-PRD-03', 5, 'Model executes soft delete: UPDATE product_name_master SET delete_datetime = NOW(), is_active = 0 WHERE uid = ?', 0, null],
      ['FST-PRD-11', 'FLW-PRD-03', 6, 'Return success message; UI refreshes product list', 0, null],

      // Design Delete Steps
      ['FST-DSG-06', 'FLW-DSG-03', 1, 'User clicks Delete button on design pattern card', 0, null],
      ['FST-DSG-07', 'FLW-DSG-03', 2, 'UI prompts Delete Confirmation modal', 0, null],
      ['FST-DSG-08', 'FLW-DSG-03', 3, 'Client dispatches DELETE /api/design-names/:uid', 0, null],
      ['FST-DSG-09', 'FLW-DSG-03', 4, 'Backend verifies whether current warehouse physical stock for this design is zero', 1, 'If stock on hand > 0, reject with HTTP 400: Cannot delete design with active stock on hand'],
      ['FST-DSG-10', 'FLW-DSG-03', 5, 'Model executes soft delete: UPDATE design_name_master SET delete_datetime = NOW(), is_active = 0 WHERE uid = ?', 0, null],
      ['FST-DSG-11', 'FLW-DSG-03', 6, 'Return success message; UI updates design list', 0, null],

      // Offer Delete Steps
      ['FST-OFR-06', 'FLW-OFR-03', 1, 'Admin clicks Delete button on promotional offer card', 0, null],
      ['FST-OFR-07', 'FLW-OFR-03', 2, 'UI displays confirmation dialog: "Delete Offer? This action cannot be undone."', 0, null],
      ['FST-OFR-08', 'FLW-OFR-03', 3, 'Client calls DELETE /api/offers/:uid', 0, null],
      ['FST-OFR-09', 'FLW-OFR-03', 4, 'Backend marks offer delete_datetime = NOW() and is_active = 0', 0, null],
      ['FST-OFR-10', 'FLW-OFR-03', 5, 'UI removes offer from active campaigns list and displays toast notification', 0, null]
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

    // 3. Test Cases for All Delete Flows & Remaining Flows
    console.log('3. Upserting Comprehensive Test Cases for Every Single Flow...');
    const testCases = [
      // --- Dealer Master ---
      ['TC-DLR-04', 'FLW-DLR-03', 'PG-DLR', 'Soft delete unreferenced dealer successfully', 'POSITIVE', 'User confirms deletion of newly registered dealer with no inward batches', 'Dealer marked with delete_datetime = NOW(); removed from active list'],
      ['TC-DLR-05', 'FLW-DLR-03', 'PG-DLR', 'Safeguard historical purchase orders during dealer soft deletion (BR-DLR-003)', 'EDGE_CASE', 'Dealer deleted who previously supplied goods in previous financial quarter', 'Dealer disappears from active picker but past inward bills and AP ledgers remain intact'],
      ['TC-DLR-06', 'FLW-DLR-02', 'PG-DLR', 'Update dealer contact details with valid inputs', 'POSITIVE', 'User edits dealer city from Mumbai to Thane with valid mobile', 'Dealer updated successfully with update_datetime recorded'],
      ['TC-DLR-07', 'FLW-DLR-02', 'PG-DLR', 'Reject duplicate dealer code collision during update', 'NEGATIVE', 'User attempts to update dealer_code to match another existing dealer code', 'HTTP 409 Conflict: Dealer code already in use'],

      // --- Customer Master ---
      ['TC-CUS-03', 'FLW-CUS-03', 'PG-CUS', 'Soft delete customer with zero outstanding balance', 'POSITIVE', 'User confirms deletion of customer with settled accounts', 'Customer marked with delete_datetime = NOW(); removed from active POS search'],
      ['TC-CUS-04', 'FLW-CUS-03', 'PG-CUS', 'Prevent deletion of customer with open credit balance (BR-CUS-002)', 'SECURITY', 'User attempts deletion of customer with unpaid credit invoices', 'HTTP 400 Bad Request: Customer has open receivables and cannot be deleted'],
      ['TC-CUS-05', 'FLW-CUS-02', 'PG-CUS', 'Update customer address and delivery area', 'POSITIVE', 'User edits customer delivery pincode and address', 'Customer record updated with update_datetime timestamp'],

      // --- Product Name Master ---
      ['TC-PRD-03', 'FLW-PRD-03', 'PG-PRD', 'Delete product category with no child designs', 'POSITIVE', 'User clicks Delete on empty product line category', 'Product soft-deleted with delete_datetime = NOW()'],
      ['TC-PRD-04', 'FLW-PRD-03', 'PG-PRD', 'Block deletion of product category containing active child designs (BR-PRD-002)', 'NEGATIVE', 'User attempts to delete product line while child designs are active', 'HTTP 400 Bad Request: Cannot delete product with active design patterns'],
      ['TC-PRD-05', 'FLW-PRD-02', 'PG-PRD', 'Update product line HSN code and description', 'POSITIVE', 'User edits HSN code from 392099 to 392090', 'Product updated successfully in product_name_master'],

      // --- Design Name Master ---
      ['TC-DSG-03', 'FLW-DSG-03', 'PG-DSG', 'Delete design pattern with zero warehouse stock', 'POSITIVE', 'User clicks Delete on design with 0 stock on hand', 'Design soft-deleted with delete_datetime = NOW()'],
      ['TC-DSG-04', 'FLW-DSG-03', 'PG-DSG', 'Block deletion of design pattern with positive inventory stock (BR-DSG-002)', 'SECURITY', 'User attempts to delete design having 25 sheets in stock', 'HTTP 400 Bad Request: Cannot delete design with active warehouse inventory'],
      ['TC-DSG-05', 'FLW-DSG-01', 'PG-DSG', 'Register new aesthetic design finish under parent product', 'POSITIVE', 'User selects PVC Charcoal Sheet and adds "Royal Statuario Marble"', 'Design registered with unique UUID and active status'],
      ['TC-DSG-06', 'FLW-DSG-02', 'PG-DSG', 'Update design color tone and swatch binder code', 'POSITIVE', 'User edits swatch code to WD-8042 and color palette to Marble White', 'Design finish updated successfully'],

      // --- Offers & Promotions Master ---
      ['TC-OFR-03', 'FLW-OFR-03', 'PG-OFR', 'Delete promotional campaign from catalog', 'POSITIVE', 'Admin clicks Delete on obsolete promotional offer', 'Offer soft-deleted; immediately unmounted from public customer catalog'],
      ['TC-OFR-04', 'FLW-OFR-02', 'PG-OFR', 'Toggle promotional campaign active/inactive switch', 'POSITIVE', 'Admin toggles is_active switch from 1 to 0', 'Offer paused; discount not applied at counter checkout'],

      // --- Employee Master ---
      ['TC-EMP-01', 'FLW-EMP-01', 'PG-EMP', 'Create new staff employee with unique code and mobile', 'POSITIVE', 'Admin enters code EMP005, mobile 9841123456, name "Karthik"', 'HTTP 201 Created and staff credentials initialized'],
      ['TC-EMP-02', 'FLW-EMP-01', 'PG-EMP', 'Reject duplicate employee code (BR-EMP-001)', 'NEGATIVE', 'Admin enters existing employee code EMP001', 'HTTP 409 Conflict: Employee code already exists'],
      ['TC-EMP-03', 'FLW-EMP-03', 'PG-EMP', 'Block deactivation of Super Admin employee account (BR-EMP-003)', 'SECURITY', 'User attempts to delete Super Admin staff record', 'HTTP 403 Forbidden: Super Admin account cannot be deleted'],
      ['TC-EMP-04', 'FLW-EMP-03', 'PG-EMP', 'Soft-delete regular staff employee account and revoke access', 'POSITIVE', 'Admin confirms deletion of resigned sales executive', 'Employee marked with delete_datetime = NOW(); login sessions invalidated'],
      ['TC-EMP-05', 'FLW-EMP-02', 'PG-EMP', 'Update staff role designation and branch city', 'POSITIVE', 'Admin promotes employee to "Senior Cashier"', 'Employee profile updated with update_datetime'],

      // --- Role Master ---
      ['TC-ROL-01', 'FLW-ROL-01', 'PG-ROL', 'Create custom organizational role with unique title', 'POSITIVE', 'Admin inputs role_name = "STORE_DISPATCHER"', 'HTTP 201 Created with is_system = 0'],
      ['TC-ROL-02', 'FLW-ROL-02', 'PG-ROL', 'Block deletion of system default roles (BR-ROL-002)', 'SECURITY', 'Admin attempts to delete SUPER_ADMIN role', 'HTTP 400 Bad Request: System role cannot be deleted'],
      ['TC-ROL-03', 'FLW-ROL-02', 'PG-ROL', 'Delete unassigned custom role successfully', 'POSITIVE', 'Admin deletes custom role with 0 assigned staff', 'Role deleted and removed from permission matrices'],

      // --- Screen Rights Master ---
      ['TC-SCR-01', 'FLW-SCR-01', 'PG-SCR', 'Toggle screen access and edit rights for specific role', 'POSITIVE', 'Admin grants CASHIER edit rights on billing screen', 'Permission updated in role_screen_permissions table'],
      ['TC-SCR-02', 'FLW-SCR-01', 'PG-SCR', 'Enforce Super Admin unrestricted full access invariant (BR-SCR-001)', 'SECURITY', 'Verify SUPER_ADMIN retains all permissions across all screens', 'All rights remain enabled with immutable access flag'],

      // --- Bank Master Edit & Listing ---
      ['TC-BNK-05', 'FLW-BNK-02', 'PG-BNK', 'Update bank branch locality and UPI VPA handle', 'POSITIVE', 'User edits branch name and sets UPI ID = "walldec@axis"', 'Bank details updated with updated_at timestamp'],

      // --- Payment Mode Master Edit & POS Listing ---
      ['TC-PAY-03', 'FLW-PAY-02', 'PG-PAY', 'Update custom payment mode tender title', 'POSITIVE', 'User edits mode_name to "Corporate Cheque Clearance"', 'Payment mode updated successfully'],
      ['TC-PAY-04', 'FLW-PAY-04', 'PG-PAY', 'Query active payment tenders for POS cashier checkout', 'POSITIVE', 'POS checkout queries active payment modes', 'Returns only records where is_active = 1'],

      // --- Expense Category Edit & Filter ---
      ['TC-EXC-04', 'FLW-EXC-02', 'PG-EXC', 'Update expense category title with unique string', 'POSITIVE', 'User edits category_name to "Warehouse Logistics & Freight"', 'Category name updated with updated_at timestamp'],
      ['TC-EXC-05', 'FLW-EXC-04', 'PG-EXC', 'Search and filter active expense categories', 'POSITIVE', 'User types "Logistics" into search input', 'Returns matched filtered category list'],

      // --- Size Master Edit & Listing ---
      ['TC-SIZ-05', 'FLW-SIZ-02', 'PG-SIZ', 'Update size dimensions and recompute total_sqft', 'POSITIVE', 'User updates width_ft to 4.00 and height_ft to 8.00', 'Size updated; total_sqft recalculated as 32.00'],
      ['TC-SIZ-06', 'FLW-SIZ-04', 'PG-SIZ', 'Filter active sizes excluding soft-deleted records', 'POSITIVE', 'User queries size catalog', 'Returns active records where is_deleted = false']
    ];

    for (const [id, fl, pg, title, type, scen, exp] of testCases) {
      await conn.query(`
        INSERT INTO flow_test_cases (test_id, flow_id, page_code, test_title, test_type, test_scenario, expected_result, approval_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING_APPROVAL')
        ON DUPLICATE KEY UPDATE
          flow_id = VALUES(flow_id),
          page_code = VALUES(page_code),
          test_title = VALUES(test_title),
          test_type = VALUES(test_type),
          test_scenario = VALUES(test_scenario),
          expected_result = VALUES(expected_result)
      `, [id, fl, pg, title, type, scen, exp]);
    }

    // 4. Code References for Delete Endpoints
    console.log('4. Upserting Code References for Delete Endpoints...');
    const codeRefs = [
      ['CODE-CUS-03', 'FLW-CUS-03', 'backend/controllers/customerController.cjs', 'remove', 'Node.js / Express'],
      ['CODE-PRD-03', 'FLW-PRD-03', 'backend/controllers/productNameController.cjs', 'remove', 'Node.js / Express'],
      ['CODE-DSG-03', 'FLW-DSG-03', 'backend/controllers/designNameController.cjs', 'remove', 'Node.js / Express'],
      ['CODE-OFR-03', 'FLW-OFR-03', 'backend/controllers/offerController.cjs', 'remove', 'Node.js / Express']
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

    // 5. Relationship Map Entries
    console.log('5. Upserting Relationship Map for Delete Flows...');
    const mapEntries = [
      ['MAP-029', 'PG-CUS', 'BR-CUS-002', 'FLW-CUS-03', 'CODE-CUS-03', 'Customer soft deletion guarding accounts receivable balances'],
      ['MAP-030', 'PG-PRD', 'BR-PRD-002', 'FLW-PRD-03', 'CODE-PRD-03', 'Product category soft deletion guarding active child designs'],
      ['MAP-031', 'PG-DSG', 'BR-DSG-002', 'FLW-DSG-03', 'CODE-DSG-03', 'Design finish soft deletion guarding current warehouse stock'],
      ['MAP-032', 'PG-OFR', 'BR-OFR-001', 'FLW-OFR-03', 'CODE-OFR-03', 'Promotional offer removal deactivating public catalog discount rules']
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

    // 6. Flow Permissions for Delete Flows
    console.log('6. Upserting Flow Permissions for Delete Flows...');
    const flowPerms = [
      ['FLW-DLR-03', 'SUPER_ADMIN', 'DELETE'],
      ['FLW-DLR-03', 'INVENTORY_HEAD', 'DELETE'],
      ['FLW-CUS-03', 'SUPER_ADMIN', 'DELETE'],
      ['FLW-PRD-03', 'SUPER_ADMIN', 'DELETE'],
      ['FLW-PRD-03', 'CATALOG_MANAGER', 'DELETE'],
      ['FLW-DSG-03', 'SUPER_ADMIN', 'DELETE'],
      ['FLW-DSG-03', 'CATALOG_MANAGER', 'DELETE'],
      ['FLW-OFR-03', 'SUPER_ADMIN', 'DELETE'],
      ['FLW-EMP-03', 'SUPER_ADMIN', 'DELETE'],
      ['FLW-ROL-02', 'SUPER_ADMIN', 'DELETE']
    ];

    for (const [fid, role, act] of flowPerms) {
      await conn.query(`
        INSERT INTO flow_permissions (flow_id, role_name, allowed_action)
        VALUES (?, ?, ?)
      `, [fid, role, act]);
    }

    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('=== COMPLETED: ALL DELETE FLOWS & TEST CASES FULLY COVERED ===');
  } catch (err) {
    console.error('Error covering delete flows:', err);
    throw err;
  } finally {
    conn.release();
    process.exit(0);
  }
}

coverAllDeleteAndRemainingFlows().catch(() => process.exit(1));
