const express = require('express');
const router = express.Router();
const brainController = require('../controllers/brainController.cjs');

router.get('/summary', brainController.getSummary);

// System Overall Product Architecture & Purpose
router.get('/overview', brainController.getSystemOverview);
router.put('/overview/purpose', brainController.updateSystemOverviewPurpose);
router.post('/overview/approve', brainController.approveSystemOverviewPurpose);
router.post('/overview/reject', brainController.rejectSystemOverviewPurpose);
router.get('/overview/logs', brainController.getSystemOverviewLogs);

// Primary Routes: Pages
router.get('/pages', brainController.listPages);
router.get('/pages/:page_code', brainController.getPageDetails);
router.put('/pages/:page_code/purpose', brainController.updatePagePurpose);
router.post('/pages/:page_code/approve', brainController.approvePagePurpose);
router.post('/pages/:page_code/reject', brainController.rejectPagePurpose);
router.get('/pages/:page_code/logs', brainController.getPageLogs);

// Page Fields: Purpose Management, Approvals & Logs
router.put('/fields/:field_id/purpose', brainController.updateFieldPurpose);
router.post('/fields/:field_id/approve', brainController.approveFieldPurpose);
router.post('/fields/:field_id/reject', brainController.rejectFieldPurpose);
router.get('/fields/:field_id/logs', brainController.getFieldLogs);

// Role Permissions (RBAC Matrix)
router.put('/permissions/:perm_id', brainController.updateRolePermission);

// Flow Specifications: Description Management, Approvals & Logs
router.put('/flows/:flow_id/description', brainController.updateFlowDescription);
router.post('/flows/:flow_id/approve', brainController.approveFlowDescription);
router.post('/flows/:flow_id/reject', brainController.rejectFlowDescription);
router.get('/flows/:flow_id/logs', brainController.getFlowLogs);

// Flow Test Cases: Scenario/Expected Result Management, Approvals & Logs
router.put('/test-cases/:test_id', brainController.updateTestCase);
router.post('/test-cases/:test_id/approve', brainController.approveTestCase);
router.post('/test-cases/:test_id/reject', brainController.rejectTestCase);
router.get('/test-cases/:test_id/logs', brainController.getTestCaseLogs);

// Bug Knowledge & Lifecycle Tracking
router.get('/bugs', brainController.listAllBugs);
router.get('/bugs/:bug_id/logs', brainController.getBugLogs);
router.post('/bugs/:bug_id/solve', brainController.solveBug);
router.post('/bugs/:bug_id/reopen', brainController.reopenBug);

// Solution Knowledge Base
router.get('/solutions', brainController.listSolutions);

// Aliases for backwards compatibility
router.get('/masters', brainController.listPages);
router.get('/masters/:page_code', brainController.getPageDetails);

router.get('/relationships', brainController.getGlobalRelationshipMap);

// Overall Progress Dashboard
router.get('/progress', brainController.getBrainProgress);

// Scope Guard & Code Indexing
router.get('/pages/:page_code/code-index', brainController.getPageCodeIndex);
router.post('/pages/:page_code/code-index/lock', brainController.lockPageCodeIndex);
router.get('/pages/:page_code/code-index/drift-check', brainController.checkPageDrift);

// 17-Category Real Code Scenarios
router.get('/pages/:page_code/scenarios', brainController.getPageScenarios);

// Human-In-The-Loop Decision Queue (A/B/C/D/E Batches)
router.get('/pages/:page_code/decisions', brainController.getPageDecisions);
router.post('/pages/:page_code/decisions', brainController.submitDecision);

// Scope Guard Parking Lot
router.get('/pages/:page_code/scope-log', brainController.getPageScopeLog);
router.post('/pages/:page_code/scope-log', brainController.addScopeLogItem);

module.exports = router;
