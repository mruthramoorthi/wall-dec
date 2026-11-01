const brainPool = require('../config/brainDb.cjs');

exports.getSummary = async (req, res, next) => {
  try {
    const [[modulesCount]] = await brainPool.query('SELECT COUNT(*) as count FROM business_modules');
    const [[pagesCount]] = await brainPool.query('SELECT COUNT(*) as count FROM pages');
    const [[fieldsCount]] = await brainPool.query('SELECT COUNT(*) as count FROM page_fields');
    const [[flowsCount]] = await brainPool.query('SELECT COUNT(*) as count FROM flows');
    const [[testCasesCount]] = await brainPool.query('SELECT COUNT(*) as count FROM flow_test_cases');
    const [[rulesCount]] = await brainPool.query('SELECT COUNT(*) as count FROM business_rules');
    const [[codeRefsCount]] = await brainPool.query('SELECT COUNT(*) as count FROM code_references');
    const [[bugsCount]] = await brainPool.query('SELECT COUNT(*) as count FROM bug_knowledge');

    res.json({
      ok: true,
      data: {
        modules: modulesCount.count,
        pages: pagesCount.count,
        pageFields: fieldsCount.count,
        flows: flowsCount.count,
        testCases: testCasesCount.count,
        rules: rulesCount.count,
        codeRefs: codeRefsCount.count,
        bugs: bugsCount.count
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.listPages = async (req, res, next) => {
  try {
    const { type } = req.query;
    let query = `
      SELECT p.*, bm.module_name
      FROM pages p
      LEFT JOIN business_modules bm ON p.module_id = bm.module_id
    `;
    const params = [];
    if (type) {
      query += ' WHERE p.page_type = ?';
      params.push(type.toUpperCase());
    }
    query += ' ORDER BY p.page_code ASC';

    const [rows] = await brainPool.query(query, params);
    res.json({ ok: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.getPageDetails = async (req, res, next) => {
  try {
    const { page_code } = req.params;

    const [[page]] = await brainPool.query(`
      SELECT p.*, bm.module_name, bm.business_purpose, COUNT(pl.log_id) as log_count
      FROM pages p
      LEFT JOIN business_modules bm ON p.module_id = bm.module_id
      LEFT JOIN page_logs pl ON p.page_code = pl.page_code
      WHERE p.page_code = ?
      GROUP BY p.page_code
    `, [page_code]);

    if (!page) {
      return res.status(404).json({ ok: false, error: 'Page not found in Brain DB' });
    }

    // 1. Page Fields with log count
    const [fields] = await brainPool.query(`
      SELECT pf.*, COUNT(pfl.log_id) as log_count
      FROM page_fields pf
      LEFT JOIN page_field_logs pfl ON pf.field_id = pfl.field_id
      WHERE pf.page_code = ?
      GROUP BY pf.field_id
      ORDER BY pf.field_id ASC
    `, [page_code]);

    // 2. Rules
    const [rules] = await brainPool.query(`
      SELECT * FROM business_rules
      WHERE page_code = ?
      ORDER BY rule_id ASC
    `, [page_code]);

    // 3. Relationships
    const [relationships] = await brainPool.query(`
      SELECT * FROM page_relationships
      WHERE from_page_code = ? OR to_page_code = ?
      ORDER BY relationship_id ASC
    `, [page_code, page_code]);

    // 4. Flows with steps, permissions, code references, test cases, and log count
    const [flows] = await brainPool.query(`
      SELECT f.*, COUNT(fl.log_id) as log_count
      FROM flows f
      LEFT JOIN flow_logs fl ON f.flow_id = fl.flow_id
      WHERE f.page_code = ?
      GROUP BY f.flow_id
      ORDER BY f.flow_id ASC
    `, [page_code]);

    for (const flow of flows) {
      const [steps] = await brainPool.query(`
        SELECT * FROM flow_steps
        WHERE flow_id = ?
        ORDER BY step_number ASC
      `, [flow.flow_id]);
      flow.steps = steps;

      const [permissions] = await brainPool.query(`
        SELECT role_name, allowed_action FROM flow_permissions
        WHERE flow_id = ?
      `, [flow.flow_id]);
      flow.permissions = permissions;

      const [codeRefs] = await brainPool.query(`
        SELECT * FROM code_references
        WHERE flow_id = ?
      `, [flow.flow_id]);
      flow.codeReferences = codeRefs;

      // Flow Test Cases with log count
      const [testCases] = await brainPool.query(`
        SELECT ftc.*, COUNT(ftcl.log_id) as log_count
        FROM flow_test_cases ftc
        LEFT JOIN flow_test_case_logs ftcl ON ftc.test_id = ftcl.test_id
        WHERE ftc.flow_id = ?
        GROUP BY ftc.test_id
        ORDER BY ftc.test_id ASC
      `, [flow.flow_id]);
      flow.testCases = testCases;
    }

    // 5. All Flow Test Cases for this Page
    const [allTestCases] = await brainPool.query(`
      SELECT ftc.*, f.flow_name, COUNT(ftcl.log_id) as log_count
      FROM flow_test_cases ftc
      JOIN flows f ON ftc.flow_id = f.flow_id
      LEFT JOIN flow_test_case_logs ftcl ON ftc.test_id = ftcl.test_id
      WHERE ftc.page_code = ?
      GROUP BY ftc.test_id
      ORDER BY ftc.flow_id ASC, ftc.test_id ASC
    `, [page_code]);

    // 6. Bug Knowledge for this Page (with Solution Knowledge & Log count)
    const [pageBugs] = await brainPool.query(`
      SELECT bk.*, ftc.test_title,
             sk.solution_name, sk.fix_pattern_code, sk.best_practices, sk.reusability_scope,
             COUNT(bl.log_id) as log_count
      FROM bug_knowledge bk
      LEFT JOIN flow_test_cases ftc ON bk.test_id = ftc.test_id
      LEFT JOIN solution_knowledge sk ON bk.solution_id = sk.solution_id
      LEFT JOIN bug_logs bl ON bk.bug_id = bl.bug_id
      WHERE bk.page_code = ?
      GROUP BY bk.bug_id
      ORDER BY bk.bug_id ASC
    `, [page_code]);

    // 7. Relationship Map
    const [mappingRows] = await brainPool.query(`
      SELECT brm.*, cr.module_path, cr.function_name, cr.tech_used
      FROM brain_relationship_map brm
      LEFT JOIN code_references cr ON brm.code_ref_id = cr.code_ref_id
      WHERE brm.page_code = ?
      ORDER BY brm.map_id ASC
    `, [page_code]);

    // 8. Role-Based Permissions (RBAC Matrix)
    const [permissions] = await brainPool.query(`
      SELECT *
      FROM page_role_permissions
      WHERE page_code = ?
      ORDER BY role_name ASC
    `, [page_code]);

    res.json({
      ok: true,
      data: {
        page,
        fields,
        rules,
        relationships,
        flows,
        testCases: allTestCases,
        bugs: pageBugs,
        mapping: mappingRows,
        permissions
      }
    });
  } catch (err) {
    next(err);
  }
};

// ================= PAGE FIELDS CONTROLLER =================

exports.updateFieldPurpose = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { field_id } = req.params;
    const {
      purpose,
      structural_behavior,
      format_pattern,
      character_rules,
      regex_pattern,
      example_value,
      is_computed,
      computation_formula,
      dependent_fields,
      updated_by = 'Developer / Business User'
    } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM page_fields WHERE field_id = ?', [field_id]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Field not found' });
    }

    if (existing.approval_status === 'APPROVED') {
      return res.status(403).json({
        ok: false,
        error: 'This field has been APPROVED and is locked in read-only manner. A higher authority must reject/reopen it first before it can be updated.'
      });
    }

    const trimmedPurpose = purpose !== undefined ? purpose.trim() : (existing.business_purpose || '');
    const finalStructuralBehavior = structural_behavior !== undefined ? structural_behavior.trim() : existing.structural_behavior;
    const finalFormatPattern = format_pattern !== undefined ? format_pattern.trim() : existing.format_pattern;
    const finalCharacterRules = character_rules !== undefined ? character_rules.trim() : existing.character_rules;
    const finalRegexPattern = regex_pattern !== undefined ? regex_pattern.trim() : existing.regex_pattern;
    const finalExampleValue = example_value !== undefined ? example_value.trim() : existing.example_value;
    const finalIsComputed = is_computed !== undefined ? (is_computed ? 1 : 0) : existing.is_computed;
    const finalFormula = computation_formula !== undefined ? (computation_formula ? computation_formula.trim() : null) : existing.computation_formula;
    const finalDependents = dependent_fields !== undefined ? (dependent_fields ? dependent_fields.trim() : null) : existing.dependent_fields;

    await conn.beginTransaction();

    await conn.query(`
      UPDATE page_fields
      SET business_purpose = ?,
          structural_behavior = ?,
          format_pattern = ?,
          character_rules = ?,
          regex_pattern = ?,
          example_value = ?,
          is_computed = ?,
          computation_formula = ?,
          dependent_fields = ?,
          approval_status = 'PENDING_APPROVAL',
          updated_by = ?,
          updated_at = NOW()
      WHERE field_id = ?
    `, [
      trimmedPurpose,
      finalStructuralBehavior,
      finalFormatPattern,
      finalCharacterRules,
      finalRegexPattern,
      finalExampleValue,
      finalIsComputed,
      finalFormula,
      finalDependents,
      updated_by,
      field_id
    ]);

    await conn.query(`
      INSERT INTO page_field_logs (field_id, page_code, action_type, previous_purpose, new_purpose, action_by, notes)
      VALUES (?, ?, 'UPDATED', ?, ?, ?, ?)
    `, [
      field_id,
      existing.page_code,
      existing.business_purpose,
      trimmedPurpose,
      updated_by,
      finalStructuralBehavior !== existing.structural_behavior
        ? 'Business purpose and structural behavior updated'
        : 'Purpose updated by human stakeholder'
    ]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT pf.*, COUNT(pfl.log_id) as log_count
      FROM page_fields pf
      LEFT JOIN page_field_logs pfl ON pf.field_id = pfl.field_id
      WHERE pf.field_id = ?
      GROUP BY pf.field_id
    `, [field_id]);

    res.json({ ok: true, message: 'Field purpose updated and submitted for approval', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.approveFieldPurpose = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { field_id } = req.params;
    const { approved_by = 'Higher Authority (Admin / Lead)', notes = 'Approved standard business reason' } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM page_fields WHERE field_id = ?', [field_id]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Field not found' });
    }

    await conn.beginTransaction();

    await conn.query(`
      UPDATE page_fields
      SET approval_status = 'APPROVED', approved_by = ?, approved_at = NOW()
      WHERE field_id = ?
    `, [approved_by, field_id]);

    await conn.query(`
      INSERT INTO page_field_logs (field_id, page_code, action_type, previous_purpose, new_purpose, action_by, notes)
      VALUES (?, ?, 'APPROVED', ?, ?, ?, ?)
    `, [field_id, existing.page_code, existing.business_purpose, existing.business_purpose, approved_by, notes]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT pf.*, COUNT(pfl.log_id) as log_count
      FROM page_fields pf
      LEFT JOIN page_field_logs pfl ON pf.field_id = pfl.field_id
      WHERE pf.field_id = ?
      GROUP BY pf.field_id
    `, [field_id]);

    res.json({ ok: true, message: 'Field purpose approved and locked in read-only manner', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.rejectFieldPurpose = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { field_id } = req.params;
    const { rejected_by = 'Higher Authority (Admin / Lead)', notes = 'Requires revision with clearer business justification' } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM page_fields WHERE field_id = ?', [field_id]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Field not found' });
    }

    await conn.beginTransaction();

    await conn.query(`
      UPDATE page_fields
      SET approval_status = 'REJECTED', approved_by = NULL, approved_at = NULL, updated_by = ?
      WHERE field_id = ?
    `, [rejected_by, field_id]);

    await conn.query(`
      INSERT INTO page_field_logs (field_id, page_code, action_type, previous_purpose, new_purpose, action_by, notes)
      VALUES (?, ?, 'REJECTED', ?, ?, ?, ?)
    `, [field_id, existing.page_code, existing.business_purpose, existing.business_purpose, rejected_by, notes]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT pf.*, COUNT(pfl.log_id) as log_count
      FROM page_fields pf
      LEFT JOIN page_field_logs pfl ON pf.field_id = pfl.field_id
      WHERE pf.field_id = ?
      GROUP BY pf.field_id
    `, [field_id]);

    res.json({ ok: true, message: 'Field purpose rejected. It is now unlocked and updatable again', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.getFieldLogs = async (req, res, next) => {
  try {
    const { field_id } = req.params;
    const [rows] = await brainPool.query(`
      SELECT * FROM page_field_logs
      WHERE field_id = ?
      ORDER BY created_at DESC, log_id DESC
    `, [field_id]);

    const [[field]] = await brainPool.query(`
      SELECT pf.*, p.page_name
      FROM page_fields pf
      LEFT JOIN pages p ON pf.page_code = p.page_code
      WHERE pf.field_id = ?
    `, [field_id]);

    res.json({ ok: true, data: { field, logs: rows } });
  } catch (err) {
    next(err);
  }
};

// ================= ROLE PERMISSIONS (RBAC) CONTROLLER =================

exports.updateRolePermission = async (req, res, next) => {
  try {
    const { perm_id } = req.params;
    const { can_view, can_create, can_update, can_delete, can_approve, field_restrictions, notes } = req.body;

    await brainPool.query(`
      UPDATE page_role_permissions
      SET can_view = COALESCE(?, can_view),
          can_create = COALESCE(?, can_create),
          can_update = COALESCE(?, can_update),
          can_delete = COALESCE(?, can_delete),
          can_approve = COALESCE(?, can_approve),
          field_restrictions = COALESCE(?, field_restrictions),
          notes = COALESCE(?, notes),
          updated_at = NOW()
      WHERE perm_id = ?
    `, [
      can_view !== undefined ? (can_view ? 1 : 0) : null,
      can_create !== undefined ? (can_create ? 1 : 0) : null,
      can_update !== undefined ? (can_update ? 1 : 0) : null,
      can_delete !== undefined ? (can_delete ? 1 : 0) : null,
      can_approve !== undefined ? (can_approve ? 1 : 0) : null,
      field_restrictions,
      notes,
      perm_id
    ]);

    const [[updated]] = await brainPool.query('SELECT * FROM page_role_permissions WHERE perm_id = ?', [perm_id]);
    res.json({ ok: true, message: 'Role permission updated successfully', data: updated });
  } catch (err) {
    next(err);
  }
};

// ================= FLOW TEST CASES CONTROLLER =================

exports.updateTestCase = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { test_id } = req.params;
    const { test_scenario, expected_result, updated_by = 'QA Engineer / Developer' } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM flow_test_cases WHERE test_id = ?', [test_id]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Test case not found' });
    }

    if (existing.approval_status === 'APPROVED') {
      return res.status(403).json({
        ok: false,
        error: 'This test case is APPROVED and locked in read-only manner. A higher authority must reject/reopen it first.'
      });
    }

    await conn.beginTransaction();

    await conn.query(`
      UPDATE flow_test_cases
      SET test_scenario = ?, expected_result = ?, approval_status = 'PENDING_APPROVAL', updated_by = ?, updated_at = NOW()
      WHERE test_id = ?
    `, [test_scenario, expected_result, updated_by, test_id]);

    await conn.query(`
      INSERT INTO flow_test_case_logs (test_id, flow_id, action_type, previous_text, new_text, action_by, notes)
      VALUES (?, ?, 'UPDATED', ?, ?, ?, 'Test case scenario/expected result updated')
    `, [test_id, existing.flow_id, existing.expected_result, expected_result, updated_by]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT ftc.*, COUNT(ftcl.log_id) as log_count
      FROM flow_test_cases ftc
      LEFT JOIN flow_test_case_logs ftcl ON ftc.test_id = ftcl.test_id
      WHERE ftc.test_id = ?
      GROUP BY ftc.test_id
    `, [test_id]);

    res.json({ ok: true, message: 'Test case updated and submitted for approval', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.approveTestCase = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { test_id } = req.params;
    const { approved_by = 'QA Lead / Test Authority', notes = 'Test case scenario verified and approved' } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM flow_test_cases WHERE test_id = ?', [test_id]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Test case not found' });
    }

    await conn.beginTransaction();

    await conn.query(`
      UPDATE flow_test_cases
      SET approval_status = 'APPROVED', approved_by = ?, approved_at = NOW()
      WHERE test_id = ?
    `, [approved_by, test_id]);

    await conn.query(`
      INSERT INTO flow_test_case_logs (test_id, flow_id, action_type, previous_text, new_text, action_by, notes)
      VALUES (?, ?, 'APPROVED', ?, ?, ?, ?)
    `, [test_id, existing.flow_id, existing.expected_result, existing.expected_result, approved_by, notes]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT ftc.*, COUNT(ftcl.log_id) as log_count
      FROM flow_test_cases ftc
      LEFT JOIN flow_test_case_logs ftcl ON ftc.test_id = ftcl.test_id
      WHERE ftc.test_id = ?
      GROUP BY ftc.test_id
    `, [test_id]);

    res.json({ ok: true, message: 'Test case approved and locked in read-only manner', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.rejectTestCase = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { test_id } = req.params;
    const { rejected_by = 'QA Lead / Test Authority', notes = 'Test case rejected for revision' } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM flow_test_cases WHERE test_id = ?', [test_id]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Test case not found' });
    }

    await conn.beginTransaction();

    await conn.query(`
      UPDATE flow_test_cases
      SET approval_status = 'REJECTED', approved_by = NULL, approved_at = NULL, updated_by = ?
      WHERE test_id = ?
    `, [rejected_by, test_id]);

    await conn.query(`
      INSERT INTO flow_test_case_logs (test_id, flow_id, action_type, previous_text, new_text, action_by, notes)
      VALUES (?, ?, 'REJECTED', ?, ?, ?, ?)
    `, [test_id, existing.flow_id, existing.expected_result, existing.expected_result, rejected_by, notes]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT ftc.*, COUNT(ftcl.log_id) as log_count
      FROM flow_test_cases ftc
      LEFT JOIN flow_test_case_logs ftcl ON ftc.test_id = ftcl.test_id
      WHERE ftc.test_id = ?
      GROUP BY ftc.test_id
    `, [test_id]);

    res.json({ ok: true, message: 'Test case rejected. It is now unlocked and updatable again', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.getTestCaseLogs = async (req, res, next) => {
  try {
    const { test_id } = req.params;
    const [rows] = await brainPool.query(`
      SELECT * FROM flow_test_case_logs
      WHERE test_id = ?
      ORDER BY created_at DESC, log_id DESC
    `, [test_id]);

    const [[testCase]] = await brainPool.query(`
      SELECT ftc.*, f.flow_name, p.page_name
      FROM flow_test_cases ftc
      LEFT JOIN flows f ON ftc.flow_id = f.flow_id
      LEFT JOIN pages p ON ftc.page_code = p.page_code
      WHERE ftc.test_id = ?
    `, [test_id]);

    res.json({ ok: true, data: { testCase, logs: rows } });
  } catch (err) {
    next(err);
  }
};

// ================= FLOW SPECIFICATIONS CONTROLLER =================

exports.updateFlowDescription = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { flow_id } = req.params;
    const { user_description, description, updated_by = 'Developer / Business User' } = req.body;
    const descToSave = user_description !== undefined ? user_description : description;

    if (!descToSave || !descToSave.trim()) {
      return res.status(400).json({ ok: false, error: 'User flow description cannot be empty when saving' });
    }

    const [[existing]] = await conn.query('SELECT * FROM flows WHERE flow_id = ?', [flow_id]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Flow not found' });
    }

    if (existing.approval_status === 'APPROVED') {
      return res.status(403).json({
        ok: false,
        error: 'This user flow description is APPROVED and locked in read-only manner. A higher authority must reject/reopen it first.'
      });
    }

    const trimmedDesc = descToSave.trim();

    await conn.beginTransaction();

    await conn.query(`
      UPDATE flows
      SET user_description = ?, approval_status = 'PENDING_APPROVAL', updated_by = ?, updated_at = NOW()
      WHERE flow_id = ?
    `, [trimmedDesc, updated_by, flow_id]);

    await conn.query(`
      INSERT INTO flow_logs (flow_id, page_code, action_type, previous_description, new_description, action_by, notes, created_at)
      VALUES (?, ?, 'UPDATED', ?, ?, ?, 'User flow description updated', NOW())
    `, [flow_id, existing.page_code, existing.user_description || '(Empty)', trimmedDesc, updated_by]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT f.*, COUNT(fl.log_id) as log_count
      FROM flows f
      LEFT JOIN flow_logs fl ON f.flow_id = fl.flow_id
      WHERE f.flow_id = ?
      GROUP BY f.flow_id
    `, [flow_id]);

    res.json({ ok: true, message: 'User flow description updated and submitted for approval', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.approveFlowDescription = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { flow_id } = req.params;
    const { approved_by = 'Super Admin / Lead', notes = 'User flow description verified and approved' } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM flows WHERE flow_id = ?', [flow_id]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Flow not found' });
    }

    if (!existing.user_description || !existing.user_description.trim()) {
      return res.status(400).json({ ok: false, error: 'Cannot approve an empty user flow description. Please define and save a description first.' });
    }

    await conn.beginTransaction();

    await conn.query(`
      UPDATE flows
      SET approval_status = 'APPROVED', approved_by = ?, approved_at = NOW(), updated_at = NOW()
      WHERE flow_id = ?
    `, [approved_by, flow_id]);

    await conn.query(`
      INSERT INTO flow_logs (flow_id, page_code, action_type, previous_description, new_description, action_by, notes, created_at)
      VALUES (?, ?, 'APPROVED', ?, ?, ?, ?, NOW())
    `, [flow_id, existing.page_code, existing.user_description, existing.user_description, approved_by, notes]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT f.*, COUNT(fl.log_id) as log_count
      FROM flows f
      LEFT JOIN flow_logs fl ON f.flow_id = fl.flow_id
      WHERE f.flow_id = ?
      GROUP BY f.flow_id
    `, [flow_id]);

    res.json({ ok: true, message: 'User flow description approved and locked in read-only manner', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.rejectFlowDescription = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { flow_id } = req.params;
    const { rejected_by = 'Super Admin / Lead', notes = 'User flow description rejected for revision' } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM flows WHERE flow_id = ?', [flow_id]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Flow not found' });
    }

    await conn.beginTransaction();

    await conn.query(`
      UPDATE flows
      SET approval_status = 'REJECTED', approved_by = NULL, approved_at = NULL, updated_at = NOW()
      WHERE flow_id = ?
    `, [flow_id]);

    await conn.query(`
      INSERT INTO flow_logs (flow_id, page_code, action_type, previous_description, new_description, action_by, notes, created_at)
      VALUES (?, ?, 'REJECTED', ?, ?, ?, ?, NOW())
    `, [flow_id, existing.page_code, existing.user_description || '(Empty)', existing.user_description || '(Empty)', rejected_by, notes]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT f.*, COUNT(fl.log_id) as log_count
      FROM flows f
      LEFT JOIN flow_logs fl ON f.flow_id = fl.flow_id
      WHERE f.flow_id = ?
      GROUP BY f.flow_id
    `, [flow_id]);

    res.json({ ok: true, message: 'User flow description rejected. It is now unlocked and updatable again', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.getFlowLogs = async (req, res, next) => {
  try {
    const { flow_id } = req.params;
    const [rows] = await brainPool.query(`
      SELECT * FROM flow_logs
      WHERE flow_id = ?
      ORDER BY created_at DESC, log_id DESC
    `, [flow_id]);

    const [[flow]] = await brainPool.query(`
      SELECT f.*, p.page_name
      FROM flows f
      LEFT JOIN pages p ON f.page_code = p.page_code
      WHERE f.flow_id = ?
    `, [flow_id]);

    res.json({ ok: true, data: { flow, logs: rows } });
  } catch (err) {
    next(err);
  }
};

exports.getGlobalRelationshipMap = async (req, res, next) => {
  try {
    const [rows] = await brainPool.query(`
      SELECT brm.*, p.page_name, p.page_type, br.rule_description, fl.flow_name, cr.module_path, cr.function_name
      FROM brain_relationship_map brm
      LEFT JOIN pages p ON brm.page_code = p.page_code
      LEFT JOIN business_rules br ON brm.rule_id = br.rule_id
      LEFT JOIN flows fl ON brm.flow_id = fl.flow_id
      LEFT JOIN code_references cr ON brm.code_ref_id = cr.code_ref_id
      ORDER BY brm.page_code ASC, brm.map_id ASC
    `);

    res.json({ ok: true, data: rows });
  } catch (err) {
    next(err);
  }
};

// ================= BUG KNOWLEDGE & LIFECYCLE CONTROLLER =================

exports.solveBug = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { bug_id } = req.params;
    const {
      solved_by = 'Lead QA Authority / Architect',
      resolution_notes = 'Verified defect fix and automated assertion pass.',
      solution_id = null
    } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM bug_knowledge WHERE bug_id = ?', [bug_id]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Bug record not found' });
    }

    await conn.beginTransaction();

    await conn.query(`
      UPDATE bug_knowledge
      SET status = 'SOLVED',
          solved_at = NOW(),
          solved_by = ?,
          resolution_notes = ?,
          solution_id = COALESCE(?, solution_id),
          updated_at = NOW()
      WHERE bug_id = ?
    `, [solved_by, resolution_notes, solution_id, bug_id]);

    await conn.query(`
      INSERT INTO bug_logs (bug_id, action_type, previous_status, new_status, action_by, notes, created_at)
      VALUES (?, 'SOLVED', ?, 'SOLVED', ?, ?, NOW())
    `, [bug_id, existing.status, solved_by, resolution_notes]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT bk.*, ftc.test_title,
             sk.solution_name, sk.fix_pattern_code, sk.best_practices, sk.reusability_scope,
             COUNT(bl.log_id) as log_count
      FROM bug_knowledge bk
      LEFT JOIN flow_test_cases ftc ON bk.test_id = ftc.test_id
      LEFT JOIN solution_knowledge sk ON bk.solution_id = sk.solution_id
      LEFT JOIN bug_logs bl ON bk.bug_id = bl.bug_id
      WHERE bk.bug_id = ?
      GROUP BY bk.bug_id
    `, [bug_id]);

    res.json({ ok: true, message: `Bug ${bug_id} marked as SOLVED`, data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.reopenBug = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { bug_id } = req.params;
    const {
      action_by = 'QA Lead / Authority',
      notes = 'Reopened for investigation / regression detected'
    } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM bug_knowledge WHERE bug_id = ?', [bug_id]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Bug record not found' });
    }

    await conn.beginTransaction();

    await conn.query(`
      UPDATE bug_knowledge
      SET status = 'UNSOLVED',
          solved_at = NULL,
          solved_by = NULL,
          updated_at = NOW()
      WHERE bug_id = ?
    `, [bug_id]);

    await conn.query(`
      INSERT INTO bug_logs (bug_id, action_type, previous_status, new_status, action_by, notes, created_at)
      VALUES (?, 'REOPENED', ?, 'UNSOLVED', ?, ?, NOW())
    `, [bug_id, existing.status, action_by, notes]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT bk.*, ftc.test_title,
             sk.solution_name, sk.fix_pattern_code, sk.best_practices, sk.reusability_scope,
             COUNT(bl.log_id) as log_count
      FROM bug_knowledge bk
      LEFT JOIN flow_test_cases ftc ON bk.test_id = ftc.test_id
      LEFT JOIN solution_knowledge sk ON bk.solution_id = sk.solution_id
      LEFT JOIN bug_logs bl ON bk.bug_id = bl.bug_id
      WHERE bk.bug_id = ?
      GROUP BY bk.bug_id
    `, [bug_id]);

    res.json({ ok: true, message: `Bug ${bug_id} reopened as UNSOLVED`, data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.getBugLogs = async (req, res, next) => {
  try {
    const { bug_id } = req.params;
    const [rows] = await brainPool.query(`
      SELECT * FROM bug_logs
      WHERE bug_id = ?
      ORDER BY created_at DESC, log_id DESC
    `, [bug_id]);

    const [[bug]] = await brainPool.query(`
      SELECT bk.*, ftc.test_title, p.page_name,
             sk.solution_name, sk.fix_pattern_code, sk.best_practices
      FROM bug_knowledge bk
      LEFT JOIN flow_test_cases ftc ON bk.test_id = ftc.test_id
      LEFT JOIN pages p ON bk.page_code = p.page_code
      LEFT JOIN solution_knowledge sk ON bk.solution_id = sk.solution_id
      WHERE bk.bug_id = ?
    `, [bug_id]);

    res.json({ ok: true, data: { bug, logs: rows } });
  } catch (err) {
    next(err);
  }
};

exports.listSolutions = async (req, res, next) => {
  try {
    const [rows] = await brainPool.query(`
      SELECT sk.*, COUNT(bk.bug_id) as linked_bugs_count
      FROM solution_knowledge sk
      LEFT JOIN bug_knowledge bk ON sk.solution_id = bk.solution_id
      GROUP BY sk.solution_id
      ORDER BY sk.solution_id ASC
    `);

    res.json({ ok: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.listAllBugs = async (req, res, next) => {
  try {
    const { status, page_code } = req.query;
    let query = `
      SELECT bk.*, p.page_name, ftc.test_title,
             sk.solution_name, sk.fix_pattern_code, sk.best_practices,
             COUNT(bl.log_id) as log_count
      FROM bug_knowledge bk
      LEFT JOIN pages p ON bk.page_code = p.page_code
      LEFT JOIN flow_test_cases ftc ON bk.test_id = ftc.test_id
      LEFT JOIN solution_knowledge sk ON bk.solution_id = sk.solution_id
      LEFT JOIN bug_logs bl ON bk.bug_id = bl.bug_id
    `;
    const params = [];
    const whereClauses = [];

    if (status) {
      whereClauses.push('bk.status = ?');
      params.push(status);
    }
    if (page_code) {
      whereClauses.push('bk.page_code = ?');
      params.push(page_code);
    }

    if (whereClauses.length > 0) {
      query += ` WHERE ${whereClauses.join(' AND ')}`;
    }

    query += `
      GROUP BY bk.bug_id
      ORDER BY bk.created_at DESC, bk.bug_id ASC
    `;

    const [rows] = await brainPool.query(query, params);
    res.json({ ok: true, data: rows });
  } catch (err) {
    next(err);
  }
};

// ================= PAGE PURPOSE / DESCRIPTION CONTROLLER =================

exports.updatePagePurpose = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { page_code } = req.params;
    const { user_purpose, purpose, updated_by = 'Developer / Business User' } = req.body;
    const purposeToSave = user_purpose !== undefined ? user_purpose : purpose;

    if (!purposeToSave || !purposeToSave.trim()) {
      return res.status(400).json({ ok: false, error: 'User page purpose/description cannot be empty when saving' });
    }

    const [[existing]] = await conn.query('SELECT * FROM pages WHERE page_code = ?', [page_code]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Page not found' });
    }

    if (existing.approval_status === 'APPROVED') {
      return res.status(403).json({
        ok: false,
        error: 'This page description is APPROVED and locked in read-only manner. A higher authority must reject/reopen it first.'
      });
    }

    const trimmedPurpose = purposeToSave.trim();

    await conn.beginTransaction();

    await conn.query(`
      UPDATE pages
      SET user_purpose = ?, approval_status = 'PENDING_APPROVAL', updated_by = ?, updated_at = NOW()
      WHERE page_code = ?
    `, [trimmedPurpose, updated_by, page_code]);

    await conn.query(`
      INSERT INTO page_logs (page_code, action_type, previous_purpose, new_purpose, action_by, notes, created_at)
      VALUES (?, 'UPDATED', ?, ?, ?, 'User page description updated', NOW())
    `, [page_code, existing.user_purpose || '(Empty)', trimmedPurpose, updated_by]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT p.*, bm.module_name, bm.business_purpose, COUNT(pl.log_id) as log_count
      FROM pages p
      LEFT JOIN business_modules bm ON p.module_id = bm.module_id
      LEFT JOIN page_logs pl ON p.page_code = pl.page_code
      WHERE p.page_code = ?
      GROUP BY p.page_code
    `, [page_code]);

    res.json({ ok: true, message: 'User page description updated and submitted for approval', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.approvePagePurpose = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { page_code } = req.params;
    const { approved_by = 'Super Admin / Lead', notes = 'Page business description verified and approved' } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM pages WHERE page_code = ?', [page_code]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Page not found' });
    }

    if (!existing.user_purpose || !existing.user_purpose.trim()) {
      return res.status(400).json({ ok: false, error: 'Cannot approve an empty user page description. Please define and save a description first.' });
    }

    await conn.beginTransaction();

    await conn.query(`
      UPDATE pages
      SET approval_status = 'APPROVED', approved_by = ?, approved_at = NOW(), updated_at = NOW()
      WHERE page_code = ?
    `, [approved_by, page_code]);

    await conn.query(`
      INSERT INTO page_logs (page_code, action_type, previous_purpose, new_purpose, action_by, notes, created_at)
      VALUES (?, 'APPROVED', ?, ?, ?, ?, NOW())
    `, [page_code, existing.user_purpose, existing.user_purpose, approved_by, notes]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT p.*, bm.module_name, bm.business_purpose, COUNT(pl.log_id) as log_count
      FROM pages p
      LEFT JOIN business_modules bm ON p.module_id = bm.module_id
      LEFT JOIN page_logs pl ON p.page_code = pl.page_code
      WHERE p.page_code = ?
      GROUP BY p.page_code
    `, [page_code]);

    res.json({ ok: true, message: 'Page description approved and locked in read-only manner', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.rejectPagePurpose = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { page_code } = req.params;
    const { rejected_by = 'Super Admin / Lead', notes = 'Page description rejected for revision' } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM pages WHERE page_code = ?', [page_code]);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Page not found' });
    }

    await conn.beginTransaction();

    await conn.query(`
      UPDATE pages
      SET approval_status = 'REJECTED', approved_by = NULL, approved_at = NULL, updated_at = NOW()
      WHERE page_code = ?
    `, [page_code]);

    await conn.query(`
      INSERT INTO page_logs (page_code, action_type, previous_purpose, new_purpose, action_by, notes, created_at)
      VALUES (?, 'REJECTED', ?, ?, ?, ?, NOW())
    `, [page_code, existing.user_purpose || '(Empty)', existing.user_purpose || '(Empty)', rejected_by, notes]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT p.*, bm.module_name, bm.business_purpose, COUNT(pl.log_id) as log_count
      FROM pages p
      LEFT JOIN business_modules bm ON p.module_id = bm.module_id
      LEFT JOIN page_logs pl ON p.page_code = pl.page_code
      WHERE p.page_code = ?
      GROUP BY p.page_code
    `, [page_code]);

    res.json({ ok: true, message: 'Page description rejected. It is now unlocked and updatable again', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.getPageLogs = async (req, res, next) => {
  try {
    const { page_code } = req.params;
    const [rows] = await brainPool.query(`
      SELECT * FROM page_logs
      WHERE page_code = ?
      ORDER BY created_at DESC, log_id DESC
    `, [page_code]);

    const [[page]] = await brainPool.query(`
      SELECT * FROM pages
      WHERE page_code = ?
    `, [page_code]);

    res.json({ ok: true, data: { page, logs: rows } });
  } catch (err) {
    next(err);
  }
};

// ==========================================
// SYSTEM OVERALL PRODUCT DESCRIPTION & HUMAN OPINION
// ==========================================
exports.getSystemOverview = async (req, res, next) => {
  try {
    const [[overview]] = await brainPool.query(`
      SELECT so.*, COUNT(sol.log_id) as log_count
      FROM system_overview so
      LEFT JOIN system_overview_logs sol ON so.id = sol.overview_id
      WHERE so.id = 1
      GROUP BY so.id
    `);

    if (!overview) {
      return res.json({
        ok: true,
        data: {
          id: 1,
          product_name: 'Wall-Dec ERP',
          ai_description: 'Wall-Dec is an enterprise ERP system purpose-built for the decorative wall surfaces industry. It centralizes and automates the complete operational lifecycle for selling wall decor materials (such as PVC wall panels, charcoal louvers, acrylic sheets, and decorative textures)—integrating showroom counter sales, real-time warehouse inventory and stock inwards, dealer and contractor customer management, automated WhatsApp order alerts, and double-entry financial accounting into a unified, secure platform.',
          user_description: null,
          approval_status: 'PENDING_APPROVAL',
          log_count: 0
        }
      });
    }

    res.json({ ok: true, data: overview });
  } catch (err) {
    next(err);
  }
};

exports.updateSystemOverviewPurpose = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { user_description, updated_by = 'Developer / Business User' } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM system_overview WHERE id = 1');
    if (existing && existing.approval_status === 'APPROVED') {
      return res.status(403).json({
        ok: false,
        error: 'The product overview description has been APPROVED and is locked in read-only manner. A higher authority must unlock/reject it first before it can be updated.'
      });
    }

    const trimmedDescription = user_description !== undefined ? user_description.trim() : (existing?.user_description || '');

    await conn.beginTransaction();

    await conn.query(`
      INSERT INTO system_overview (id, product_name, ai_description, user_description, approval_status, updated_by, updated_at)
      VALUES (
        1,
        'Wall-Dec ERP',
        'Wall-Dec is an enterprise ERP system purpose-built for the decorative wall surfaces industry. It centralizes and automates the complete operational lifecycle for selling wall decor materials (such as PVC wall panels, charcoal louvers, acrylic sheets, and decorative textures)—integrating showroom counter sales, real-time warehouse inventory and stock inwards, dealer and contractor customer management, automated WhatsApp order alerts, and double-entry financial accounting into a unified, secure platform.',
        ?,
        'PENDING_APPROVAL',
        ?,
        NOW()
      )
      ON DUPLICATE KEY UPDATE
        user_description = VALUES(user_description),
        approval_status = 'PENDING_APPROVAL',
        updated_by = VALUES(updated_by),
        updated_at = NOW()
    `, [trimmedDescription, updated_by]);

    await conn.query(`
      INSERT INTO system_overview_logs (overview_id, action_type, previous_description, new_description, action_by, notes)
      VALUES (1, 'UPDATE', ?, ?, ?, 'User/Business product perspective updated')
    `, [existing?.user_description || null, trimmedDescription, updated_by]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT so.*, COUNT(sol.log_id) as log_count
      FROM system_overview so
      LEFT JOIN system_overview_logs sol ON so.id = sol.overview_id
      WHERE so.id = 1
      GROUP BY so.id
    `);

    res.json({ ok: true, message: 'Overall product description updated and submitted for approval', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.approveSystemOverviewPurpose = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { approved_by = 'Super Admin / Lead', notes = 'Approved overall system purpose and business scope' } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM system_overview WHERE id = 1');
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'System overview not found' });
    }

    await conn.beginTransaction();

    await conn.query(`
      UPDATE system_overview
      SET approval_status = 'APPROVED', approved_by = ?, approved_at = NOW()
      WHERE id = 1
    `, [approved_by]);

    await conn.query(`
      INSERT INTO system_overview_logs (overview_id, action_type, previous_description, new_description, action_by, notes)
      VALUES (1, 'APPROVE', ?, ?, ?, ?)
    `, [existing.user_description, existing.user_description, approved_by, notes]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT so.*, COUNT(sol.log_id) as log_count
      FROM system_overview so
      LEFT JOIN system_overview_logs sol ON so.id = sol.overview_id
      WHERE so.id = 1
      GROUP BY so.id
    `);

    res.json({ ok: true, message: 'Overall product description approved and locked in read-only manner', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.rejectSystemOverviewPurpose = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    const { rejected_by = 'Super Admin / Lead', notes = 'Reopened for revision of business perspective' } = req.body;

    const [[existing]] = await conn.query('SELECT * FROM system_overview WHERE id = 1');
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'System overview not found' });
    }

    await conn.beginTransaction();

    await conn.query(`
      UPDATE system_overview
      SET approval_status = 'REJECTED', approved_by = NULL, approved_at = NULL
      WHERE id = 1
    `, [1]);

    await conn.query(`
      INSERT INTO system_overview_logs (overview_id, action_type, previous_description, new_description, action_by, notes)
      VALUES (1, 'REJECT', ?, ?, ?, ?)
    `, [existing.user_description, existing.user_description, rejected_by, notes]);

    await conn.commit();

    const [[updated]] = await conn.query(`
      SELECT so.*, COUNT(sol.log_id) as log_count
      FROM system_overview so
      LEFT JOIN system_overview_logs sol ON so.id = sol.overview_id
      WHERE so.id = 1
      GROUP BY so.id
    `);

    res.json({ ok: true, message: 'Overall product description rejected/unlocked and updatable again', data: updated });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.getSystemOverviewLogs = async (req, res, next) => {
  try {
    const [rows] = await brainPool.query(`
      SELECT * FROM system_overview_logs
      WHERE overview_id = 1
      ORDER BY created_at DESC, log_id DESC
    `);

    const [[overview]] = await brainPool.query(`
      SELECT * FROM system_overview
      WHERE id = 1
    `);

    res.json({ ok: true, data: { overview, logs: rows } });
  } catch (err) {
    next(err);
  }
};

// ============================================================================
// ENHANCEMENT: Scope Guard, Code Index, Scenario Matrix & Decision Queue
// ============================================================================
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const WORKSPACE_ROOT = path.resolve(__dirname, '../../');

exports.getPageCodeIndex = async (req, res, next) => {
  try {
    const { page_code } = req.params;
    const [[page]] = await brainPool.query('SELECT page_code, page_name, route_path, index_status, index_locked_at, total_files, total_lines, total_size_bytes FROM pages WHERE page_code = ?', [page_code]);
    if (!page) return res.status(404).json({ ok: false, message: 'Page not found' });

    const [files] = await brainPool.query(`
      SELECT * FROM brain_files
      WHERE page_code = ?
      ORDER BY file_type ASC, file_path ASC
    `, [page_code]);

    const [codeMap] = await brainPool.query(`
      SELECT m.*, f.file_path, f.file_name, f.file_hash as current_db_hash
      FROM brain_code_map m
      JOIN brain_files f ON m.file_id = f.file_id
      WHERE m.page_code = ?
      ORDER BY f.file_path ASC, m.start_line ASC
    `, [page_code]);

    const [schemaSnapshots] = await brainPool.query(`
      SELECT * FROM brain_schema_snapshot
      WHERE page_code = ?
      ORDER BY object_type ASC, object_name ASC
    `, [page_code]);

    res.json({
      ok: true,
      data: {
        page,
        files,
        codeMap,
        schemaSnapshots
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.lockPageCodeIndex = async (req, res, next) => {
  try {
    const { page_code } = req.params;
    await brainPool.query(`
      UPDATE pages SET
        index_status = 'LOCKED',
        index_locked_at = NOW()
      WHERE page_code = ?
    `, [page_code]);

    res.json({ ok: true, message: `Code Index for ${page_code} is now LOCKED.` });
  } catch (err) {
    next(err);
  }
};

exports.checkPageDrift = async (req, res, next) => {
  try {
    const { page_code } = req.params;
    const [files] = await brainPool.query('SELECT * FROM brain_files WHERE page_code = ?', [page_code]);
    
    const driftResults = [];
    let hasStale = false;

    for (const file of files) {
      const diskPath = path.join(WORKSPACE_ROOT, file.file_path);
      if (!fs.existsSync(diskPath)) {
        driftResults.push({
          file_id: file.file_id,
          file_path: file.file_path,
          status: 'MISSING_ON_DISK',
          stored_hash: file.file_hash
        });
        hasStale = true;
        continue;
      }

      const content = fs.readFileSync(diskPath, 'utf8');
      const diskHash = crypto.createHash('sha256').update(content).digest('hex');
      const lineCount = content.split('\n').length;
      const sizeBytes = Buffer.byteLength(content, 'utf8');

      if (diskHash !== file.file_hash) {
        hasStale = true;
        driftResults.push({
          file_id: file.file_id,
          file_path: file.file_path,
          status: 'STALE',
          stored_hash: file.file_hash,
          disk_hash: diskHash,
          stored_lines: file.line_count,
          disk_lines: lineCount,
          stored_size: file.size_bytes,
          disk_size: sizeBytes
        });
      }
    }

    if (hasStale) {
      await brainPool.query("UPDATE pages SET index_status = 'STALE' WHERE page_code = ?", [page_code]);
    }

    res.json({
      ok: true,
      hasDrift: hasStale,
      driftedFiles: driftResults
    });
  } catch (err) {
    next(err);
  }
};

exports.getPageScenarios = async (req, res, next) => {
  try {
    const { page_code } = req.params;
    const [scenarios] = await brainPool.query(`
      SELECT s.*, f.file_path, f.file_name
      FROM brain_scenarios s
      LEFT JOIN brain_files f ON s.evidence_file_id = f.file_id
      WHERE s.page_code = ?
      ORDER BY s.category ASC, s.scenario_no ASC
    `, [page_code]);

    res.json({ ok: true, data: scenarios });
  } catch (err) {
    next(err);
  }
};

exports.getPageDecisions = async (req, res, next) => {
  try {
    const { page_code } = req.params;
    const [decisions] = await brainPool.query(`
      SELECT d.*, s.scenario_text, s.category, s.risk, s.code_status
      FROM brain_decisions d
      LEFT JOIN brain_scenarios s ON d.scenario_id = s.scenario_id
      WHERE d.page_code = ?
      ORDER BY d.decided_at DESC
    `, [page_code]);

    res.json({ ok: true, data: decisions });
  } catch (err) {
    next(err);
  }
};

exports.submitDecision = async (req, res, next) => {
  const conn = await brainPool.getConnection();
  try {
    await conn.beginTransaction();
    const { page_code } = req.params;
    const { scenario_id, question_no, question_text, decision, notes, actor_name } = req.body;

    const [resInsert] = await conn.query(`
      INSERT INTO brain_decisions (page_code, scenario_id, question_no, question_text, decision, notes, decided_at)
      VALUES (?, ?, ?, ?, ?, ?, NOW())
    `, [page_code, scenario_id || null, question_no || 1, question_text || null, decision, notes || null]);

    const decisionMap = {
      'A': 'BUG_FIX_LATER',
      'B': 'FIX_NOW',
      'C': 'LEAVE_AS_IS',
      'D': 'INVESTIGATE',
      'E': 'OTHER'
    };

    if (scenario_id) {
      await conn.query(`
        UPDATE brain_scenarios SET
          user_decision = ?,
          verification = 'VERIFIED'
        WHERE scenario_id = ?
      `, [decisionMap[decision] || 'OTHER', scenario_id]);
    }

    // If marked as 'A' (Bug fix later), automatically register in bug_knowledge
    if (decision === 'A') {
      const bugId = `BUG-${Date.now().toString().slice(-6)}`;
      await conn.query(`
        INSERT INTO bug_knowledge (bug_id, page_code, title, root_cause, business_impact, severity, status, created_at)
        VALUES (?, ?, ?, ?, ?, 'HIGH', 'UNSOLVED', NOW())
      `, [
        bugId,
        page_code,
        `[Decision Question Q${question_no || ''}] ${question_text ? question_text.substring(0, 180) : 'Scenario Bug'}`,
        notes || 'Identified via Brain Page Analysis Decision Batch',
        'Logged via Brain Human-In-The-Loop Decision Queue'
      ]);
    }

    await conn.commit();
    res.json({ ok: true, message: `Decision ${decision} recorded successfully.` });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.getPageScopeLog = async (req, res, next) => {
  try {
    const { page_code } = req.params;
    const [logs] = await brainPool.query(`
      SELECT * FROM brain_scope_log
      WHERE page_code = ?
      ORDER BY created_at DESC
    `, [page_code]);

    res.json({ ok: true, data: logs });
  } catch (err) {
    next(err);
  }
};

exports.addScopeLogItem = async (req, res, next) => {
  try {
    const { page_code } = req.params;
    const { file_path, start_line, end_line, kind, reason, user_decision } = req.body;

    const [result] = await brainPool.query(`
      INSERT INTO brain_scope_log (page_code, file_path, start_line, end_line, kind, reason, user_decision, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
    `, [page_code, file_path, start_line || null, end_line || null, kind || 'OBSERVATION', reason, user_decision || 'PENDING']);

    res.json({ ok: true, message: 'Scope log entry created', scope_id: result.insertId });
  } catch (err) {
    next(err);
  }
};

exports.getBrainProgress = async (req, res, next) => {
  try {
    const [rows] = await brainPool.query('SELECT * FROM v_brain_page_progress ORDER BY page_code ASC');
    res.json({ ok: true, data: rows });
  } catch (err) {
    next(err);
  }
};




