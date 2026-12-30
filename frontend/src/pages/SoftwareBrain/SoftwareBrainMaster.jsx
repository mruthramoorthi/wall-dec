import { useState, useEffect } from 'react';
import {
  getBrainSummary,
  getBrainPages,
  getBrainPageDetails,
  getBrainRelationships,
  updatePagePurpose,
  approvePagePurpose,
  rejectPagePurpose,
  getPageLogs,
  updateFieldPurpose,
  approveFieldPurpose,
  rejectFieldPurpose,
  getFieldLogs,
  updateFlowDescription,
  approveFlowDescription,
  rejectFlowDescription,
  getFlowLogs,
  updateTestCase,
  approveTestCase,
  rejectTestCase,
  getTestCaseLogs,
  solveBug,
  reopenBug,
  getBugLogs,
  getSolutionKnowledge,
  updateRolePermission,
  getSystemOverview,
  updateSystemOverviewPurpose,
  approveSystemOverviewPurpose,
  rejectSystemOverviewPurpose,
  getSystemOverviewLogs,
  getPageCodeIndex,
  lockPageCodeIndex,
  checkPageDrift,
  getPageScenarios,
  getPageDecisions,
  submitDecision,
  getPageScopeLog,
  addScopeLogItem,
  getBrainProgress
} from '../../api/brain.js';
import TestingChatbotPanel from './TestingChatbotPanel.jsx';
import './SoftwareBrain.css';

export default function SoftwareBrainMaster() {
  const [showTestingBot, setShowTestingBot] = useState(false);
  const [summary, setSummary] = useState(null);
  const [pages, setPages] = useState([]);
  const [selectedPageCode, setSelectedPageCode] = useState('PG-BNK');
  const [details, setDetails] = useState(null);
  const [globalRelationships, setGlobalRelationships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('flows'); // 'fields' | 'flows' | 'rules' | 'mapping' | 'testcases' | 'bugs' | 'solutions' | 'permissions'
  const [expandedFlow, setExpandedFlow] = useState('');
  const [ruleFilter, setRuleFilter] = useState('ALL');
  const [pageTypeFilter, setPageTypeFilter] = useState('ALL');
  const [testCaseFilterFlow, setTestCaseFilterFlow] = useState('ALL');
  const [testCaseFilterStatus, setTestCaseFilterStatus] = useState('ALL');
  const [testCaseFilterType, setTestCaseFilterType] = useState('ALL');

  // Role Permissions (RBAC Matrix) State
  const [editedPermissions, setEditedPermissions] = useState({});
  const [savingPermId, setSavingPermId] = useState(null);

  // Page Purpose Editing & Approval State
  const [editedPagePurposes, setEditedPagePurposes] = useState({});
  const [savingPageCode, setSavingPageCode] = useState(null);
  const [actionPageCode, setActionPageCode] = useState(null);

  // Field Purpose & Structural Behavior Editing State
  const [editedPurposes, setEditedPurposes] = useState({});
  const [editedFieldStructures, setEditedFieldStructures] = useState({});
  const [expandedStructureFieldId, setExpandedStructureFieldId] = useState(null);
  const [savingFieldId, setSavingFieldId] = useState(null);
  const [actionFieldId, setActionFieldId] = useState(null);

  // Flow Description Editing & Approval State
  const [editedFlowDescriptions, setEditedFlowDescriptions] = useState({});
  const [savingFlowId, setSavingFlowId] = useState(null);
  const [actionFlowId, setActionFlowId] = useState(null);

  // Test Case Editing & Approval State
  const [editedTestCases, setEditedTestCases] = useState({});
  const [savingTestId, setSavingTestId] = useState(null);
  const [actionTestId, setActionTestId] = useState(null);

  // System Overall Product Overview State
  const [systemOverview, setSystemOverview] = useState(null);
  const [editedSystemDescription, setEditedSystemDescription] = useState(null);
  const [savingSystemOverview, setSavingSystemOverview] = useState(false);
  const [actionSystemOverview, setActionSystemOverview] = useState(false);

  // Authority Actor Name
  const [actorName, setActorName] = useState('Super Admin / Lead');
  const [toast, setToast] = useState(null);

  // Bug Lifecycle & Solution Knowledge State
  const [bugStatusFilter, setBugStatusFilter] = useState('ALL'); // 'ALL' | 'UNSOLVED' | 'SOLVED'
  const [actionBugId, setActionBugId] = useState(null);
  const [solutionsList, setSolutionsList] = useState([]);

  // Interconnected Navigation & Scroll-to-Focus Highlight State
  const [highlightedId, setHighlightedId] = useState(null);

  // Unified Logs Modal State (Supports Pages, Fields, Flows, Test Cases, and Bug Lifecycles)
  const [logModalTarget, setLogModalTarget] = useState(null);
  const [logData, setLogData] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Scope Guard, Code Index, Drift Check, Scenarios & Decision Queue State
  const [codeIndexData, setCodeIndexData] = useState(null);
  const [scenariosList, setScenariosList] = useState([]);
  const [decisionsList, setDecisionsList] = useState([]);
  const [scopeLogList, setScopeLogList] = useState([]);
  const [driftResult, setDriftResult] = useState(null);
  const [checkingDrift, setCheckingDrift] = useState(false);
  const [lockingIndex, setLockingIndex] = useState(false);
  const [selectedDecisionOption, setSelectedDecisionOption] = useState({});
  const [decisionNotes, setDecisionNotes] = useState({});
  const [submittingDecisionId, setSubmittingDecisionId] = useState(null);
  const [scenarioFilterCategory, setScenarioFilterCategory] = useState('ALL');
  const [scenarioFilterStatus, setScenarioFilterStatus] = useState('ALL');
  const [newScopeFile, setNewScopeFile] = useState('');
  const [newScopeReason, setNewScopeReason] = useState('');
  const [submittingScopeItem, setSubmittingScopeItem] = useState(false);

  useEffect(() => {
    async function loadInitial() {
      try {
        setLoading(true);
        const [sumRes, pagesRes, mapRes, solRes, sysRes] = await Promise.all([
          getBrainSummary(),
          getBrainPages(),
          getBrainRelationships(),
          getSolutionKnowledge(),
          getSystemOverview()
        ]);
        if (sumRes?.ok) setSummary(sumRes.data);
        if (pagesRes?.ok) {
          setPages(pagesRes.data);
          if (pagesRes.data.length > 0) {
            setSelectedPageCode(pagesRes.data[0].page_code);
          }
        }
        if (mapRes?.ok) setGlobalRelationships(mapRes.data);
        if (solRes?.ok) setSolutionsList(solRes.data || []);
        if (sysRes?.ok) setSystemOverview(sysRes.data);
      } catch (err) {
        console.error('Failed to load initial brain data', err);
      } finally {
        setLoading(false);
      }
    }
    loadInitial();
  }, []);

  const loadCurrentPageDetails = async (pageCode) => {
    try {
      const res = await getBrainPageDetails(pageCode);
      if (res?.ok) {
        setDetails(res.data);
        if (res.data.flows?.length > 0) {
          setExpandedFlow(res.data.flows[0].flow_id);
        }
        // Initialize editable purpose text and structural behavior for fields
        const initialText = {};
        const initialStruct = {};
        res.data.fields?.forEach(f => {
          initialText[f.field_id] = f.business_purpose || '';
          initialStruct[f.field_id] = {
            behavior: f.structural_behavior || '',
            format: f.format_pattern || '',
            rules: f.character_rules || '',
            regex: f.regex_pattern || '',
            example: f.example_value || '',
            is_computed: f.is_computed ? 1 : 0,
            computation_formula: f.computation_formula || '',
            dependent_fields: f.dependent_fields || ''
          };
        });
        setEditedPurposes(initialText);
        setEditedFieldStructures(initialStruct);

        // Initialize role permissions
        const initialPerms = {};
        res.data.permissions?.forEach(p => {
          initialPerms[p.perm_id] = { ...p };
        });
        setEditedPermissions(initialPerms);

        // Initialize editable page purpose
        if (res.data.page) {
          setEditedPagePurposes(prev => ({
            ...prev,
            [res.data.page.page_code]: res.data.page.user_purpose || ''
          }));
        }

        // Initialize editable test cases text
        const initialTests = {};
        res.data.flows?.forEach(flow => {
          flow.testCases?.forEach(tc => {
            initialTests[tc.test_id] = {
              scenario: tc.test_scenario || '',
              expected: tc.expected_result || ''
            };
          });
        });
        setEditedTestCases(initialTests);

        // Fetch Scope Lock, Code Index, Scenarios, and Decisions
        try {
          const [indexRes, scenRes, decRes, scopeRes] = await Promise.all([
            getPageCodeIndex(pageCode),
            getPageScenarios(pageCode),
            getPageDecisions(pageCode),
            getPageScopeLog(pageCode)
          ]);
          if (indexRes?.ok) setCodeIndexData(indexRes.data);
          if (scenRes?.ok) setScenariosList(scenRes.data || []);
          if (decRes?.ok) setDecisionsList(decRes.data || []);
          if (scopeRes?.ok) setScopeLogList(scopeRes.data || []);
        } catch (e) {
          console.warn('Code index / scenario load warning:', e);
        }
      }
    } catch (err) {
      console.error('Failed to load page details', err);
    }
  };

  const handleLockIndex = async () => {
    if (!selectedPageCode) return;
    setLockingIndex(true);
    try {
      const res = await lockPageCodeIndex(selectedPageCode);
      if (res?.ok) {
        showToast('success', res.message || 'Code Index LOCKED successfully.');
        await loadCurrentPageDetails(selectedPageCode);
      } else {
        showToast('error', res?.message || 'Failed to lock code index.');
      }
    } catch (e) {
      showToast('error', e.message || 'Error locking index');
    } finally {
      setLockingIndex(false);
    }
  };

  const handleCheckDrift = async () => {
    if (!selectedPageCode) return;
    setCheckingDrift(true);
    setDriftResult(null);
    try {
      const res = await checkPageDrift(selectedPageCode);
      if (res?.ok) {
        setDriftResult(res);
        if (res.hasDrift) {
          showToast('error', `Drift detected! ${res.driftedFiles.length} file(s) changed on disk.`);
        } else {
          showToast('success', 'Zero drift! All file hashes and lines perfectly match.');
        }
        await loadCurrentPageDetails(selectedPageCode);
      }
    } catch (e) {
      showToast('error', e.message || 'Error checking drift');
    } finally {
      setCheckingDrift(false);
    }
  };

  const handleSubmitDecision = async (scenarioId, questionNo, questionText) => {
    const selected = selectedDecisionOption[scenarioId || questionNo];
    if (!selected) {
      showToast('error', 'Please select an option (A, B, C, D, or E) first.');
      return;
    }
    setSubmittingDecisionId(scenarioId || questionNo);
    try {
      const res = await submitDecision(selectedPageCode, {
        scenario_id: scenarioId,
        question_no: questionNo,
        question_text: questionText,
        decision: selected,
        notes: decisionNotes[scenarioId || questionNo] || '',
        actor_name: actorName
      });
      if (res?.ok) {
        showToast('success', `Decision [${selected}] recorded successfully.`);
        await loadCurrentPageDetails(selectedPageCode);
      } else {
        showToast('error', res?.message || 'Failed to submit decision.');
      }
    } catch (e) {
      showToast('error', e.message || 'Error recording decision');
    } finally {
      setSubmittingDecisionId(null);
    }
  };

  const handleAddScopeItem = async (e) => {
    e.preventDefault();
    if (!newScopeFile.trim()) {
      showToast('error', 'File path is required');
      return;
    }
    setSubmittingScopeItem(true);
    try {
      const res = await addScopeLogItem(selectedPageCode, {
        file_path: newScopeFile.trim(),
        reason: newScopeReason.trim(),
        kind: 'OUTSIDE_INDEX_NEEDED',
        user_decision: 'PENDING'
      });
      if (res?.ok) {
        showToast('success', 'Logged into Scope Parking Lot for review.');
        setNewScopeFile('');
        setNewScopeReason('');
        await loadCurrentPageDetails(selectedPageCode);
      }
    } catch (e) {
      showToast('error', e.message || 'Error logging scope item');
    } finally {
      setSubmittingScopeItem(false);
    }
  };

  useEffect(() => {
    if (!selectedPageCode) return;
    loadCurrentPageDetails(selectedPageCode);
  }, [selectedPageCode]);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  };

  // Cross-Reference Navigation & Scroll-to-Focus Handler
  const navigateToEntity = ({ type, id, pageCode }) => {
    if (!id) return;

    // Switch page if entity belongs to a different module
    if (pageCode && pageCode !== selectedPageCode) {
      setSelectedPageCode(pageCode);
    }

    // Switch to target tab and reset filters to guarantee element visibility
    if (type === 'testcase') {
      setActiveTab('testcases');
      setTestCaseFilterFlow('ALL');
      setTestCaseFilterStatus('ALL');
      setTestCaseFilterType('ALL');
    } else if (type === 'bug') {
      setActiveTab('bugs');
      setBugStatusFilter('ALL');
    } else if (type === 'flow') {
      setActiveTab('flows');
      setExpandedFlow(id);
    } else if (type === 'solution') {
      setActiveTab('solutions');
    } else if (type === 'rule') {
      setActiveTab('rules');
      setRuleFilter('ALL');
    } else if (type === 'field') {
      setActiveTab('fields');
    }

    setHighlightedId(id);

    // Robust scroll-into-view: retry polling up to 30 attempts (2.4s) to ensure element is rendered in DOM
    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      const el = document.getElementById(`${type}-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        clearInterval(interval);
      } else if (attempts >= 30) {
        clearInterval(interval);
      }
    }, 80);

    // Remove pulse highlight after 4.5 seconds
    setTimeout(() => {
      setHighlightedId(prev => (prev === id ? null : prev));
    }, 4500);
  };

  // Helper to extract business rule IDs (e.g. BR-BNK-005) from textual descriptions
  const extractRuleIds = (text) => {
    if (!text) return [];
    const matches = text.match(/BR-[A-Z0-9]+-\d+/g);
    return matches ? Array.from(new Set(matches)) : [];
  };

  // ================= SYSTEM OVERVIEW HANDLERS =================

  const handleSaveSystemOverview = async () => {
    if (!systemOverview) return;
    const current = editedSystemDescription !== null
      ? editedSystemDescription
      : (systemOverview.user_description || '');

    if (!current?.trim()) {
      showToast('error', 'Overall product user opinion/description cannot be empty.');
      return;
    }
    try {
      setSavingSystemOverview(true);
      const res = await updateSystemOverviewPurpose({
        user_description: current.trim(),
        updated_by: actorName || 'Developer / Business User'
      });
      if (res?.ok) {
        showToast('success', 'Overall product description saved. Submitted for approval.');
        const refresh = await getSystemOverview();
        if (refresh?.ok) {
          setSystemOverview(refresh.data);
          setEditedSystemDescription(null);
        }
      } else {
        showToast('error', res?.error || 'Failed to update overall product description.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error updating product description.');
    } finally {
      setSavingSystemOverview(false);
    }
  };

  const handleApproveSystemOverview = async () => {
    if (!systemOverview) return;
    const current = editedSystemDescription !== null
      ? editedSystemDescription
      : (systemOverview.user_description || '');

    if (!current?.trim()) {
      showToast('error', 'Cannot approve an empty product description. Please enter and save your description first.');
      return;
    }

    try {
      setActionSystemOverview(true);
      if (editedSystemDescription !== null && editedSystemDescription.trim() !== (systemOverview.user_description || '').trim()) {
        await updateSystemOverviewPurpose({
          user_description: current.trim(),
          updated_by: actorName || 'Developer / Business User'
        });
      }

      const res = await approveSystemOverviewPurpose({
        approved_by: actorName || 'Super Admin / Lead',
        notes: 'Overall product business scope verified and approved'
      });
      if (res?.ok) {
        showToast('success', '✅ Approved: Overall product description is locked in read-only manner.');
        const refresh = await getSystemOverview();
        if (refresh?.ok) {
          setSystemOverview(refresh.data);
          setEditedSystemDescription(null);
        }
      } else {
        showToast('error', res?.error || 'Approval failed.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error approving product description.');
    } finally {
      setActionSystemOverview(false);
    }
  };

  const handleRejectSystemOverview = async () => {
    if (!systemOverview) return;
    try {
      setActionSystemOverview(true);
      const res = await rejectSystemOverviewPurpose({
        rejected_by: actorName || 'Super Admin / Lead',
        notes: 'Overall product description rejected for revision'
      });
      if (res?.ok) {
        showToast('success', '🔓 Unlocked: Overall product description unlocked for revision.');
        const refresh = await getSystemOverview();
        if (refresh?.ok) {
          setSystemOverview(refresh.data);
        }
      } else {
        showToast('error', res?.error || 'Rejection failed.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error unlocking product description.');
    } finally {
      setActionSystemOverview(false);
    }
  };

  const handleOpenSystemOverviewLogsModal = async () => {
    if (!systemOverview) return;
    setLogModalTarget({ type: 'SYSTEM', item: systemOverview });
    setLoadingLogs(true);
    try {
      const res = await getSystemOverviewLogs();
      if (res?.ok) {
        setLogData(res.data.logs || []);
      }
    } catch (err) {
      console.error('Failed to load system overview logs', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  // ================= PAGE PURPOSE HANDLERS =================

  const handleSavePagePurpose = async (page) => {
    const current = editedPagePurposes[page.page_code] !== undefined
      ? editedPagePurposes[page.page_code]
      : (page.user_purpose || '');

    if (!current?.trim()) {
      showToast('error', 'User page description cannot be empty.');
      return;
    }
    try {
      setSavingPageCode(page.page_code);
      const res = await updatePagePurpose(page.page_code, {
        user_purpose: current.trim(),
        updated_by: actorName || 'Developer / Business User'
      });
      if (res?.ok) {
        showToast('success', `Page ${page.page_code} user description saved. Submitted for approval.`);
        await loadCurrentPageDetails(page.page_code);
      } else {
        showToast('error', res?.error || 'Failed to update page description.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error updating page description.');
    } finally {
      setSavingPageCode(null);
    }
  };

  const handleApprovePagePurpose = async (page) => {
    const current = editedPagePurposes[page.page_code] !== undefined
      ? editedPagePurposes[page.page_code]
      : (page.user_purpose || '');

    if (!current?.trim()) {
      showToast('error', 'Cannot approve an empty user page description. Please define and save a description first.');
      return;
    }

    try {
      setActionPageCode(page.page_code);
      if (editedPagePurposes[page.page_code] !== undefined && editedPagePurposes[page.page_code].trim() !== (page.user_purpose || '').trim()) {
        await updatePagePurpose(page.page_code, {
          user_purpose: current.trim(),
          updated_by: actorName || 'Developer / Business User'
        });
      }

      const res = await approvePagePurpose(page.page_code, {
        approved_by: actorName || 'Super Admin / Lead',
        notes: 'User page description verified and approved'
      });
      if (res?.ok) {
        showToast('success', `✅ Approved: Page ${page.page_code} user description is locked in read-only manner.`);
        await loadCurrentPageDetails(page.page_code);
      } else {
        showToast('error', res?.error || 'Approval failed.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error approving page description.');
    } finally {
      setActionPageCode(null);
    }
  };

  const handleRejectPagePurpose = async (page) => {
    try {
      setActionPageCode(page.page_code);
      const res = await rejectPagePurpose(page.page_code, {
        rejected_by: actorName || 'Super Admin / Lead',
        notes: 'Page description rejected for revision'
      });
      if (res?.ok) {
        showToast('success', `🔓 Unlocked: Page ${page.page_code} description rejected and editable again.`);
        await loadCurrentPageDetails(page.page_code);
      } else {
        showToast('error', res?.error || 'Rejection failed.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error rejecting page description.');
    } finally {
      setActionPageCode(null);
    }
  };

  const handleOpenPageLogsModal = async (page) => {
    setLogModalTarget({ type: 'PAGE', item: page });
    setLoadingLogs(true);
    try {
      const res = await getPageLogs(page.page_code);
      if (res?.ok) {
        setLogData(res.data.logs || []);
      }
    } catch (err) {
      console.error('Failed to load page logs', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  // ================= FIELD REASONING HANDLERS =================

  const handleSavePurpose = async (field) => {
    const newPurpose = editedPurposes[field.field_id];
    if (!newPurpose || !newPurpose.trim()) {
      showToast('error', 'Please enter a valid business reason/purpose before saving.');
      return;
    }
    const struct = editedFieldStructures[field.field_id] || {};
    try {
      setSavingFieldId(field.field_id);
      const res = await updateFieldPurpose(field.field_id, {
        purpose: newPurpose.trim(),
        structural_behavior: struct.behavior !== undefined ? struct.behavior : (field.structural_behavior || ''),
        format_pattern: struct.format !== undefined ? struct.format : (field.format_pattern || ''),
        character_rules: struct.rules !== undefined ? struct.rules : (field.character_rules || ''),
        regex_pattern: struct.regex !== undefined ? struct.regex : (field.regex_pattern || ''),
        example_value: struct.example !== undefined ? struct.example : (field.example_value || ''),
        is_computed: struct.is_computed !== undefined ? struct.is_computed : (field.is_computed || 0),
        computation_formula: struct.computation_formula !== undefined ? struct.computation_formula : (field.computation_formula || ''),
        dependent_fields: struct.dependent_fields !== undefined ? struct.dependent_fields : (field.dependent_fields || ''),
        updated_by: actorName || 'System Developer'
      });
      if (res?.ok) {
        showToast('success', `Reason and structural behavior updated for ${field.field_name}. Submitted for approval.`);
        await loadCurrentPageDetails(selectedPageCode);
      } else {
        showToast('error', res?.error || 'Failed to update field reason.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error updating purpose.');
    } finally {
      setSavingFieldId(null);
    }
  };

  const handleApproveField = async (field) => {
    try {
      setActionFieldId(field.field_id);
      const res = await approveFieldPurpose(field.field_id, {
        approved_by: actorName || 'Higher Authority (Admin)',
        notes: 'Standardized and approved business rationale'
      });
      if (res?.ok) {
        showToast('success', `✅ Approved & locked: ${field.field_name} is now read-only.`);
        await loadCurrentPageDetails(selectedPageCode);
      } else {
        showToast('error', res?.error || 'Approval failed.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error approving field.');
    } finally {
      setActionFieldId(null);
    }
  };

  const handleRejectField = async (field) => {
    try {
      setActionFieldId(field.field_id);
      const res = await rejectFieldPurpose(field.field_id, {
        rejected_by: actorName || 'Higher Authority (Admin)',
        notes: 'Reopened for revision of business justification'
      });
      if (res?.ok) {
        showToast('success', `🔓 Unlocked: ${field.field_name} is now rejected & updatable again.`);
        await loadCurrentPageDetails(selectedPageCode);
      } else {
        showToast('error', res?.error || 'Rejection failed.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error rejecting field.');
    } finally {
      setActionFieldId(null);
    }
  };

  const handleSavePermission = async (perm) => {
    const current = editedPermissions[perm.perm_id] || perm;
    try {
      setSavingPermId(perm.perm_id);
      const res = await updateRolePermission(perm.perm_id, {
        can_view: current.can_view,
        can_create: current.can_create,
        can_update: current.can_update,
        can_delete: current.can_delete,
        can_approve: current.can_approve,
        field_restrictions: current.field_restrictions,
        notes: current.notes
      });
      if (res?.ok) {
        showToast('success', `Permissions updated for role ${perm.role_name}`);
        await loadCurrentPageDetails(selectedPageCode);
      } else {
        showToast('error', res?.error || 'Failed to update permission');
      }
    } catch (err) {
      showToast('error', err.message || 'Error updating permission');
    } finally {
      setSavingPermId(null);
    }
  };

  const handleOpenFieldLogsModal = async (field) => {
    setLogModalTarget({ type: 'FIELD', item: field });
    setLoadingLogs(true);
    try {
      const res = await getFieldLogs(field.field_id);
      if (res?.ok) {
        setLogData(res.data.logs || []);
      }
    } catch (err) {
      console.error('Failed to load field logs', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  // ================= FLOW SPECIFICATIONS HANDLERS =================

  const handleSaveFlowDescription = async (flow) => {
    const current = editedFlowDescriptions[flow.flow_id] !== undefined
      ? editedFlowDescriptions[flow.flow_id]
      : (flow.user_description || '');

    if (!current?.trim()) {
      showToast('error', 'User flow description cannot be empty.');
      return;
    }
    try {
      setSavingFlowId(flow.flow_id);
      const res = await updateFlowDescription(flow.flow_id, {
        user_description: current.trim(),
        updated_by: actorName || 'Developer / Business User'
      });
      if (res?.ok) {
        showToast('success', `Flow ${flow.flow_id} user description saved. Submitted for approval.`);
        await loadCurrentPageDetails(selectedPageCode);
      } else {
        showToast('error', res?.error || 'Failed to update flow description.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error updating flow description.');
    } finally {
      setSavingFlowId(null);
    }
  };

  const handleApproveFlowDescription = async (flow) => {
    const current = editedFlowDescriptions[flow.flow_id] !== undefined
      ? editedFlowDescriptions[flow.flow_id]
      : (flow.user_description || '');

    if (!current?.trim()) {
      showToast('error', 'Cannot approve an empty user flow description. Please define and save a description first.');
      return;
    }

    try {
      setActionFlowId(flow.flow_id);
      if (editedFlowDescriptions[flow.flow_id] !== undefined && editedFlowDescriptions[flow.flow_id].trim() !== (flow.user_description || '').trim()) {
        await updateFlowDescription(flow.flow_id, {
          user_description: current.trim(),
          updated_by: actorName || 'Developer / Business User'
        });
      }

      const res = await approveFlowDescription(flow.flow_id, {
        approved_by: actorName || 'Super Admin / Lead',
        notes: 'User flow description verified and approved'
      });
      if (res?.ok) {
        showToast('success', `✅ Approved: Flow ${flow.flow_id} user description is locked in read-only manner.`);
        await loadCurrentPageDetails(selectedPageCode);
      } else {
        showToast('error', res?.error || 'Approval failed.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error approving flow description.');
    } finally {
      setActionFlowId(null);
    }
  };

  const handleRejectFlowDescription = async (flow) => {
    try {
      setActionFlowId(flow.flow_id);
      const res = await rejectFlowDescription(flow.flow_id, {
        rejected_by: actorName || 'Super Admin / Lead',
        notes: 'Flow specification description rejected for revision'
      });
      if (res?.ok) {
        showToast('success', `🔓 Unlocked: Flow ${flow.flow_id} description rejected and editable again.`);
        await loadCurrentPageDetails(selectedPageCode);
      } else {
        showToast('error', res?.error || 'Rejection failed.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error rejecting flow description.');
    } finally {
      setActionFlowId(null);
    }
  };

  const handleOpenFlowLogsModal = async (flow) => {
    setLogModalTarget({ type: 'FLOW', item: flow });
    setLoadingLogs(true);
    try {
      const res = await getFlowLogs(flow.flow_id);
      if (res?.ok) {
        setLogData(res.data.logs || []);
      }
    } catch (err) {
      console.error('Failed to load flow logs', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  // ================= FLOW TEST CASES HANDLERS =================

  const handleSaveTestCase = async (tc) => {
    const current = editedTestCases[tc.test_id] || {};
    const scenario = current.scenario !== undefined ? current.scenario : tc.test_scenario;
    const expected = current.expected !== undefined ? current.expected : tc.expected_result;

    if (!expected?.trim()) {
      showToast('error', 'Expected result cannot be empty.');
      return;
    }
    try {
      setSavingTestId(tc.test_id);
      const res = await updateTestCase(tc.test_id, {
        test_scenario: scenario,
        expected_result: expected,
        updated_by: actorName || 'QA Engineer'
      });
      if (res?.ok) {
        showToast('success', `Test case ${tc.test_id} saved. Submitted for QA approval.`);
        await loadCurrentPageDetails(selectedPageCode);
      } else {
        showToast('error', res?.error || 'Failed to update test case.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error updating test case.');
    } finally {
      setSavingTestId(null);
    }
  };

  const handleApproveTestCase = async (tc) => {
    try {
      setActionTestId(tc.test_id);
      const res = await approveTestCase(tc.test_id, {
        approved_by: actorName || 'QA Authority (Lead)',
        notes: 'Test scenario and expected outcome verified and approved'
      });
      if (res?.ok) {
        showToast('success', `✅ Approved: Test case ${tc.test_id} is now locked in read-only manner.`);
        await loadCurrentPageDetails(selectedPageCode);
      } else {
        showToast('error', res?.error || 'Approval failed.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error approving test case.');
    } finally {
      setActionTestId(null);
    }
  };

  const handleRejectTestCase = async (tc) => {
    try {
      setActionTestId(tc.test_id);
      const res = await rejectTestCase(tc.test_id, {
        rejected_by: actorName || 'QA Authority (Lead)',
        notes: 'Test case rejected for revision'
      });
      if (res?.ok) {
        showToast('success', `🔓 Unlocked: Test case ${tc.test_id} is rejected and editable again.`);
        await loadCurrentPageDetails(selectedPageCode);
      } else {
        showToast('error', res?.error || 'Rejection failed.');
      }
    } catch (err) {
      showToast('error', err.message || 'Error rejecting test case.');
    } finally {
      setActionTestId(null);
    }
  };

  const handleOpenTestLogsModal = async (tc) => {
    setLogModalTarget({ type: 'TEST', item: tc });
    setLoadingLogs(true);
    try {
      const res = await getTestCaseLogs(tc.test_id);
      if (res?.ok) {
        setLogData(res.data.logs || []);
      }
    } catch (err) {
      console.error('Failed to load test case logs', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  // ================= BUG KNOWLEDGE LIFECYCLE HANDLERS =================

  const handleSolveBug = async (bug) => {
    try {
      setActionBugId(bug.bug_id);
      const res = await solveBug(bug.bug_id, {
        solved_by: actorName,
        resolution_notes: `Defect verified and resolved via standard solution pattern ${bug.solution_id || 'SOL-001'}. Positive test assertions pass.`,
        solution_id: bug.solution_id
      });
      if (res?.ok) {
        showToast('success', `✓ Bug ${bug.bug_id} verified and marked as SOLVED`);
        setDetails(prev => ({
          ...prev,
          bugs: (prev?.bugs || []).map(b => b.bug_id === bug.bug_id ? res.data : b)
        }));
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to mark bug as solved');
    } finally {
      setActionBugId(null);
    }
  };

  const handleReopenBug = async (bug) => {
    try {
      setActionBugId(bug.bug_id);
      const res = await reopenBug(bug.bug_id, {
        action_by: actorName,
        notes: `Reopened for investigation / regression detected by ${actorName}`
      });
      if (res?.ok) {
        showToast('info', `🔓 Bug ${bug.bug_id} reopened as UNSOLVED`);
        setDetails(prev => ({
          ...prev,
          bugs: (prev?.bugs || []).map(b => b.bug_id === bug.bug_id ? res.data : b)
        }));
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to reopen bug');
    } finally {
      setActionBugId(null);
    }
  };

  const handleOpenBugLogsModal = async (bug) => {
    setLogModalTarget({ type: 'BUG', item: bug });
    setLoadingLogs(true);
    try {
      const res = await getBugLogs(bug.bug_id);
      if (res?.ok) {
        setLogData(res.data.logs || []);
      }
    } catch (err) {
      console.error('Failed to load bug logs', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  const handlePageTypeFilterChange = (type) => {
    setPageTypeFilter(type);
    const newFiltered = pages.filter(p => type === 'ALL' || p.page_type === type);
    if (newFiltered.length > 0 && !newFiltered.some(p => p.page_code === selectedPageCode)) {
      setSelectedPageCode(newFiltered[0].page_code);
    }
  };

  const categoryCounts = {
    ALL: pages.length,
    MASTER: pages.filter(p => p.page_type === 'MASTER').length,
    TRANSACTION: pages.filter(p => p.page_type === 'TRANSACTION').length,
    REPORT: pages.filter(p => p.page_type === 'REPORT').length,
    SYSTEM: pages.filter(p => p.page_type === 'SYSTEM').length,
    PUBLIC: pages.filter(p => p.page_type === 'PUBLIC').length,
  };

  const filteredPages = pages.filter(p => {
    if (pageTypeFilter === 'ALL') return true;
    return p.page_type === pageTypeFilter;
  });

  const filteredRules = details?.rules?.filter(r => {
    if (ruleFilter === 'ALL') return true;
    return r.evidence_type === ruleFilter;
  }) || [];

  const filteredTestCases = (details?.testCases || []).filter(tc => {
    if (testCaseFilterFlow !== 'ALL' && tc.flow_id !== testCaseFilterFlow) return false;
    if (testCaseFilterStatus !== 'ALL' && tc.approval_status !== testCaseFilterStatus) return false;
    if (testCaseFilterType !== 'ALL' && tc.test_type !== testCaseFilterType) return false;
    return true;
  });

  const filteredBugs = (details?.bugs || []).filter(b => {
    if (bugStatusFilter === 'ALL') return true;
    return b.status === bugStatusFilter;
  });

  const solvedBugsCount = (details?.bugs || []).filter(b => b.status === 'SOLVED').length;
  const unsolvedBugsCount = (details?.bugs || []).filter(b => b.status === 'UNSOLVED').length;

  return (
    <div className="brain-page-wrapper">
      <div className="brain-container">
        
        {/* TOAST ALERT */}
        {toast && (
          <div style={{
            position: 'fixed',
            top: '20px',
            right: '24px',
            zIndex: 9999,
            backgroundColor: toast.type === 'error' ? '#ef4444' : '#10b981',
            color: '#fff',
            padding: '0.85rem 1.25rem',
            borderRadius: '10px',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
            fontSize: '0.9rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem'
          }}>
            <span>{toast.type === 'error' ? '⚠️' : '✓'}</span>
            <span>{toast.message}</span>
            <button
              onClick={() => setToast(null)}
              style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', marginLeft: '0.5rem', fontWeight: 800 }}
            >
              ✕
            </button>
          </div>
        )}

        {/* HEADER SECTION */}
        <div className="brain-header-section">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
              <span style={{
                background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                color: '#fff',
                padding: '0.35rem 0.75rem',
                borderRadius: '8px',
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                boxShadow: '0 2px 8px rgba(37, 99, 235, 0.25)'
              }}>
                Database: software_ai_brain
              </span>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                color: '#16a34a',
                fontSize: '0.82rem',
                fontWeight: 600
              }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#16a34a', display: 'inline-block' }}></span>
                Human Governance & Test Approval Active
              </span>
            </div>
            <h1 className="brain-title">
              Software AI Brain — System Architecture & Verified Test Flows
            </h1>
            <p className="brain-subtitle">
              Page fields carry human business purpose; flows carry verified QA test cases. Both feature authority approval locking, rejection reopening, and full historical audit logs.
            </p>
          </div>

          {/* Quick Metrics */}
          {summary && (
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {[
                { label: 'Modules', val: summary.modules, color: '#0284c7' },
                { label: 'Pages', val: summary.pages, color: '#6366f1' },
                { label: 'Page Fields', val: summary.pageFields, color: '#d97706' },
                { label: 'Flows', val: summary.flows, color: '#059669' },
                { label: 'Test Cases', val: summary.testCases, color: '#7c3aed' },
                { label: 'Rules', val: summary.rules, color: '#db2777' },
                { label: 'Bugs', val: summary.bugs || 0, color: '#dc2626' }
              ].map((m, idx) => (
                <div key={idx} className="brain-metric-card">
                  <div className="brain-metric-value" style={{ color: m.color }}>{m.val}</div>
                  <div className="brain-metric-label">{m.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* OVERALL PRODUCT ARCHITECTURE & SYSTEM PURPOSE DUAL CARD */}
        {systemOverview && (
          <div className="brain-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', border: '1px solid #bfdbfe' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              borderBottom: '1px solid var(--border-card, #e2e8f0)',
              paddingBottom: '0.75rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <span style={{
                  backgroundColor: '#3b82f6',
                  color: '#ffffff',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  padding: '0.2rem 0.6rem',
                  borderRadius: '6px',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase'
                }}>
                  Overall System Brain
                </span>
                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                  {systemOverview.product_name || 'Wall-Dec ERP System'} — Enterprise Scope & Purpose
                </h2>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted, #64748b)' }}>
                High-level operational overview & human-governed product ground truth
              </div>
            </div>

            {/* Description Panels Grid: AI-Generated vs User-Defined */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1rem' }}>
              {/* 1. AI-Inferred Technical Product Scope */}
              <div className="brain-ai-box">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span style={{ fontSize: '1.1rem' }}>🤖</span>
                    <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#4f46e5', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      AI Inferred Product Architecture (System POV)
                    </span>
                  </div>
                  <span style={{
                    fontSize: '0.68rem',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '4px',
                    backgroundColor: '#ede9fe',
                    color: '#4f46e5',
                    border: '1px solid #ddd6fe',
                    fontWeight: 700
                  }}>
                    AI Generated • Read-Only
                  </span>
                </div>
                <div className="brain-ai-inner" style={{ fontSize: '0.86rem', lineHeight: '1.55' }}>
                  {systemOverview.ai_description}
                </div>
              </div>

              {/* 2. User / Business Product Scope & Opinion */}
              <div className={`brain-user-box ${systemOverview.approval_status === 'APPROVED' ? 'approved' : systemOverview.approval_status === 'REJECTED' ? 'rejected' : ''}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span style={{ fontSize: '1.1rem' }}>👤</span>
                    <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      User / Business Product Opinion & Scope
                    </span>
                    <span className={systemOverview.approval_status === 'APPROVED' ? 'badge-approved-light' : systemOverview.approval_status === 'REJECTED' ? 'badge-rejected-light' : 'badge-pending-light'}>
                      {systemOverview.approval_status === 'APPROVED' ? '✓ APPROVED (LOCKED)' : systemOverview.approval_status === 'REJECTED' ? '✕ REJECTED (UNLOCKED)' : '⏳ PENDING APPROVAL'}
                    </span>
                  </div>

                  {/* Action Buttons: Strict Symbol-Alone Rule */}
                  <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                    {systemOverview.approval_status === 'APPROVED' ? (
                      <button
                        onClick={handleRejectSystemOverview}
                        disabled={actionSystemOverview}
                        title="Unlock / Reject Product Description (Allows editing & revision)"
                        className="btn-sym btn-sym-unlock"
                      >
                        🔓
                      </button>
                    ) : (
                      <>
                        {/* Save Button (Symbol Alone) */}
                        <button
                          onClick={handleSaveSystemOverview}
                          disabled={savingSystemOverview}
                          title="Save Product Description (Submits for approval)"
                          className="btn-sym btn-sym-save"
                        >
                          {savingSystemOverview ? '⏳' : '💾'}
                        </button>

                        {/* Approve Button (Symbol Alone) */}
                        <button
                          onClick={handleApproveSystemOverview}
                          disabled={actionSystemOverview}
                          title="Approve Product Description (Locks in read-only manner)"
                          className="btn-sym btn-sym-approve"
                        >
                          ✓
                        </button>

                        {/* Reject Button (Symbol Alone) */}
                        <button
                          onClick={handleRejectSystemOverview}
                          disabled={actionSystemOverview}
                          title="Reject Product Description"
                          className="btn-sym btn-sym-reject"
                        >
                          ✕
                        </button>
                      </>
                    )}

                    {/* History Logs Button (Symbol Alone with Count) */}
                    <button
                      onClick={handleOpenSystemOverviewLogsModal}
                      title={`View Product Description History Logs (${systemOverview.log_count || 1} records)`}
                      className="btn-sym btn-sym-logs"
                    >
                      <span>📜</span>
                      <span style={{
                        fontSize: '0.7rem',
                        backgroundColor: '#2563eb',
                        color: '#ffffff',
                        padding: '0.1rem 0.35rem',
                        borderRadius: '10px',
                        fontWeight: 800
                      }}>
                        {systemOverview.log_count || 1}
                      </span>
                    </button>
                  </div>
                </div>

                {/* User Description Editor or Read-only Container */}
                {systemOverview.approval_status === 'APPROVED' ? (
                  <div className="brain-user-inner-approved">
                    <div style={{ fontSize: '0.86rem', lineHeight: '1.55' }}>
                      {systemOverview.user_description || '(No user product description defined)'}
                    </div>
                    {systemOverview.approved_by && (
                      <div style={{ fontSize: '0.74rem', color: '#166534', marginTop: '0.4rem', borderTop: '1px solid #bbf7d0', paddingTop: '0.35rem' }}>
                        Approved by: <strong>{systemOverview.approved_by}</strong> on {new Date(systemOverview.approved_at || Date.now()).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                ) : (
                  <textarea
                    rows={3}
                    value={editedSystemDescription !== null ? editedSystemDescription : (systemOverview.user_description || '')}
                    onChange={(e) => setEditedSystemDescription(e.target.value)}
                    placeholder="Define your business opinion or product scope (e.g., ERP specifically engineered for wall decorate products selling, inventory stock, customer management & accounts)..."
                    className="brain-textarea"
                    style={{ fontSize: '0.86rem', lineHeight: '1.5' }}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* ACTOR IDENTITY & TYPE FILTER BAR */}
        <div className="brain-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary, #475569)' }}>Active Reviewer / Approval Authority:</span>
            <input
              type="text"
              value={actorName}
              onChange={(e) => setActorName(e.target.value)}
              placeholder="e.g. Lead Architect / QA Authority"
              className="brain-input-light"
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              onClick={() => setShowTestingBot((prev) => !prev)}
              style={{
                padding: '0.35rem 0.85rem',
                borderRadius: '6px',
                border: showTestingBot ? '1px solid #059669' : '1px solid #1d4ed8',
                fontSize: '0.75rem',
                fontWeight: 800,
                cursor: 'pointer',
                backgroundColor: showTestingBot ? '#059669' : '#1d4ed8',
                color: '#ffffff',
                transition: 'all 0.15s ease'
              }}
            >
              {showTestingBot ? 'Hide AI Testing Bot' : 'AI Testing Bot (Admin)'}
            </button>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, #64748b)', fontWeight: 600 }}>Filter Category:</span>
            {['ALL', 'MASTER', 'TRANSACTION', 'REPORT', 'SYSTEM', 'PUBLIC'].map(type => (
              <button
                key={type}
                onClick={() => handlePageTypeFilterChange(type)}
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '6px',
                  border: pageTypeFilter === type ? '1px solid #2563eb' : '1px solid var(--border-card, #e2e8f0)',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: pageTypeFilter === type ? '#2563eb' : '#ffffff',
                  color: pageTypeFilter === type ? '#ffffff' : '#64748b',
                  transition: 'all 0.15s ease'
                }}
              >
                {type} <span style={{ opacity: 0.85, fontSize: '0.7rem', marginLeft: '0.2rem' }}>({categoryCounts[type] || 0})</span>
              </button>
            ))}
          </div>
        </div>

        {/* ADMIN VAPT AI TESTING CHATBOT PANEL */}
        {showTestingBot && (
          <TestingChatbotPanel
            pages={pages}
            selectedPageCode={selectedPageCode}
            onClose={() => setShowTestingBot(false)}
          />
        )}

        {/* PAGE SELECTOR PILLS */}
        <div className="brain-pills-row">
          {filteredPages.map(p => {
            const isSelected = p.page_code === selectedPageCode;
            return (
              <button
                key={p.page_code}
                onClick={() => setSelectedPageCode(p.page_code)}
                className={`brain-page-pill ${isSelected ? 'selected' : ''}`}
              >
                <span style={{
                  fontSize: '0.72rem',
                  padding: '0.2rem 0.5rem',
                  borderRadius: '6px',
                  backgroundColor: isSelected ? '#2563eb' : '#e2e8f0',
                  color: isSelected ? '#ffffff' : '#475569',
                  fontWeight: 800
                }}>
                  {p.page_code}
                </span>
                <span style={{ fontWeight: isSelected ? 700 : 500 }}>{p.page_name}</span>
                <span style={{
                  fontSize: '0.68rem',
                  padding: '0.15rem 0.4rem',
                  borderRadius: '4px',
                  backgroundColor: 'var(--bg-card-subtle, #f1f5f9)',
                  color: 'var(--text-muted, #64748b)',
                  border: '1px solid var(--border-card, #e2e8f0)'
                }}>
                  {p.page_type}
                </span>
              </button>
            );
          })}
        </div>

        {/* DETAILS CONTAINER */}
        {details && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.75rem' }}>
            
            {/* Top Overview Banner */}
            <div className="brain-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Top Row: Module metadata, Page Title, and Tabs Nav */}
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1.5rem',
                borderBottom: '1px solid var(--border-card, #e2e8f0)',
                paddingBottom: '1.25rem'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                    <span style={{ color: '#2563eb', fontWeight: 700, fontSize: '0.85rem' }}>MODULE: {details.page.module_name}</span>
                    <span style={{ color: '#cbd5e1' }}>•</span>
                    <span style={{ color: '#7c3aed', fontWeight: 600, fontSize: '0.85rem' }}>OWNER: {details.page.owner_module}</span>
                    <span style={{ color: '#cbd5e1' }}>•</span>
                    <span style={{ color: '#059669', fontWeight: 600, fontSize: '0.85rem' }}>ROUTE: {details.page.route_path}</span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                    {details.page.page_name} <span style={{ color: 'var(--text-muted, #64748b)', fontSize: '1.1rem', fontWeight: 400 }}>({details.page.page_code})</span>
                  </h2>
                </div>

                {/* Sub-Nav Pill Tabs */}
                <div className="brain-nav-tabs">
                  {[
                    { key: 'codeindex', label: `Scope & Code Index (${codeIndexData?.codeMap?.length || 0})` },
                    { key: 'scenarios', label: `17-Category Matrix (${scenariosList?.length || 0})` },
                    { key: 'decisions', label: `Decision Queue (${decisionsList?.length || 0})` },
                    { key: 'fields', label: `Page Fields & Reasoning (${details.fields?.length || 0})` },
                    { key: 'permissions', label: `Role Permissions (${details.permissions?.length || 0})` },
                    { key: 'testcases', label: `Flow Test Cases (${details.testCases?.length || 0})` },
                    { key: 'bugs', label: `Bug Knowledge (${details.bugs?.length || 0})` },
                    { key: 'solutions', label: `Solution Patterns (${solutionsList?.length || 0})` },
                    { key: 'flows', label: `Flow Specifications (${details.flows?.length || 0})` },
                    { key: 'rules', label: `Rules (${details.rules?.length || 0})` },
                    { key: 'mapping', label: `Trace Map (${details.mapping?.length || 0})` }
                  ].map(t => (
                    <button
                      key={t.key}
                      onClick={() => setActiveTab(t.key)}
                      className={`brain-tab-btn ${activeTab === t.key ? 'active' : ''}`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Description Panels Grid: AI-Generated vs User-Defined */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1rem' }}>
                {/* 1. AI-Inferred Technical Purpose */}
                <div className="brain-ai-box">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <span style={{ fontSize: '1.1rem' }}>🤖</span>
                      <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#4f46e5', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        AI Inferred Page Purpose (Technical POV)
                      </span>
                    </div>
                    <span style={{
                      fontSize: '0.68rem',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '4px',
                      backgroundColor: '#ede9fe',
                      color: '#4f46e5',
                      border: '1px solid #ddd6fe',
                      fontWeight: 700
                    }}>
                      AI Generated • Read-Only
                    </span>
                  </div>
                  <div className="brain-ai-inner">
                    {details.page.ai_purpose || details.page.purpose}
                  </div>
                </div>

                {/* 2. User / Human Defined Business Purpose */}
                <div className={`brain-user-box ${details.page.approval_status === 'APPROVED' ? 'approved' : details.page.approval_status === 'REJECTED' ? 'rejected' : ''}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <span style={{ fontSize: '1.1rem' }}>👤</span>
                      <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        User / Business Page Purpose
                      </span>
                      <span className={details.page.approval_status === 'APPROVED' ? 'badge-approved-light' : details.page.approval_status === 'REJECTED' ? 'badge-rejected-light' : 'badge-pending-light'}>
                        {details.page.approval_status === 'APPROVED' ? '✓ APPROVED (LOCKED)' : details.page.approval_status === 'REJECTED' ? '✕ REJECTED (UNLOCKED)' : '⏳ PENDING APPROVAL'}
                      </span>
                    </div>

                    {/* Action Buttons: Strict Symbol-Alone Rule */}
                    <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                      {details.page.approval_status === 'APPROVED' ? (
                        <button
                          onClick={() => handleRejectPagePurpose(details.page)}
                          disabled={actionPageCode === details.page.page_code}
                          title="Unlock / Reject Page Description (Allows editing & revision)"
                          className="btn-sym btn-sym-unlock"
                        >
                          🔓
                        </button>
                      ) : (
                        <>
                          {/* Save Button (Symbol Alone) */}
                          <button
                            onClick={() => handleSavePagePurpose(details.page)}
                            disabled={savingPageCode === details.page.page_code}
                            title="Save Page Description (Submits for approval)"
                            className="btn-sym btn-sym-save"
                          >
                            {savingPageCode === details.page.page_code ? '⏳' : '💾'}
                          </button>

                          {/* Approve Button (Symbol Alone) */}
                          <button
                            onClick={() => handleApprovePagePurpose(details.page)}
                            disabled={actionPageCode === details.page.page_code}
                            title="Approve Page Description (Locks in read-only manner)"
                            className="btn-sym btn-sym-approve"
                          >
                            ✓
                          </button>

                          {/* Reject Button (Symbol Alone) */}
                          <button
                            onClick={() => handleRejectPagePurpose(details.page)}
                            disabled={actionPageCode === details.page.page_code}
                            title="Reject Page Description"
                            className="btn-sym btn-sym-reject"
                          >
                            ✕
                          </button>
                        </>
                      )}

                      {/* History Logs Button (Symbol Alone with Count) */}
                      <button
                        onClick={() => handleOpenPageLogsModal(details.page)}
                        title={`View Page Description History Logs (${details.page.log_count || 1} records)`}
                        className="btn-sym btn-sym-logs"
                      >
                        <span>📜</span>
                        <span style={{
                          fontSize: '0.7rem',
                          backgroundColor: '#2563eb',
                          color: '#ffffff',
                          padding: '0.1rem 0.35rem',
                          borderRadius: '10px',
                          fontWeight: 800
                        }}>
                          {details.page.log_count || 1}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* User Description Editor or Read-only Container */}
                  {details.page.approval_status === 'APPROVED' ? (
                    <div className="brain-user-inner-approved">
                      <div>{details.page.user_purpose || '(No user description defined)'}</div>
                      {details.page.approved_by && (
                        <div style={{ fontSize: '0.74rem', color: '#166534', marginTop: '0.4rem', borderTop: '1px solid #bbf7d0', paddingTop: '0.35rem' }}>
                          Approved by: <strong>{details.page.approved_by}</strong> on {new Date(details.page.approved_at || Date.now()).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  ) : (
                    <textarea
                      rows={2}
                      value={editedPagePurposes[details.page.page_code] !== undefined ? editedPagePurposes[details.page.page_code] : (details.page.user_purpose || '')}
                      onChange={(e) => setEditedPagePurposes({ ...editedPagePurposes, [details.page.page_code]: e.target.value })}
                      placeholder="Define human business purpose / description for this page (starts empty)..."
                      className="brain-textarea-light"
                      style={{
                        borderColor: details.page.approval_status === 'REJECTED' ? '#fca5a5' : '#cbd5e1'
                      }}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* TAB CONTENT: CODE SCOPE & INDEX (SCOPE GUARD) */}
            {activeTab === 'codeindex' && (
              <div className="brain-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
                      <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                        Scope Guard & Code Index Boundary ({details.page?.page_name})
                      </h3>
                      <span className={
                        details.page?.index_status === 'LOCKED' ? 'badge-scope-core' :
                        details.page?.index_status === 'STALE' ? 'badge-status-broken' :
                        details.page?.index_status === 'BUILT_UNCONFIRMED' ? 'badge-scope-shared' : 'badge-scope-boundary'
                      }>
                        {details.page?.index_status === 'LOCKED' ? '🔒 LOCKED SCOPE' :
                         details.page?.index_status === 'STALE' ? '🚨 STALE / DRIFT DETECTED' :
                         details.page?.index_status === 'BUILT_UNCONFIRMED' ? '⚠️ BUILT (UNCONFIRMED)' : 'NOT BUILT'}
                      </span>
                    </div>
                    <p style={{ margin: '0.35rem 0 0 0', color: 'var(--text-muted, #64748b)', fontSize: '0.88rem' }}>
                      Defines the strict physical code boundary (files, functions, line ranges). Tracks SHA-256 file hashes to detect line drift before code modifications.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={handleCheckDrift}
                      disabled={checkingDrift}
                      className="brain-btn"
                      style={{
                        backgroundColor: '#f8fafc',
                        border: '1px solid #cbd5e1',
                        color: '#334155',
                        fontWeight: 700,
                        padding: '0.55rem 1rem',
                        borderRadius: '8px',
                        cursor: checkingDrift ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.4rem'
                      }}
                    >
                      {checkingDrift ? 'Verifying Hashes...' : '⚡ Verify Drift (Check Hashes)'}
                    </button>
                    {details.page?.index_status !== 'LOCKED' && (
                      <button
                        type="button"
                        onClick={handleLockIndex}
                        disabled={lockingIndex}
                        className="brain-btn"
                        style={{
                          backgroundColor: '#059669',
                          border: 'none',
                          color: '#ffffff',
                          fontWeight: 700,
                          padding: '0.55rem 1.1rem',
                          borderRadius: '8px',
                          cursor: lockingIndex ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem'
                        }}
                      >
                        {lockingIndex ? 'Locking...' : '🔒 Lock Scope Boundary'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Drift Alert Banner */}
                {driftResult?.hasDrift && (
                  <div className="drift-alert-banner">
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>🚨</span> Workspace Code Drift Detected!
                      </div>
                      <div style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>
                        {driftResult.driftedFiles.length} file(s) have been modified outside the index. Line numbers may have shifted.
                        {driftResult.driftedFiles.map((df, idx) => (
                          <div key={idx} style={{ marginTop: '0.2rem', fontFamily: 'monospace' }}>
                            • {df.file_path} ({df.status})
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Summary Metrics */}
                <div className="scope-card-grid">
                  <div className="scope-metric-box">
                    <span style={{ fontSize: '2rem' }}>📁</span>
                    <div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', fontWeight: 700 }}>MAPPED FILES</div>
                      <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                        {codeIndexData?.files?.length || details.page?.total_files || 0}
                      </div>
                    </div>
                  </div>
                  <div className="scope-metric-box">
                    <span style={{ fontSize: '2rem' }}>📝</span>
                    <div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', fontWeight: 700 }}>CODE LINES</div>
                      <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                        {details.page?.total_lines?.toLocaleString() || 0}
                      </div>
                    </div>
                  </div>
                  <div className="scope-metric-box">
                    <span style={{ fontSize: '2rem' }}>🎯</span>
                    <div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', fontWeight: 700 }}>SCOPE ITEMS</div>
                      <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                        {codeIndexData?.codeMap?.length || 0}
                      </div>
                    </div>
                  </div>
                  <div className="scope-metric-box">
                    <span style={{ fontSize: '2rem' }}>🗄️</span>
                    <div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', fontWeight: 700 }}>DB DEPENDENCIES</div>
                      <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                        {codeIndexData?.schemaSnapshots?.length || 0} Tables
                      </div>
                    </div>
                  </div>
                </div>

                {/* Mapped Files Table */}
                <div style={{ marginBottom: '2rem' }}>
                  <h4 style={{ margin: '0 0 0.85rem 0', fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                    1. Mapped Physical Files ({codeIndexData?.files?.length || 0})
                  </h4>
                  <div style={{ overflowX: 'auto', border: '1px solid var(--border-card, #e2e8f0)', borderRadius: '10px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: 'var(--bg-app, #f8fafc)', borderBottom: '1px solid var(--border-card, #e2e8f0)' }}>
                          <th style={{ padding: '0.75rem 1rem' }}>Scope Level</th>
                          <th style={{ padding: '0.75rem 1rem' }}>File Path</th>
                          <th style={{ padding: '0.75rem 1rem' }}>Type</th>
                          <th style={{ padding: '0.75rem 1rem' }}>Lines</th>
                          <th style={{ padding: '0.75rem 1rem' }}>Size</th>
                          <th style={{ padding: '0.75rem 1rem' }}>SHA-256 Hash</th>
                          <th style={{ padding: '0.75rem 1rem' }}>Shared With</th>
                        </tr>
                      </thead>
                      <tbody>
                        {codeIndexData?.files?.map((f, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid var(--border-card, #e2e8f0)' }}>
                            <td style={{ padding: '0.7rem 1rem' }}>
                              <span className={f.shared_with_pages ? 'badge-scope-shared' : 'badge-scope-core'}>
                                {f.shared_with_pages ? 'SHARED' : 'CORE'}
                              </span>
                            </td>
                            <td style={{ padding: '0.7rem 1rem', fontFamily: 'monospace', fontWeight: 600 }}>
                              {f.file_path}
                            </td>
                            <td style={{ padding: '0.7rem 1rem' }}>{f.file_type}</td>
                            <td style={{ padding: '0.7rem 1rem' }}>{f.line_count}</td>
                            <td style={{ padding: '0.7rem 1rem' }}>{(f.size_bytes / 1024).toFixed(1)} KB</td>
                            <td style={{ padding: '0.7rem 1rem', fontFamily: 'monospace', color: 'var(--text-muted, #64748b)' }}>
                              {f.file_hash ? `${f.file_hash.substring(0, 14)}...` : '-'}
                            </td>
                            <td style={{ padding: '0.7rem 1rem', color: 'var(--text-muted, #64748b)' }}>
                              {f.shared_with_pages || 'Page Exclusive'}
                            </td>
                          </tr>
                        ))}
                        {(!codeIndexData?.files || codeIndexData.files.length === 0) && (
                          <tr>
                            <td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted, #64748b)' }}>
                              No files mapped yet for this page. Run Phase 0 Index Build to populate.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Scope Map Table */}
                <div style={{ marginBottom: '2rem' }}>
                  <h4 style={{ margin: '0 0 0.85rem 0', fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                    2. Code Scope Boundary Items ({codeIndexData?.codeMap?.length || 0})
                  </h4>
                  <div style={{ overflowX: 'auto', border: '1px solid var(--border-card, #e2e8f0)', borderRadius: '10px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: 'var(--bg-app, #f8fafc)', borderBottom: '1px solid var(--border-card, #e2e8f0)' }}>
                          <th style={{ padding: '0.75rem 1rem' }}>Item Type</th>
                          <th style={{ padding: '0.75rem 1rem' }}>Item Name</th>
                          <th style={{ padding: '0.75rem 1rem' }}>Function / Component</th>
                          <th style={{ padding: '0.75rem 1rem' }}>File & Lines</th>
                          <th style={{ padding: '0.75rem 1rem' }}>Scope</th>
                          <th style={{ padding: '0.75rem 1rem' }}>Access Mode</th>
                        </tr>
                      </thead>
                      <tbody>
                        {codeIndexData?.codeMap?.map((item, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid var(--border-card, #e2e8f0)' }}>
                            <td style={{ padding: '0.7rem 1rem' }}>
                              <span style={{
                                padding: '0.2rem 0.5rem',
                                borderRadius: '4px',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                backgroundColor: '#f1f5f9',
                                color: '#334155'
                              }}>
                                {item.item_type}
                              </span>
                            </td>
                            <td style={{ padding: '0.7rem 1rem', fontWeight: 700, color: 'var(--text-heading, #0f172a)' }}>
                              {item.item_name}
                            </td>
                            <td style={{ padding: '0.7rem 1rem', fontFamily: 'monospace' }}>
                              {item.function_name || '-'}
                            </td>
                            <td style={{ padding: '0.7rem 1rem', fontFamily: 'monospace' }}>
                              <span style={{ color: '#2563eb' }}>{item.file_name}</span>: L{item.start_line}–L{item.end_line}
                            </td>
                            <td style={{ padding: '0.7rem 1rem' }}>
                              <span className={item.scope_level === 'CORE' ? 'badge-scope-core' : 'badge-scope-shared'}>
                                {item.scope_level}
                              </span>
                            </td>
                            <td style={{ padding: '0.7rem 1rem' }}>
                              <span style={{
                                color: item.access_mode === 'EDITABLE' ? '#059669' : '#475569',
                                fontWeight: 700
                              }}>
                                {item.access_mode}
                              </span>
                            </td>
                          </tr>
                        ))}
                        {(!codeIndexData?.codeMap || codeIndexData.codeMap.length === 0) && (
                          <tr>
                            <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted, #64748b)' }}>
                              No code items mapped yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Schema Snapshot */}
                <div>
                  <h4 style={{ margin: '0 0 0.85rem 0', fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                    3. Database Schema Dependency Signatures ({codeIndexData?.schemaSnapshots?.length || 0})
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '0.75rem' }}>
                    {codeIndexData?.schemaSnapshots?.map((s, idx) => (
                      <div key={idx} style={{
                        padding: '0.85rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-card, #e2e8f0)',
                        backgroundColor: 'var(--bg-app, #f8fafc)',
                        fontSize: '0.82rem'
                      }}>
                        <div style={{ fontWeight: 800, color: 'var(--text-heading, #0f172a)', marginBottom: '0.25rem' }}>
                          🗄️ {s.object_name} ({s.object_type})
                        </div>
                        <div style={{ color: 'var(--text-muted, #64748b)', fontSize: '0.78rem', wordBreak: 'break-all' }}>
                          {s.definition}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: 17-CATEGORY SCENARIOS MATRIX */}
            {activeTab === 'scenarios' && (
              <div className="brain-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                      17-Category Scenario Matrix ({details.page?.page_name})
                    </h3>
                    <p style={{ margin: '0.35rem 0 0 0', color: 'var(--text-muted, #64748b)', fontSize: '0.88rem' }}>
                      Tests actual code reality across 17 comprehensive categories: Create, Update, Delete blocks, Concurrency, Legacy/Null data, and Calculations.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <select
                      value={scenarioFilterStatus}
                      onChange={(e) => setScenarioFilterStatus(e.target.value)}
                      style={{ padding: '0.45rem 0.8rem', borderRadius: '8px', border: '1px solid var(--border-card, #cbd5e1)', fontSize: '0.85rem' }}
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="WORKS">WORKS</option>
                      <option value="BROKEN">BROKEN</option>
                      <option value="NOT_HANDLED">NOT_HANDLED</option>
                      <option value="NO_PROVISION">NO_PROVISION</option>
                      <option value="BLOCKED_BY_DESIGN">BLOCKED_BY_DESIGN</option>
                      <option value="UNCLEAR">UNCLEAR</option>
                    </select>
                  </div>
                </div>

                {scenariosList.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-muted, #64748b)' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🧪</div>
                    <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>No 17-Category Scenarios Registered Yet</div>
                    <div style={{ fontSize: '0.88rem', marginTop: '0.4rem', maxWidth: '500px', margin: '0.4rem auto 0 auto' }}>
                      Scenarios are cataloged during Phase 2 analysis to test edge cases, concurrency, and validation rules against real code.
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1rem' }}>
                    {scenariosList
                      .filter(s => scenarioFilterStatus === 'ALL' || s.code_status === scenarioFilterStatus)
                      .map((sc, idx) => (
                        <div key={idx} style={{
                          padding: '1.1rem',
                          borderRadius: '12px',
                          border: '1px solid var(--border-card, #e2e8f0)',
                          backgroundColor: 'var(--bg-card, #ffffff)',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                            <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#2563eb' }}>
                              #{sc.scenario_no} • {sc.category}
                            </span>
                            <span className={
                              sc.code_status === 'WORKS' ? 'badge-status-works' :
                              sc.code_status === 'BROKEN' ? 'badge-status-broken' :
                              sc.code_status === 'NOT_HANDLED' ? 'badge-status-nothandled' :
                              sc.code_status === 'NO_PROVISION' ? 'badge-status-noprovision' : 'badge-scope-boundary'
                            }>
                              {sc.code_status}
                            </span>
                          </div>
                          <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-heading, #0f172a)', marginBottom: '0.4rem' }}>
                            {sc.scenario_text}
                          </div>
                          {sc.what_happens && (
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted, #64748b)', marginBottom: '0.4rem' }}>
                              <strong>Result:</strong> {sc.what_happens}
                            </div>
                          )}
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', display: 'flex', justifyContent: 'space-between', marginTop: '0.6rem' }}>
                            <span>Evidence: {sc.file_name || 'Code'}:{sc.evidence_line || '-'}</span>
                            <span style={{ fontWeight: 700, color: sc.risk === 'HIGH' ? '#dc2626' : sc.risk === 'MEDIUM' ? '#d97706' : '#16a34a' }}>
                              Risk: {sc.risk}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: DECISION QUEUE & SCOPE PARKING LOT */}
            {activeTab === 'decisions' && (
              <div className="brain-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                      Human Decision Queue & Scope Parking Lot ({details.page?.page_name})
                    </h3>
                    <p style={{ margin: '0.35rem 0 0 0', color: 'var(--text-muted, #64748b)', fontSize: '0.88rem' }}>
                      Structured decision questions (A: Bug Fix Later, B: Fix Now, C: Leave As Is, D: Investigate, E: Other) and Out-of-Scope boundary management.
                    </p>
                  </div>
                </div>

                {/* Scope Parking Lot Section */}
                <div style={{ marginBottom: '2.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                    <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                      🚧 Out-of-Scope Parking Lot ({scopeLogList.length})
                    </h4>
                  </div>
                  <div style={{ overflowX: 'auto', border: '1px solid var(--border-card, #e2e8f0)', borderRadius: '10px', marginBottom: '1rem' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: 'var(--bg-app, #f8fafc)', borderBottom: '1px solid var(--border-card, #e2e8f0)' }}>
                          <th style={{ padding: '0.75rem 1rem' }}>Kind</th>
                          <th style={{ padding: '0.75rem 1rem' }}>File & Lines</th>
                          <th style={{ padding: '0.75rem 1rem' }}>Reason / Context</th>
                          <th style={{ padding: '0.75rem 1rem' }}>Decision</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scopeLogList.map((log, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--border-card, #e2e8f0)' }}>
                            <td style={{ padding: '0.7rem 1rem' }}>
                              <span className="badge-scope-shared">{log.kind}</span>
                            </td>
                            <td style={{ padding: '0.7rem 1rem', fontFamily: 'monospace' }}>
                              {log.file_path} {log.start_line ? `(L${log.start_line}–L${log.end_line})` : ''}
                            </td>
                            <td style={{ padding: '0.7rem 1rem' }}>{log.reason}</td>
                            <td style={{ padding: '0.7rem 1rem' }}>
                              <span className={log.user_decision === 'PENDING' ? 'badge-pending-light' : 'badge-approved-light'}>
                                {log.user_decision}
                              </span>
                            </td>
                          </tr>
                        ))}
                        {scopeLogList.length === 0 && (
                          <tr>
                            <td colSpan={4} style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted, #64748b)' }}>
                              Zero boundary violations or out-of-scope issues logged.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Quick Add Scope Item Form */}
                  <form onSubmit={handleAddScopeItem} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="File path outside index (e.g. backend/helpers/tax.js)..."
                      value={newScopeFile}
                      onChange={(e) => setNewScopeFile(e.target.value)}
                      style={{ flex: '1 1 240px', padding: '0.55rem 0.8rem', borderRadius: '8px', border: '1px solid var(--border-card, #cbd5e1)', fontSize: '0.85rem' }}
                    />
                    <input
                      type="text"
                      placeholder="Reason needed or observation..."
                      value={newScopeReason}
                      onChange={(e) => setNewScopeReason(e.target.value)}
                      style={{ flex: '2 1 320px', padding: '0.55rem 0.8rem', borderRadius: '8px', border: '1px solid var(--border-card, #cbd5e1)', fontSize: '0.85rem' }}
                    />
                    <button
                      type="submit"
                      disabled={submittingScopeItem}
                      className="brain-btn"
                      style={{
                        backgroundColor: '#4f46e5',
                        border: 'none',
                        color: '#ffffff',
                        fontWeight: 700,
                        padding: '0.55rem 1rem',
                        borderRadius: '8px',
                        cursor: 'pointer'
                      }}
                    >
                      {submittingScopeItem ? 'Logging...' : '+ Log Observation'}
                    </button>
                  </form>
                </div>

                {/* Decisions List Section */}
                <div>
                  <h4 style={{ margin: '0 0 0.85rem 0', fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                    ❓ Decision Questions & Choices ({decisionsList.length})
                  </h4>
                  {decisionsList.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted, #64748b)' }}>
                      No unresolved decision questions pending for this page.
                    </div>
                  ) : (
                    decisionsList.map((dec, idx) => (
                      <div key={idx} className="decision-action-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                          <span style={{ fontWeight: 800, color: '#4f46e5', fontSize: '0.95rem' }}>
                            Q{dec.question_no}: {dec.question_text || dec.scenario_text}
                          </span>
                          <span className={dec.decision ? 'badge-approved-light' : 'badge-pending-light'}>
                            {dec.decision ? `Decision: [${dec.decision}]` : 'PENDING'}
                          </span>
                        </div>
                        {dec.notes && (
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted, #64748b)', marginBottom: '0.6rem' }}>
                            <strong>Context:</strong> {dec.notes}
                          </div>
                        )}
                        {!dec.decision && (
                          <div style={{ marginTop: '0.75rem' }}>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
                              {[
                                { key: 'A', label: 'A) Bug Fix Later' },
                                { key: 'B', label: 'B) Fix Now' },
                                { key: 'C', label: 'C) Leave As Is' },
                                { key: 'D', label: 'D) Investigate' },
                                { key: 'E', label: 'E) Other' }
                              ].map(opt => (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() => setSelectedDecisionOption({ ...selectedDecisionOption, [dec.decision_id]: opt.key })}
                                  className={`decision-option-btn ${selectedDecisionOption[dec.decision_id] === opt.key ? 'selected' : ''}`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <input
                                type="text"
                                placeholder="Add optional decision notes..."
                                value={decisionNotes[dec.decision_id] || ''}
                                onChange={(e) => setDecisionNotes({ ...decisionNotes, [dec.decision_id]: e.target.value })}
                                style={{ flex: 1, padding: '0.45rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-card, #cbd5e1)', fontSize: '0.82rem' }}
                              />
                              <button
                                type="button"
                                onClick={() => handleSubmitDecision(dec.scenario_id, dec.question_no, dec.question_text)}
                                disabled={submittingDecisionId === dec.decision_id}
                                style={{
                                  backgroundColor: '#059669',
                                  color: '#fff',
                                  border: 'none',
                                  padding: '0.45rem 1rem',
                                  borderRadius: '6px',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                Submit Decision
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: PAGE FIELDS & BUSINESS REASONING */}
            {activeTab === 'fields' && (
              <div className="brain-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                      Page Fields Dictionary, Intrinsic Standards & Business Reasoning ({details.page?.page_name})
                    </h3>
                    <p style={{ margin: '0.35rem 0 0 0', color: 'var(--text-muted, #64748b)', fontSize: '0.88rem' }}>
                      Maintains the intrinsic structural behavior (length, alphanumeric rules, format pattern like <code>XXXX0YYYYYY</code>, anatomical breakdown) alongside human business purpose. Once approved, fields lock in read-only manner.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <span className="badge-approved-light">
                      {details.fields?.filter(f => f.approval_status === 'APPROVED').length} / {details.fields?.length} Approved
                    </span>
                  </div>
                </div>

                {/* Structural Behavior Completeness Status Banner */}
                {(() => {
                  const missingCount = details.fields?.filter(f => !f.structural_behavior || !f.format_pattern).length || 0;
                  if (missingCount > 0) {
                    return (
                      <div style={{
                        backgroundColor: '#fffbeb',
                        border: '1px solid #fde68a',
                        borderRadius: '8px',
                        padding: '0.75rem 1rem',
                        marginBottom: '1rem',
                        color: '#92400e',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '1rem'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <span style={{ fontSize: '1.2rem' }}>⚠️</span>
                          <div style={{ fontSize: '0.85rem' }}>
                            <strong>{missingCount} Field{missingCount > 1 ? 's' : ''} Missing Intrinsic Structural Behavior:</strong> The AI Brain requires exact base structure standards (length, format pattern such as <code>XXXX0YYYYYY</code>, character rules, and anatomical breakdown) for each field.
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div style={{
                      backgroundColor: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      borderRadius: '8px',
                      padding: '0.65rem 1rem',
                      marginBottom: '1rem',
                      color: '#166534',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      fontSize: '0.85rem'
                    }}>
                      <span>📐</span>
                      <span>
                        <strong>Intrinsic Field Standards Active:</strong> All {details.fields?.length} fields maintain structural behavioral standards (length constraints, alphanumeric rules, format pattern like <code>XXXX0YYYYYY</code>, and component breakdown).
                      </span>
                    </div>
                  );
                })()}

                <div className="brain-table-container">
                  <table className="brain-table-light">
                    <thead>
                      <tr>
                        <th style={{ padding: '0.75rem 0.6rem', width: '100px' }}>Field Code</th>
                        <th style={{ padding: '0.75rem 0.6rem', width: '130px' }}>Field Name</th>
                        <th style={{ padding: '0.75rem 0.6rem', width: '80px' }}>Type</th>
                        <th style={{ padding: '0.75rem 0.6rem', minWidth: '380px' }}>Intrinsic Structural Behavior & Standard Specification</th>
                        <th style={{ padding: '0.75rem 0.6rem', minWidth: '300px' }}>Business Purpose / Reason (Human Ground Truth)</th>
                        <th style={{ padding: '0.75rem 0.6rem', width: '110px' }}>Status</th>
                        <th style={{ padding: '0.75rem 0.6rem', width: '150px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.fields?.map(f => {
                        const isApproved = f.approval_status === 'APPROVED';
                        const isPending = f.approval_status === 'PENDING_APPROVAL';
                        const isRejected = f.approval_status === 'REJECTED';
                        const isSaving = savingFieldId === f.field_id;
                        const isActioning = actionFieldId === f.field_id;
                        const currentEditedText = editedPurposes[f.field_id] ?? (f.business_purpose || '');
                        const structState = editedFieldStructures[f.field_id] || {
                          behavior: f.structural_behavior || '',
                          format: f.format_pattern || '',
                          rules: f.character_rules || '',
                          regex: f.regex_pattern || '',
                          example: f.example_value || ''
                        };
                        const isEditingStruct = expandedStructureFieldId === f.field_id && !isApproved;

                        return (
                          <tr
                            key={f.field_id}
                            id={`field-${f.field_id}`}
                            className={highlightedId === f.field_id ? 'brain-focused-card' : ''}
                          >
                            <td style={{ padding: '0.9rem 0.6rem' }}>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigateToEntity({ type: 'field', id: f.field_id, pageCode: details.page?.page_code });
                                }}
                                title={`Field ${f.field_id} (Click to focus)`}
                                className="brain-link-badge"
                                style={{
                                  padding: '0.15rem 0.45rem',
                                  color: '#2563eb',
                                  fontWeight: 700,
                                  fontFamily: 'monospace',
                                  backgroundColor: '#eff6ff',
                                  border: '1px solid #bfdbfe',
                                  cursor: 'pointer',
                                  fontSize: '0.76rem'
                                }}
                              >
                                🏷️ {f.field_id} ↗
                              </button>
                              <div style={{ marginTop: '0.3rem' }}>
                                {f.is_mandatory ? (
                                  <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '0.72rem', backgroundColor: '#fee2e2', padding: '1px 5px', borderRadius: '3px' }}>REQUIRED</span>
                                ) : (
                                  <span style={{ color: 'var(--text-muted, #64748b)', fontSize: '0.72rem', backgroundColor: 'var(--bg-card-subtle, #f1f5f9)', padding: '1px 5px', borderRadius: '3px' }}>OPTIONAL</span>
                                )}
                              </div>
                            </td>

                            <td style={{ padding: '0.9rem 0.6rem' }}>
                              <div style={{ fontWeight: 700, color: 'var(--text-heading, #0f172a)' }}>{f.field_name}</div>
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted, #64748b)', marginTop: '0.2rem' }}>
                                Source: {f.source_of_truth}
                              </div>
                            </td>

                            <td style={{ padding: '0.9rem 0.6rem' }}>
                              <span style={{ backgroundColor: 'var(--bg-card-subtle, #f1f5f9)', padding: '0.2rem 0.45rem', borderRadius: '4px', fontSize: '0.75rem', color: 'var(--text-secondary, #475569)', border: '1px solid var(--border-card, #e2e8f0)' }}>
                                {f.data_type}
                              </span>
                            </td>

                            {/* Intrinsic Structural Behavior & Standard Specification Column */}
                            <td style={{ padding: '0.75rem 0.6rem' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                {/* Format badge & character rules */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary, #475569)', fontWeight: 600 }}>Format:</span>
                                  <span style={{
                                    fontFamily: 'monospace',
                                    fontWeight: 700,
                                    color: '#1d4ed8',
                                    background: '#eff6ff',
                                    padding: '2px 7px',
                                    borderRadius: '4px',
                                    border: '1px solid #bfdbfe',
                                    fontSize: '0.8rem'
                                  }}>
                                    {structState.format || f.format_pattern || 'Not Defined'}
                                  </span>
                                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted, #64748b)' }}>
                                    ({structState.rules || f.character_rules || 'No length/type rules'})
                                  </span>
                                </div>

                                {f.is_computed === 1 && (
                                  <div style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.4rem',
                                    backgroundColor: '#fef3c7',
                                    border: '1px solid #fde68a',
                                    borderRadius: '4px',
                                    padding: '2px 7px',
                                    fontSize: '0.74rem',
                                    color: '#92400e',
                                    marginTop: '0.1rem'
                                  }}>
                                    <span>⚡</span>
                                    <span><strong>Computed:</strong> <code style={{ color: '#b45309', fontWeight: 700 }}>{structState.computation_formula || f.computation_formula}</code></span>
                                    {(structState.dependent_fields || f.dependent_fields) && (
                                      <span style={{ color: '#78350f' }}>(Inputs: {structState.dependent_fields || f.dependent_fields})</span>
                                    )}
                                  </div>
                                )}

                                {/* Structural Breakdown block */}
                                <div style={{
                                  backgroundColor: 'var(--bg-card-subtle, #f8fafc)',
                                  border: '1px solid var(--border-card, #e2e8f0)',
                                  borderRadius: '6px',
                                  padding: '0.5rem 0.65rem',
                                  fontSize: '0.78rem',
                                  color: 'var(--text-secondary, #334155)',
                                  lineHeight: '1.45'
                                }}>
                                  {structState.behavior || f.structural_behavior ? (
                                    <div>{structState.behavior || f.structural_behavior}</div>
                                  ) : (
                                    <div style={{ color: '#b45309', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                      <span>⚠️</span>
                                      <span>Missing Structural Standard: Length, format (e.g. XXXX0YYYYYY), and character composition not defined.</span>
                                    </div>
                                  )}
                                </div>

                                {/* Regex, Example & Edit Toggle */}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.73rem' }}>
                                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                    {(structState.regex || f.regex_pattern) && (
                                      <span style={{ color: '#047857' }}>
                                        Regex: <code style={{ background: '#ecfdf5', padding: '1px 5px', borderRadius: '3px', border: '1px solid #a7f3d0' }}>{structState.regex || f.regex_pattern}</code>
                                      </span>
                                    )}
                                    {(structState.example || f.example_value) && (
                                      <span style={{ color: 'var(--text-secondary, #475569)' }}>
                                        Example: <strong style={{ color: 'var(--text-heading, #0f172a)', fontFamily: 'monospace' }}>{structState.example || f.example_value}</strong>
                                      </span>
                                    )}
                                  </div>

                                  {!isApproved && (
                                    <button
                                      type="button"
                                      onClick={() => setExpandedStructureFieldId(expandedStructureFieldId === f.field_id ? null : f.field_id)}
                                      style={{
                                        background: 'none',
                                        border: 'none',
                                        color: '#2563eb',
                                        cursor: 'pointer',
                                        fontWeight: 600,
                                        fontSize: '0.73rem',
                                        padding: 0,
                                        textDecoration: 'underline'
                                      }}
                                    >
                                      {isEditingStruct ? '▲ Close Standard Editor' : '📐 Edit Standard & Breakdown'}
                                    </button>
                                  )}
                                </div>

                                {/* Expanded Structural Editor (when not approved) */}
                                {isEditingStruct && (
                                  <div style={{
                                    marginTop: '0.4rem',
                                    padding: '0.65rem',
                                    backgroundColor: 'var(--bg-card-subtle, #f1f5f9)',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: '6px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '0.45rem'
                                  }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                                      <div>
                                        <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary, #334155)', display: 'block', marginBottom: '2px' }}>
                                          Standard Format Pattern (e.g. XXXX0YYYYYY):
                                        </label>
                                        <input
                                          type="text"
                                          value={structState.format}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setEditedFieldStructures(prev => ({
                                              ...prev,
                                              [f.field_id]: { ...(prev[f.field_id] || {}), format: val }
                                            }));
                                          }}
                                          placeholder="Format (e.g. XXXX0YYYYYY)"
                                          style={{
                                            width: '100%',
                                            padding: '0.35rem 0.5rem',
                                            fontSize: '0.76rem',
                                            border: '1px solid #cbd5e1',
                                            borderRadius: '4px'
                                          }}
                                        />
                                      </div>

                                      <div>
                                        <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary, #334155)', display: 'block', marginBottom: '2px' }}>
                                          Character Rules & Length:
                                        </label>
                                        <input
                                          type="text"
                                          value={structState.rules}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setEditedFieldStructures(prev => ({
                                              ...prev,
                                              [f.field_id]: { ...(prev[f.field_id] || {}), rules: val }
                                            }));
                                          }}
                                          placeholder="e.g. Exactly 11 characters, Alphanumeric"
                                          style={{
                                            width: '100%',
                                            padding: '0.35rem 0.5rem',
                                            fontSize: '0.76rem',
                                            border: '1px solid #cbd5e1',
                                            borderRadius: '4px'
                                          }}
                                        />
                                      </div>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                                      <div>
                                        <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary, #334155)', display: 'block', marginBottom: '2px' }}>
                                          Regex Validation Pattern:
                                        </label>
                                        <input
                                          type="text"
                                          value={structState.regex}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setEditedFieldStructures(prev => ({
                                              ...prev,
                                              [f.field_id]: { ...(prev[f.field_id] || {}), regex: val }
                                            }));
                                          }}
                                          placeholder="e.g. ^[A-Z]{4}0[A-Z0-9]{6}$"
                                          style={{
                                            width: '100%',
                                            padding: '0.35rem 0.5rem',
                                            fontSize: '0.76rem',
                                            border: '1px solid #cbd5e1',
                                            borderRadius: '4px'
                                          }}
                                        />
                                      </div>

                                      <div>
                                        <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary, #334155)', display: 'block', marginBottom: '2px' }}>
                                          Example Standard Value:
                                        </label>
                                        <input
                                          type="text"
                                          value={structState.example}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setEditedFieldStructures(prev => ({
                                              ...prev,
                                              [f.field_id]: { ...(prev[f.field_id] || {}), example: val }
                                            }));
                                          }}
                                          placeholder="e.g. HDFC0001234"
                                          style={{
                                            width: '100%',
                                            padding: '0.35rem 0.5rem',
                                            fontSize: '0.76rem',
                                            border: '1px solid #cbd5e1',
                                            borderRadius: '4px'
                                          }}
                                        />
                                      </div>
                                    </div>

                                    {/* Cross-field Computation & Formula */}
                                    <div style={{ padding: '0.45rem 0.6rem', backgroundColor: 'var(--bg-card, #ffffff)', borderRadius: '4px', border: '1px solid var(--border-card, #e2e8f0)' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: structState.is_computed ? '0.4rem' : '0' }}>
                                        <input
                                          type="checkbox"
                                          id={`computed_${f.field_id}`}
                                          checked={!!structState.is_computed}
                                          onChange={(e) => {
                                            const checked = e.target.checked;
                                            setEditedFieldStructures(prev => ({
                                              ...prev,
                                              [f.field_id]: { ...(prev[f.field_id] || {}), is_computed: checked ? 1 : 0 }
                                            }));
                                          }}
                                          style={{ cursor: 'pointer' }}
                                        />
                                        <label htmlFor={`computed_${f.field_id}`} style={{ fontSize: '0.74rem', fontWeight: 700, color: '#92400e', cursor: 'pointer' }}>
                                          ⚡ Mathematical / Computed Field (Calculated from other fields)
                                        </label>
                                      </div>

                                      {!!structState.is_computed && (
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem', marginTop: '0.35rem' }}>
                                          <div>
                                            <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-secondary, #475569)', display: 'block', marginBottom: '2px' }}>
                                              Computation Formula (e.g. width_ft * height_ft):
                                            </label>
                                            <input
                                              type="text"
                                              value={structState.computation_formula || ''}
                                              onChange={(e) => {
                                                const val = e.target.value;
                                                setEditedFieldStructures(prev => ({
                                                  ...prev,
                                                  [f.field_id]: { ...(prev[f.field_id] || {}), computation_formula: val }
                                                }));
                                              }}
                                              placeholder="Formula (e.g. width_ft * height_ft)"
                                              style={{
                                                width: '100%',
                                                padding: '0.35rem 0.5rem',
                                                fontSize: '0.76rem',
                                                border: '1px solid #cbd5e1',
                                                borderRadius: '4px'
                                              }}
                                            />
                                          </div>

                                          <div>
                                            <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-secondary, #475569)', display: 'block', marginBottom: '2px' }}>
                                              Input Field Dependencies (comma-separated):
                                            </label>
                                            <input
                                              type="text"
                                              value={structState.dependent_fields || ''}
                                              onChange={(e) => {
                                                const val = e.target.value;
                                                setEditedFieldStructures(prev => ({
                                                  ...prev,
                                                  [f.field_id]: { ...(prev[f.field_id] || {}), dependent_fields: val }
                                                }));
                                              }}
                                              placeholder="e.g. width_ft, height_ft"
                                              style={{
                                                width: '100%',
                                                padding: '0.35rem 0.5rem',
                                                fontSize: '0.76rem',
                                                border: '1px solid #cbd5e1',
                                                borderRadius: '4px'
                                              }}
                                            />
                                          </div>
                                        </div>
                                      )}
                                    </div>

                                    <div>
                                      <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary, #334155)', display: 'block', marginBottom: '2px' }}>
                                        Structural Behavior Breakdown (Anatomy):
                                      </label>
                                      <textarea
                                        value={structState.behavior}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setEditedFieldStructures(prev => ({
                                            ...prev,
                                            [f.field_id]: { ...(prev[f.field_id] || {}), behavior: val }
                                          }));
                                        }}
                                        rows={3}
                                        placeholder="Detailed structural anatomy breakdown (e.g. Length: Exactly 11 chars. Type: Alphanumeric. Format: XXXX0YYYYYY. First 4 letters: Bank code. 5th char: Constant zero 0. Last 6 chars: Branch code.)"
                                        style={{
                                          width: '100%',
                                          padding: '0.35rem 0.5rem',
                                          fontSize: '0.76rem',
                                          border: '1px solid #cbd5e1',
                                          borderRadius: '4px',
                                          resize: 'vertical'
                                        }}
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            </td>

                            {/* Business Purpose / Reason Column */}
                            <td style={{ padding: '0.75rem 0.6rem' }}>
                              {isApproved ? (
                                <div style={{
                                  backgroundColor: '#f0fdf4',
                                  border: '1px solid #bbf7d0',
                                  borderRadius: '8px',
                                  padding: '0.65rem 0.85rem',
                                  color: '#14532d',
                                  fontSize: '0.86rem',
                                  lineHeight: '1.45'
                                }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
                                    <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#15803d', textTransform: 'uppercase' }}>
                                      🔒 APPROVED & LOCKED (READ-ONLY)
                                    </span>
                                  </div>
                                  <div>{f.business_purpose || '(No purpose defined)'}</div>
                                  {f.approved_by && (
                                    <div style={{ fontSize: '0.72rem', color: '#166534', marginTop: '0.35rem', borderTop: '1px solid #dcfce7', paddingTop: '0.25rem' }}>
                                      Approved by: <strong>{f.approved_by}</strong> on {new Date(f.approved_at || Date.now()).toLocaleDateString()}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                  <textarea
                                    value={currentEditedText}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setEditedPurposes(prev => ({ ...prev, [f.field_id]: val }));
                                    }}
                                    placeholder="Enter exact business reason/purpose for this field..."
                                    rows={3}
                                    className="brain-textarea-light"
                                    style={{
                                      borderColor: isRejected ? '#fca5a5' : '#cbd5e1'
                                    }}
                                  />

                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted, #64748b)' }}>
                                      Validation: {f.validation_rule}
                                    </span>

                                    {/* Save Button (Symbol Only) */}
                                    <button
                                      onClick={() => handleSavePurpose(f)}
                                      disabled={isSaving}
                                      title="Save Reason & Structural Behavior"
                                      className="btn-sym btn-sym-save"
                                      style={{ width: '32px', height: '32px', fontSize: '0.95rem' }}
                                    >
                                      {isSaving ? '⏳' : '💾'}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </td>

                            {/* Status Badge */}
                            <td style={{ padding: '0.9rem 0.6rem' }}>
                              {isApproved && <span className="badge-approved-light">✓ APPROVED</span>}
                              {isPending && <span className="badge-pending-light">⏳ PENDING</span>}
                              {isRejected && <span className="badge-rejected-light">✕ REJECTED</span>}
                            </td>

                            {/* Governance Action Buttons (Symbols Only) */}
                            <td style={{ padding: '0.9rem 0.6rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                {isApproved ? (
                                  <button
                                    onClick={() => handleRejectField(f)}
                                    disabled={isActioning}
                                    title="Unlock / Reject (Reopen for revision)"
                                    className="btn-sym btn-sym-unlock"
                                    style={{ width: '32px', height: '32px' }}
                                  >
                                    {isActioning ? '⏳' : '🔓'}
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      onClick={() => handleApproveField(f)}
                                      disabled={isActioning}
                                      title="Approve & Lock (Read-only)"
                                      className="btn-sym btn-sym-approve"
                                      style={{ width: '32px', height: '32px' }}
                                    >
                                      {isActioning ? '⏳' : '✓'}
                                    </button>
                                    
                                    {!isRejected && (
                                      <button
                                        onClick={() => handleRejectField(f)}
                                        disabled={isActioning}
                                        title="Reject (Request revision)"
                                        className="btn-sym btn-sym-reject"
                                        style={{ width: '32px', height: '32px' }}
                                      >
                                        {isActioning ? '⏳' : '✕'}
                                      </button>
                                    )}
                                  </>
                                )}

                                <button
                                  onClick={() => handleOpenFieldLogsModal(f)}
                                  title={`View History Logs (${f.log_count || 1} records)`}
                                  className="btn-sym btn-sym-logs"
                                  style={{ height: '32px', padding: '0 0.5rem' }}
                                >
                                  📜
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB CONTENT: FLOW TEST CASES & QA GOVERNANCE */}
            {activeTab === 'testcases' && (
              <div className="brain-card">
                {/* Header & Metrics */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <span style={{ fontSize: '1.4rem' }}>🧪</span>
                      <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                        Flow Test Cases & QA Approvals ({details.page?.page_name})
                      </h3>
                    </div>
                    <p style={{ margin: '0.4rem 0 0 0', color: 'var(--text-muted, #64748b)', fontSize: '0.88rem', maxWidth: '850px', lineHeight: '1.5' }}>
                      Standardized QA test cases verifying core business rules and edge scenarios. Once approved by higher authority, test assertions are locked in read-only manner. Rejecting a test case reopens it for developer / QA revisions.
                    </p>
                  </div>

                  {/* Summary Metric Badges */}
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={{ backgroundColor: 'var(--bg-card-subtle, #f1f5f9)', color: '#0284c7', border: '1px solid var(--border-card, #e2e8f0)', padding: '0.35rem 0.75rem', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 700 }}>
                      Total: {details.testCases?.length || 0}
                    </span>
                    <span className="badge-approved-light">
                      ✓ Approved: {details.testCases?.filter(t => t.approval_status === 'APPROVED').length || 0}
                    </span>
                    <span className="badge-pending-light">
                      ⏳ Pending: {details.testCases?.filter(t => t.approval_status === 'PENDING_APPROVAL').length || 0}
                    </span>
                    <span className="badge-rejected-light">
                      ✕ Rejected: {details.testCases?.filter(t => t.approval_status === 'REJECTED').length || 0}
                    </span>
                  </div>
                </div>

                {/* Filter Controls Bar */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: 'var(--bg-card-subtle, #f8fafc)',
                  border: '1px solid var(--border-card, #e2e8f0)',
                  borderRadius: '12px',
                  padding: '0.75rem 1rem',
                  marginBottom: '1.5rem',
                  flexWrap: 'wrap',
                  gap: '0.75rem'
                }}>
                  {/* Flow Filter */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, #64748b)', fontWeight: 600 }}>Target Flow:</span>
                    <select
                      value={testCaseFilterFlow}
                      onChange={(e) => setTestCaseFilterFlow(e.target.value)}
                      style={{
                        backgroundColor: 'var(--bg-card, #ffffff)',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        padding: '0.35rem 0.65rem',
                        color: 'var(--text-heading, #0f172a)',
                        fontSize: '0.8rem',
                        outline: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="ALL">All Flows ({details.flows?.length || 0})</option>
                      {details.flows?.map(fl => (
                        <option key={fl.flow_id} value={fl.flow_id}>
                          {fl.flow_id} - {fl.flow_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Status & Type Filter Pills */}
                  <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', fontWeight: 600 }}>Status:</span>
                      {['ALL', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'].map(st => (
                        <button
                          key={st}
                          onClick={() => setTestCaseFilterStatus(st)}
                          style={{
                            padding: '0.25rem 0.6rem',
                            borderRadius: '6px',
                            border: testCaseFilterStatus === st ? '1px solid #2563eb' : '1px solid #cbd5e1',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            backgroundColor: testCaseFilterStatus === st ? '#2563eb' : '#ffffff',
                            color: testCaseFilterStatus === st ? '#ffffff' : '#475569'
                          }}
                        >
                          {st === 'ALL' ? 'ALL' : st === 'PENDING_APPROVAL' ? 'PENDING' : st}
                        </button>
                      ))}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', fontWeight: 600 }}>Type:</span>
                      {['ALL', 'POSITIVE', 'NEGATIVE', 'EDGE_CASE'].map(tp => (
                        <button
                          key={tp}
                          onClick={() => setTestCaseFilterType(tp)}
                          style={{
                            padding: '0.25rem 0.6rem',
                            borderRadius: '6px',
                            border: testCaseFilterType === tp ? '1px solid #7c3aed' : '1px solid #cbd5e1',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            backgroundColor: testCaseFilterType === tp ? '#7c3aed' : '#ffffff',
                            color: testCaseFilterType === tp ? '#ffffff' : '#475569'
                          }}
                        >
                          {tp}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Test Cases List */}
                {filteredTestCases.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted, #64748b)', backgroundColor: 'var(--bg-card-subtle, #f8fafc)', borderRadius: '12px', border: '1px solid var(--border-card, #e2e8f0)' }}>
                    No flow test cases match the selected filter criteria.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {filteredTestCases.map((tc) => {
                      const isApproved = tc.approval_status === 'APPROVED';
                      const isPending = tc.approval_status === 'PENDING_APPROVAL';
                      const isRejected = tc.approval_status === 'REJECTED';
                      const isSaving = savingTestId === tc.test_id;
                      const isActioning = actionTestId === tc.test_id;

                      const currentScenario = editedTestCases[tc.test_id]?.scenario ?? (tc.test_scenario || '');
                      const currentExpected = editedTestCases[tc.test_id]?.expected ?? (tc.expected_result || '');
                      const hasChanges = (currentScenario !== (tc.test_scenario || '')) || (currentExpected !== (tc.expected_result || ''));

                      const linkedBugs = (details.bugs || []).filter(b => b.test_id === tc.test_id);

                      return (
                        <div
                          key={tc.test_id}
                          id={`testcase-${tc.test_id}`}
                          className={highlightedId === tc.test_id ? 'brain-focused-card' : ''}
                          style={{
                            backgroundColor: 'var(--bg-card, #ffffff)',
                            border: isApproved ? '1px solid #86efac' : isRejected ? '1px solid #fca5a5' : '1px solid var(--border-card, #e2e8f0)',
                            borderRadius: '14px',
                            padding: '1.25rem 1.5rem',
                            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
                          }}
                        >
                          {/* Card Header */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                              {/* Clickable Test Case ID Badge */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigateToEntity({ type: 'testcase', id: tc.test_id, pageCode: details.page?.page_code });
                                }}
                                title={`Test Case ${tc.test_id} (Click to focus)`}
                                className="brain-link-badge"
                                style={{
                                  fontSize: '0.8rem',
                                  fontWeight: 800,
                                  color: '#2563eb',
                                  fontFamily: 'monospace',
                                  backgroundColor: '#eff6ff',
                                  padding: '0.25rem 0.6rem',
                                  borderRadius: '6px',
                                  border: '1px solid #bfdbfe',
                                  cursor: 'pointer'
                                }}
                              >
                                🧪 {tc.test_id} ↗
                              </button>

                              {/* Clickable Inter-Connected Flow ID Badge */}
                              <button
                                onClick={() => navigateToEntity({ type: 'flow', id: tc.flow_id, pageCode: details.page?.page_code })}
                                title={`Navigate to Flow ${tc.flow_id} in Specification Tab`}
                                className="brain-link-badge"
                                style={{
                                  backgroundColor: '#f0f9ff',
                                  color: '#0284c7',
                                  border: '1px solid #bae6fd',
                                  fontSize: '0.72rem'
                                }}
                              >
                                🌊 Flow: {tc.flow_id} ↗
                              </button>

                              {/* Associated Rules mentioned in title or scenario */}
                              {extractRuleIds(tc.test_title + ' ' + (tc.test_scenario || '')).map(rid => (
                                <button
                                  key={rid}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigateToEntity({ type: 'rule', id: rid, pageCode: details.page?.page_code });
                                  }}
                                  title={`Navigate to Rule ${rid} in Rules Tab`}
                                  className="brain-link-badge"
                                  style={{
                                    backgroundColor: '#faf5ff',
                                    color: '#7c3aed',
                                    border: '1px solid #e9d5ff',
                                    fontSize: '0.72rem'
                                  }}
                                >
                                  ⚖️ {rid} ↗
                                </button>
                              ))}

                              {/* Inter-Connected Linked Bug Badges (Defects generated by this Test Case) */}
                              {linkedBugs.map(lb => (
                                <button
                                  key={lb.bug_id}
                                  onClick={() => navigateToEntity({ type: 'bug', id: lb.bug_id })}
                                  title={`Navigate to Defect ${lb.bug_id} (${lb.status}) in Bug Knowledge Tab`}
                                  className="brain-link-badge"
                                  style={{
                                    backgroundColor: lb.status === 'SOLVED' ? '#ecfdf5' : '#fef2f2',
                                    color: lb.status === 'SOLVED' ? '#059669' : '#dc2626',
                                    border: lb.status === 'SOLVED' ? '1px solid #a7f3d0' : '1px solid #fecaca',
                                    fontSize: '0.74rem'
                                  }}
                                >
                                  🐛 Bug: {lb.bug_id} ({lb.status === 'SOLVED' ? '✓ Solved' : '✕ Unsolved'}) ↗
                                </button>
                              ))}

                              <span style={{
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                padding: '0.2rem 0.55rem',
                                borderRadius: '6px',
                                backgroundColor: tc.test_type === 'POSITIVE' ? '#dcfce7' : tc.test_type === 'NEGATIVE' ? '#fee2e2' : '#fef3c7',
                                color: tc.test_type === 'POSITIVE' ? '#15803d' : tc.test_type === 'NEGATIVE' ? '#b91c1c' : '#b45309',
                                border: tc.test_type === 'POSITIVE' ? '1px solid #86efac' : tc.test_type === 'NEGATIVE' ? '1px solid #fca5a5' : '1px solid #fcd34d'
                              }}>
                                {tc.test_type}
                              </span>

                              <span style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                                {tc.test_title}
                              </span>
                            </div>

                            {/* Card Status & Actions (Strictly Symbols alone, NO text) */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                              {isApproved && <span className="badge-approved-light">✓ APPROVED</span>}
                              {isPending && <span className="badge-pending-light">⏳ PENDING</span>}
                              {isRejected && <span className="badge-rejected-light">✕ REJECTED</span>}

                              {/* Symbol-Only Actions */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                {isApproved ? (
                                  <button
                                    onClick={() => handleRejectTestCase(tc)}
                                    disabled={isActioning}
                                    title="Unlock / Reject Test Case (Reopen for revision)"
                                    className="btn-sym btn-sym-unlock"
                                  >
                                    {isActioning ? '⏳' : '🔓'}
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      onClick={() => handleSaveTestCase(tc)}
                                      disabled={isSaving}
                                      title={hasChanges ? "Save Test Case Changes" : "Save Test Case (No changes)"}
                                      className="btn-sym btn-sym-save"
                                    >
                                      {isSaving ? '⏳' : '💾'}
                                    </button>

                                    <button
                                      onClick={() => handleApproveTestCase(tc)}
                                      disabled={isActioning}
                                      title="Approve & Lock Test Case (Read-only)"
                                      className="btn-sym btn-sym-approve"
                                    >
                                      {isActioning ? '⏳' : '✓'}
                                    </button>

                                    {!isRejected && (
                                      <button
                                        onClick={() => handleRejectTestCase(tc)}
                                        disabled={isActioning}
                                        title="Reject Test Case (Request revision)"
                                        className="btn-sym btn-sym-reject"
                                      >
                                        {isActioning ? '⏳' : '✕'}
                                      </button>
                                    )}
                                  </>
                                )}

                                <button
                                  onClick={() => handleOpenTestLogsModal(tc)}
                                  title={`View Test Case History Logs (${tc.log_count || 1} records)`}
                                  className="btn-sym btn-sym-logs"
                                >
                                  📜
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Card Content Grid: Scenario Condition & Expected Outcome */}
                          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 1fr) minmax(360px, 1.3fr)', gap: '1.25rem' }}>
                            {/* Scenario Condition */}
                            <div>
                              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted, #64748b)', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                                Scenario Condition / Setup:
                              </div>
                              {isApproved ? (
                                <div style={{
                                  backgroundColor: 'var(--bg-card-subtle, #f8fafc)',
                                  border: '1px solid var(--border-card, #e2e8f0)',
                                  borderRadius: '8px',
                                  padding: '0.75rem',
                                  fontSize: '0.86rem',
                                  color: 'var(--text-secondary, #334155)',
                                  lineHeight: '1.45'
                                }}>
                                  {tc.test_scenario}
                                </div>
                              ) : (
                                <textarea
                                  value={currentScenario}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setEditedTestCases(prev => ({
                                      ...prev,
                                      [tc.test_id]: { ...(prev[tc.test_id] || {}), scenario: val }
                                    }));
                                  }}
                                  rows={3}
                                  placeholder="Specify scenario precondition or input..."
                                  className="brain-textarea-light"
                                />
                              )}
                            </div>

                            {/* Expected Result & Assertion */}
                            <div>
                              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted, #64748b)', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                                Expected Outcome & Assertion:
                              </div>
                              {isApproved ? (
                                <div style={{
                                  backgroundColor: '#f0fdf4',
                                  border: '1px solid #bbf7d0',
                                  borderRadius: '8px',
                                  padding: '0.75rem 0.9rem',
                                  color: '#14532d',
                                  fontSize: '0.88rem',
                                  lineHeight: '1.5'
                                }}>
                                  <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#15803d', display: 'block', marginBottom: '0.25rem' }}>
                                    🔒 APPROVED & LOCKED (READ-ONLY)
                                  </span>
                                  {tc.expected_result}
                                  {tc.approved_by && (
                                    <div style={{ fontSize: '0.72rem', color: '#166534', marginTop: '0.4rem', borderTop: '1px solid #dcfce7', paddingTop: '0.25rem' }}>
                                      Approved by: <strong>{tc.approved_by}</strong> on {new Date(tc.approved_at || Date.now()).toLocaleDateString()}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <textarea
                                  value={currentExpected}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setEditedTestCases(prev => ({
                                      ...prev,
                                      [tc.test_id]: { ...(prev[tc.test_id] || {}), expected: val }
                                    }));
                                  }}
                                  rows={3}
                                  placeholder="Enter expected outcome assertion..."
                                  className="brain-textarea-light"
                                  style={{
                                    borderColor: isRejected ? '#fca5a5' : '#cbd5e1'
                                  }}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: FLOWS SPECIFICATIONS */}
            {activeTab === 'flows' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 380px) 1fr', gap: '1.5rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted, #64748b)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Registered Page Flows
                  </div>
                  {details.flows?.map(f => {
                    const isCurrent = f.flow_id === expandedFlow;
                    const isApproved = f.approval_status === 'APPROVED';
                    const isRejected = f.approval_status === 'REJECTED';
                    return (
                      <div
                        key={f.flow_id}
                        id={`flow-sidebar-${f.flow_id}`}
                        onClick={() => setExpandedFlow(f.flow_id)}
                        className={`brain-flow-card ${isCurrent ? 'active' : ''}`}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.3rem' }}>
                          <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.2rem 0.5rem', borderRadius: '4px', backgroundColor: '#2563eb', color: '#fff' }}>
                            {f.flow_id}
                          </span>
                          <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                            <span className={isApproved ? 'badge-approved-light' : isRejected ? 'badge-rejected-light' : 'badge-pending-light'} style={{ fontSize: '0.68rem', padding: '0.15rem 0.45rem' }}>
                              {isApproved ? '✓ APPROVED' : isRejected ? '✕ REJECTED' : '⏳ PENDING'}
                            </span>
                            <span className="brain-testcase-badge">
                              {f.testCases?.length || 0} Test Cases
                            </span>
                          </div>
                        </div>
                        <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)', marginBottom: '0.35rem' }}>
                          {f.flow_name}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted, #64748b)', lineHeight: '1.4' }}>
                          {f.user_description ? (
                            <span style={{ color: 'var(--text-main, #1e293b)' }}><strong style={{ color: '#2563eb' }}>User:</strong> {f.user_description}</span>
                          ) : (
                            <span style={{ color: 'var(--text-muted, #64748b)' }}><strong style={{ color: '#4f46e5' }}>AI:</strong> {f.ai_description || f.description}</span>
                          )}
                        </div>
                        <div style={{ marginTop: '0.65rem', fontSize: '0.75rem', color: 'var(--text-secondary, #475569)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>Trigger: <strong style={{ color: '#0284c7' }}>{f.trigger_type}</strong></span>
                          <span style={{ color: 'var(--text-muted, #64748b)', fontSize: '0.72rem' }}>📜 {f.log_count || 1} logs</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Right: Flow Specification, Steps & Test Cases */}
                <div>
                  {(() => {
                    const curr = details.flows?.find(f => f.flow_id === expandedFlow);
                    if (!curr) return null;
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        
                        {/* Flow Header Card */}
                        <div id={`flow-${curr.flow_id}`} className={`brain-card ${highlightedId === curr.flow_id ? 'brain-focused-card' : ''}`}>
                          {/* Flow Header Title & Actors */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-card, #e2e8f0)', paddingBottom: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700, textTransform: 'uppercase' }}>FLOW SPECIFICATION</span>
                                <span className={curr.approval_status === 'APPROVED' ? 'badge-approved-light' : curr.approval_status === 'REJECTED' ? 'badge-rejected-light' : 'badge-pending-light'}>
                                  {curr.approval_status === 'APPROVED' ? '✓ APPROVED (LOCKED)' : curr.approval_status === 'REJECTED' ? '✕ REJECTED (UNLOCKED)' : '⏳ PENDING APPROVAL'}
                                </span>
                              </div>
                              <h3 style={{ margin: '0.25rem 0 0.35rem 0', fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                                {curr.flow_name} <span style={{ color: 'var(--text-muted, #64748b)', fontSize: '1.1rem', fontWeight: 400 }}>({curr.flow_id})</span>
                              </h3>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                                <span>Trigger: <strong style={{ color: '#0284c7' }}>{curr.trigger_type}</strong></span>
                                {curr.approval_status === 'APPROVED' && curr.approved_by && (
                                  <span style={{ color: 'var(--accent-emerald)' }}>
                                    ✓ Approved by: <strong>{curr.approved_by}</strong> on {new Date(curr.approved_at).toLocaleString()}
                                  </span>
                                )}
                                {curr.updated_at && (
                                  <span>
                                    Last Updated: <strong style={{ color: 'var(--text-secondary, #334155)' }}>{new Date(curr.updated_at).toLocaleString()}</strong>
                                  </span>
                                )}
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted, #64748b)', fontWeight: 700, marginBottom: '0.35rem' }}>AUTHORIZED ACTORS</div>
                              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                {curr.permissions?.length > 0 ? curr.permissions.map((p, idx) => (
                                  <span key={idx} style={{ backgroundColor: 'var(--bg-card-subtle, #f1f5f9)', color: 'var(--text-secondary, #334155)', fontSize: '0.72rem', padding: '0.2rem 0.55rem', borderRadius: '6px', fontWeight: 600, border: '1px solid var(--border-card, #e2e8f0)' }}>
                                    {p.role_name} ({p.allowed_action})
                                  </span>
                                )) : (
                                  <span style={{ color: 'var(--text-muted, #64748b)', fontSize: '0.8rem' }}>All authenticated users</span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* 1. SEPARATE AI-INFERRED FLOW DESCRIPTION (TECHNICAL POV - READ ONLY) */}
                          <div className="brain-ai-box" style={{ marginBottom: '1.25rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span style={{ fontSize: '1.1rem' }}>🤖</span>
                                <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#4f46e5', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                  AI Inferred Technical Description (System Architecture)
                                </span>
                              </div>
                              <span style={{
                                fontSize: '0.68rem',
                                padding: '0.15rem 0.5rem',
                                borderRadius: '4px',
                                backgroundColor: 'rgba(99,102,241,0.15)',
                                color: 'var(--accent-purple)',
                                border: '1px solid rgba(99,102,241,0.3)',
                                fontWeight: 700
                              }}>
                                AI Generated • Read-Only
                              </span>
                            </div>
                            <div className="brain-ai-inner">
                              {curr.ai_description || curr.description || 'No AI technical description generated for this flow.'}
                            </div>
                          </div>

                          {/* 2. USER / HUMAN FLOW DESCRIPTION (STARTS EMPTY - WITH SAVE, APPROVE, REJECT, LOGS) */}
                          <div className={`brain-user-box ${curr.approval_status === 'APPROVED' ? 'approved' : curr.approval_status === 'REJECTED' ? 'rejected' : ''}`} style={{ marginBottom: '1.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span style={{ fontSize: '1.1rem' }}>👤</span>
                                <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                  User / Business Flow Description
                                </span>
                                {curr.approval_status === 'APPROVED' ? (
                                  <span style={{ fontSize: '0.72rem', color: '#15803d', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                    <span>🔒</span> Locked in read-only manner
                                  </span>
                                ) : (
                                  <span style={{ fontSize: '0.72rem', color: '#2563eb', fontWeight: 600 }}>
                                    ✏️ Defined by Developer / Business User
                                  </span>
                                )}
                              </div>

                              {/* Action Buttons: Strict Symbol-Alone Rule */}
                              <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                                {curr.approval_status === 'APPROVED' ? (
                                  <button
                                    onClick={() => handleRejectFlowDescription(curr)}
                                    disabled={actionFlowId === curr.flow_id}
                                    title="Unlock / Reject Flow Description (Allows editing & revision)"
                                    className="btn-sym btn-sym-unlock"
                                    style={{ width: '38px', height: '38px' }}
                                  >
                                    🔓
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      onClick={() => handleSaveFlowDescription(curr)}
                                      disabled={savingFlowId === curr.flow_id}
                                      title="Save User Flow Description (Submits for approval)"
                                      className="btn-sym btn-sym-save"
                                      style={{ width: '38px', height: '38px' }}
                                    >
                                      {savingFlowId === curr.flow_id ? '⏳' : '💾'}
                                    </button>

                                    <button
                                      onClick={() => handleApproveFlowDescription(curr)}
                                      disabled={actionFlowId === curr.flow_id}
                                      title="Approve User Flow Description (Locks in read-only manner)"
                                      className="btn-sym btn-sym-approve"
                                      style={{ width: '38px', height: '38px' }}
                                    >
                                      ✓
                                    </button>

                                    <button
                                      onClick={() => handleRejectFlowDescription(curr)}
                                      disabled={actionFlowId === curr.flow_id}
                                      title="Reject User Flow Description"
                                      className="btn-sym btn-sym-reject"
                                      style={{ width: '38px', height: '38px' }}
                                    >
                                      ✕
                                    </button>
                                  </>
                                )}

                                <button
                                  onClick={() => handleOpenFlowLogsModal(curr)}
                                  title={`View Flow Description History Logs (${curr.log_count || 1} records)`}
                                  className="btn-sym btn-sym-logs"
                                  style={{ height: '38px', padding: '0 0.75rem' }}
                                >
                                  <span>📜</span>
                                  <span style={{
                                    fontSize: '0.72rem',
                                    backgroundColor: '#2563eb',
                                    color: '#ffffff',
                                    padding: '0.1rem 0.4rem',
                                    borderRadius: '10px',
                                    fontWeight: 800
                                  }}>
                                    {curr.log_count || 1}
                                  </span>
                                </button>
                              </div>
                            </div>

                            {/* User Description Editor or Read-only Box (Empty by default) */}
                            {curr.approval_status === 'APPROVED' ? (
                              <div className="brain-user-inner-approved">
                                {curr.user_description || '(No user description defined)'}
                              </div>
                            ) : (
                              <textarea
                                rows={3}
                                value={editedFlowDescriptions[curr.flow_id] !== undefined ? editedFlowDescriptions[curr.flow_id] : (curr.user_description || '')}
                                onChange={(e) => setEditedFlowDescriptions({ ...editedFlowDescriptions, [curr.flow_id]: e.target.value })}
                                placeholder="Define business purpose / description for this flow (starts empty)..."
                                className="brain-textarea-light"
                                style={{
                                  borderColor: curr.approval_status === 'REJECTED' ? '#fca5a5' : '#cbd5e1'
                                }}
                              />
                            )}
                          </div>

                          {/* Ordered Execution Steps */}
                          <div style={{ marginBottom: '1.5rem' }}>
                            <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.92rem', color: 'var(--text-secondary, #475569)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              Ordered Execution Steps & Branching Decisions
                            </h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                              {curr.steps?.map((step) => (
                                <div
                                  key={step.step_id}
                                  style={{
                                    display: 'flex',
                                    gap: '1rem',
                                    backgroundColor: step.is_decision_point ? 'rgba(220,38,38,0.08)' : 'var(--bg-card-subtle)',
                                    border: step.is_decision_point ? '1px solid rgba(220,38,38,0.3)' : '1px solid var(--border-card)',
                                    borderRadius: '10px',
                                    padding: '0.85rem 1rem'
                                  }}
                                >
                                  <div style={{
                                    minWidth: '26px',
                                    height: '26px',
                                    borderRadius: '50%',
                                    backgroundColor: step.is_decision_point ? '#dc2626' : '#2563eb',
                                    color: '#fff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 800,
                                    fontSize: '0.75rem'
                                  }}>
                                    {step.step_number}
                                  </div>
                                  <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                      <span style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-heading, #0f172a)' }}>
                                        {step.step_description}
                                      </span>
                                      {step.is_decision_point === 1 && (
                                        <span style={{ fontSize: '0.68rem', fontWeight: 800, backgroundColor: '#dc2626', color: '#fff', padding: '0.15rem 0.45rem', borderRadius: '4px' }}>
                                          DECISION POINT
                                        </span>
                                      )}
                                    </div>
                                    {step.branch_condition && (
                                      <div style={{ marginTop: '0.4rem', fontSize: '0.8rem', color: '#f87171', backgroundColor: 'rgba(220,38,38,0.1)', padding: '0.35rem 0.65rem', borderRadius: '6px', fontFamily: 'monospace', border: '1px solid rgba(220,38,38,0.2)' }}>
                                        Branch Guard: {step.branch_condition}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Code Reference */}
                          {curr.codeReferences?.length > 0 && (
                            <div style={{ backgroundColor: 'var(--bg-card-subtle, #f8fafc)', border: '1px solid var(--border-card, #e2e8f0)', borderRadius: '12px', padding: '1rem' }}>
                              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#d97706', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                                ⚡ Code Reference (Live Repository Mapping)
                              </div>
                              {curr.codeReferences.map((cr, idx) => (
                                <div key={idx} style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', fontSize: '0.84rem' }}>
                                  <div>
                                    <span style={{ color: 'var(--text-muted, #64748b)' }}>Module File: </span>
                                    <code style={{ color: '#2563eb', backgroundColor: 'var(--bg-card, #ffffff)', border: '1px solid #cbd5e1', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                                      {cr.module_path}
                                    </code>
                                  </div>
                                  <div>
                                    <span style={{ color: 'var(--text-muted, #64748b)' }}>Handler Function: </span>
                                    <strong style={{ color: 'var(--accent-emerald)' }}>{cr.function_name}</strong>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* FLOW TEST CASES SECTION */}
                        <div className="brain-card">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span style={{ fontSize: '1.25rem' }}>🧪</span>
                                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                                  Flow Test Cases for {curr.flow_name}
                                </h3>
                              </div>
                              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-muted, #64748b)', fontSize: '0.85rem' }}>
                                Test cases require authority approval. If approved, test specifications lock in read-only manner. If rejected, they unlock for revision.
                              </p>
                            </div>

                            <span className="badge-approved-light">
                              {curr.testCases?.filter(t => t.approval_status === 'APPROVED').length || 0} / {curr.testCases?.length || 0} Test Cases Approved
                            </span>
                          </div>

                          {curr.testCases?.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted, #64748b)', backgroundColor: 'var(--bg-card-subtle, #f8fafc)', borderRadius: '10px', border: '1px solid var(--border-card, #e2e8f0)' }}>
                              No test cases registered for this flow yet.
                            </div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                              {curr.testCases?.map((tc) => {
                                const isApproved = tc.approval_status === 'APPROVED';
                                const isPending = tc.approval_status === 'PENDING_APPROVAL';
                                const isRejected = tc.approval_status === 'REJECTED';
                                const isSaving = savingTestId === tc.test_id;
                                const isActioning = actionTestId === tc.test_id;
                                const currentExpected = editedTestCases[tc.test_id]?.expected ?? (tc.expected_result || '');
                                const hasChanges = currentExpected !== (tc.expected_result || '');

                                return (
                                  <div
                                    key={tc.test_id}
                                    id={`flow-tc-${tc.test_id}`}
                                    className={highlightedId === tc.test_id ? 'brain-focused-card' : ''}
                                    style={{
                                      backgroundColor: 'var(--bg-card, #ffffff)',
                                      border: isApproved ? '1px solid #86efac' : isRejected ? '1px solid #fca5a5' : '1px solid var(--border-card, #e2e8f0)',
                                      borderRadius: '12px',
                                      padding: '1.25rem',
                                      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
                                    }}
                                  >
                                    {/* Test Case Header Row */}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                                        {/* Direct Clickable Test Case ID Badge */}
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            navigateToEntity({ type: 'testcase', id: tc.test_id, pageCode: details.page?.page_code });
                                          }}
                                          title={`Navigate to Test Case ${tc.test_id} in Flow Test Cases Tab`}
                                          className="brain-link-badge"
                                          style={{
                                            fontSize: '0.78rem',
                                            fontWeight: 800,
                                            color: '#2563eb',
                                            fontFamily: 'monospace',
                                            backgroundColor: '#eff6ff',
                                            padding: '0.22rem 0.6rem',
                                            borderRadius: '6px',
                                            border: '1px solid #bfdbfe',
                                            cursor: 'pointer'
                                          }}
                                        >
                                          🧪 {tc.test_id} ↗
                                        </button>

                                        {/* Associated Rules mentioned in title or scenario */}
                                        {extractRuleIds(tc.test_title + ' ' + (tc.test_scenario || '')).map(rid => (
                                          <button
                                            key={rid}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              navigateToEntity({ type: 'rule', id: rid, pageCode: details.page?.page_code });
                                            }}
                                            title={`Navigate to Rule ${rid} in Rules Tab`}
                                            className="brain-link-badge"
                                            style={{
                                              backgroundColor: '#faf5ff',
                                              color: '#7c3aed',
                                              border: '1px solid #e9d5ff',
                                              fontSize: '0.72rem'
                                            }}
                                          >
                                            ⚖️ {rid} ↗
                                          </button>
                                        ))}

                                        {/* Linked Bug Badges */}
                                        {(details.bugs || []).filter(b => b.test_id === tc.test_id).map(lb => (
                                          <button
                                            key={lb.bug_id}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              navigateToEntity({ type: 'bug', id: lb.bug_id, pageCode: lb.page_code || details.page?.page_code });
                                            }}
                                            title={`Navigate to Defect ${lb.bug_id} (${lb.status}) in Bug Knowledge Tab`}
                                            className="brain-link-badge"
                                            style={{
                                              backgroundColor: lb.status === 'SOLVED' ? '#ecfdf5' : '#fef2f2',
                                              color: lb.status === 'SOLVED' ? '#059669' : '#dc2626',
                                              border: lb.status === 'SOLVED' ? '1px solid #a7f3d0' : '1px solid #fecaca',
                                              fontSize: '0.72rem'
                                            }}
                                          >
                                            🐛 Bug: {lb.bug_id} ({lb.status === 'SOLVED' ? '✓ Solved' : '✕ Unsolved'}) ↗
                                          </button>
                                        ))}
                                        <span style={{
                                          fontSize: '0.7rem',
                                          fontWeight: 800,
                                          padding: '0.15rem 0.5rem',
                                          borderRadius: '4px',
                                          backgroundColor: tc.test_type === 'POSITIVE' ? '#dcfce7' : tc.test_type === 'NEGATIVE' ? '#fee2e2' : '#fef3c7',
                                          color: tc.test_type === 'POSITIVE' ? '#15803d' : tc.test_type === 'NEGATIVE' ? '#b91c1c' : '#b45309',
                                          border: tc.test_type === 'POSITIVE' ? '1px solid #86efac' : tc.test_type === 'NEGATIVE' ? '1px solid #fca5a5' : '1px solid #fcd34d'
                                        }}>
                                          {tc.test_type}
                                        </span>
                                        <span style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                                          {tc.test_title}
                                        </span>
                                      </div>

                                      {/* Status Badge & Symbol Action Buttons */}
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                        {isApproved && <span className="badge-approved-light">✓ APPROVED</span>}
                                        {isPending && <span className="badge-pending-light">⏳ PENDING</span>}
                                        {isRejected && <span className="badge-rejected-light">✕ REJECTED</span>}

                                        {/* Symbol-Only Action Buttons */}
                                        {isApproved ? (
                                          <button
                                            onClick={() => handleRejectTestCase(tc)}
                                            disabled={isActioning}
                                            title="Unlock / Reject Test Case (Reopen for revision)"
                                            className="btn-sym btn-sym-unlock"
                                            style={{ width: '32px', height: '32px' }}
                                          >
                                            {isActioning ? '⏳' : '🔓'}
                                          </button>
                                        ) : (
                                          <>
                                            <button
                                              onClick={() => handleSaveTestCase(tc)}
                                              disabled={isSaving}
                                              title={hasChanges ? "Save Test Case" : "Save Test Case (No changes)"}
                                              className="btn-sym btn-sym-save"
                                              style={{ width: '32px', height: '32px' }}
                                            >
                                              {isSaving ? '⏳' : '💾'}
                                            </button>

                                            <button
                                              onClick={() => handleApproveTestCase(tc)}
                                              disabled={isActioning}
                                              title="Approve & Lock Test Case (Read-only)"
                                              className="btn-sym btn-sym-approve"
                                              style={{ width: '32px', height: '32px' }}
                                            >
                                              {isActioning ? '⏳' : '✓'}
                                            </button>

                                            {!isRejected && (
                                              <button
                                                onClick={() => handleRejectTestCase(tc)}
                                                disabled={isActioning}
                                                title="Reject Test Case (Request revision)"
                                                className="btn-sym btn-sym-reject"
                                                style={{ width: '32px', height: '32px' }}
                                              >
                                                {isActioning ? '⏳' : '✕'}
                                              </button>
                                            )}
                                          </>
                                        )}

                                        <button
                                          onClick={() => handleOpenTestLogsModal(tc)}
                                          title={`View Test Case History Logs (${tc.log_count || 1} records)`}
                                          className="btn-sym btn-sym-logs"
                                          style={{ height: '32px', padding: '0 0.5rem' }}
                                        >
                                          📜
                                        </button>
                                      </div>
                                    </div>

                                    {/* Scenario Condition */}
                                    <div style={{ backgroundColor: 'var(--bg-card-subtle, #f8fafc)', border: '1px solid var(--border-card, #e2e8f0)', padding: '0.75rem', borderRadius: '8px', marginBottom: '0.75rem', fontSize: '0.86rem' }}>
                                      <span style={{ color: 'var(--text-muted, #64748b)', fontWeight: 700 }}>Scenario Condition: </span>
                                      <span style={{ color: 'var(--text-secondary, #334155)' }}>{tc.test_scenario}</span>
                                    </div>

                                    {/* Expected Result: Read-Only when Approved vs Editable when Pending/Rejected */}
                                    <div>
                                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted, #64748b)', textTransform: 'uppercase' }}>
                                        Expected Result & Assertion:
                                      </span>
                                      {isApproved ? (
                                        <div style={{
                                          backgroundColor: '#f0fdf4',
                                          border: '1px solid #bbf7d0',
                                          borderRadius: '8px',
                                          padding: '0.65rem 0.85rem',
                                          color: '#14532d',
                                          fontSize: '0.88rem',
                                          lineHeight: '1.45',
                                          marginTop: '0.35rem'
                                        }}>
                                          <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#15803d', display: 'block', marginBottom: '0.2rem' }}>
                                            🔒 APPROVED & LOCKED (READ-ONLY)
                                          </span>
                                          {tc.expected_result}
                                          {tc.approved_by && (
                                            <div style={{ fontSize: '0.72rem', color: '#166534', marginTop: '0.4rem', borderTop: '1px solid #dcfce7', paddingTop: '0.25rem' }}>
                                              Approved by: <strong>{tc.approved_by}</strong> on {new Date(tc.approved_at || Date.now()).toLocaleDateString()}
                                            </div>
                                          )}
                                        </div>
                                      ) : (
                                        <textarea
                                          value={currentExpected}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setEditedTestCases(prev => ({
                                              ...prev,
                                              [tc.test_id]: { ...(prev[tc.test_id] || {}), expected: val }
                                            }));
                                          }}
                                          rows={2}
                                          placeholder="Enter expected outcome assertion..."
                                          className="brain-textarea-light"
                                          style={{
                                            marginTop: '0.35rem',
                                            borderColor: isRejected ? '#fca5a5' : '#cbd5e1'
                                          }}
                                        />
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

            {/* TAB CONTENT: BUSINESS RULES */}
            {activeTab === 'rules' && (
              <div className="brain-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                      Enforced Business Rules for {details.page.page_name}
                    </h3>
                    <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-muted, #64748b)', fontSize: '0.88rem' }}>
                      Every rule is evidence-tagged: Documented business requirements vs assumed integrity rules.
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {['ALL', 'DOCUMENTED', 'ASSUMED'].map(f => (
                      <button
                        key={f}
                        onClick={() => setRuleFilter(f)}
                        style={{
                          padding: '0.45rem 0.85rem',
                          borderRadius: '8px',
                          border: ruleFilter === f ? '1px solid #2563eb' : '1px solid #cbd5e1',
                          cursor: 'pointer',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          backgroundColor: ruleFilter === f ? '#2563eb' : '#ffffff',
                          color: ruleFilter === f ? '#fff' : '#475569'
                        }}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '1rem' }}>
                  {filteredRules.map(r => (
                    <div
                      key={r.rule_id}
                      id={`rule-${r.rule_id}`}
                      className={highlightedId === r.rule_id ? 'brain-focused-card' : ''}
                      style={{
                        backgroundColor: 'var(--bg-card, #ffffff)',
                        border: '1px solid var(--border-card, #e2e8f0)',
                        borderRadius: '12px',
                        padding: '1.25rem',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              navigateToEntity({ type: 'rule', id: r.rule_id, pageCode: details.page?.page_code });
                            }}
                            title={`Rule ${r.rule_id} (Click to focus)`}
                            className="brain-link-badge"
                            style={{
                              fontSize: '0.76rem',
                              fontWeight: 800,
                              color: '#7c3aed',
                              fontFamily: 'monospace',
                              backgroundColor: '#faf5ff',
                              padding: '0.2rem 0.55rem',
                              borderRadius: '6px',
                              border: '1px solid #e9d5ff',
                              cursor: 'pointer'
                            }}
                          >
                            ⚖️ {r.rule_id} ↗
                          </button>
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '0.2rem 0.5rem',
                            borderRadius: '6px',
                            backgroundColor: r.evidence_type === 'DOCUMENTED' ? '#dcfce7' : '#fef3c7',
                            color: r.evidence_type === 'DOCUMENTED' ? '#15803d' : '#b45309',
                            border: r.evidence_type === 'DOCUMENTED' ? '1px solid #86efac' : '1px solid #fcd34d'
                          }}>
                            {r.evidence_type}
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-main, #1e293b)', lineHeight: '1.5' }}>
                          {r.rule_description}
                        </p>

                        {/* Connected Flows, Test Cases & Defects */}
                        {(() => {
                          const linkedTCs = (details.testCases || []).filter(tc =>
                            (tc.test_title && tc.test_title.includes(r.rule_id)) ||
                            (tc.test_scenario && tc.test_scenario.includes(r.rule_id))
                          );
                          const linkedBugs = (details.bugs || []).filter(b => b.rule_id === r.rule_id);
                          const linkedFlows = (details.mapping || []).filter(m => m.rule_id === r.rule_id).map(m => m.flow_id);
                          const uniqueFlows = Array.from(new Set(linkedFlows));

                          if (linkedTCs.length === 0 && linkedBugs.length === 0 && uniqueFlows.length === 0) return null;

                          return (
                            <div style={{ marginTop: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted, #64748b)', fontWeight: 600 }}>Connected:</span>
                              {uniqueFlows.map(fl => (
                                <button
                                  key={fl}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigateToEntity({ type: 'flow', id: fl, pageCode: details.page?.page_code });
                                  }}
                                  title={`Jump to Flow ${fl}`}
                                  className="brain-link-badge"
                                  style={{ backgroundColor: '#f0fdf4', color: '#059669', border: '1px solid #bbf7d0', fontSize: '0.7rem' }}
                                >
                                  🌊 {fl} ↗
                                </button>
                              ))}
                              {linkedTCs.map(tc => (
                                <button
                                  key={tc.test_id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigateToEntity({ type: 'testcase', id: tc.test_id, pageCode: details.page?.page_code });
                                  }}
                                  title={`Jump to Test Case ${tc.test_id}`}
                                  className="brain-link-badge"
                                  style={{ backgroundColor: '#eff6ff', color: '#2563eb', border: '1px solid #bfdbfe', fontSize: '0.7rem' }}
                                >
                                  🧪 {tc.test_id} ↗
                                </button>
                              ))}
                              {linkedBugs.map(lb => (
                                <button
                                  key={lb.bug_id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigateToEntity({ type: 'bug', id: lb.bug_id, pageCode: lb.page_code || details.page?.page_code });
                                  }}
                                  title={`Jump to Defect ${lb.bug_id}`}
                                  className="brain-link-badge"
                                  style={{
                                    backgroundColor: lb.status === 'SOLVED' ? '#ecfdf5' : '#fef2f2',
                                    color: lb.status === 'SOLVED' ? '#059669' : '#dc2626',
                                    border: lb.status === 'SOLVED' ? '1px solid #a7f3d0' : '1px solid #fecaca',
                                    fontSize: '0.7rem'
                                  }}
                                >
                                  🐛 {lb.bug_id} ({lb.status === 'SOLVED' ? '✓' : '✕'}) ↗
                                </button>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                      
                      <div style={{
                        marginTop: '1rem',
                        paddingTop: '0.75rem',
                        borderTop: '1px solid var(--border-card, #e2e8f0)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.75rem',
                        color: 'var(--text-muted, #64748b)'
                      }}>
                        <span>Validated by: <strong>{r.validated_by || 'System'}</strong></span>
                        <span>Version: {r.version}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB CONTENT: BUG KNOWLEDGE (Generated from Positive Test Cases) */}
            {activeTab === 'bugs' && (
              <div className="brain-card">
                {/* Header & Filter Controls */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <span style={{ fontSize: '1.4rem' }}>🐛</span>
                      <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                        Bug Knowledge & Lifecycle Tracking ({details.page?.page_name})
                      </h3>
                    </div>
                    <p style={{ margin: '0.4rem 0 0 0', color: 'var(--text-muted, #64748b)', fontSize: '0.88rem', maxWidth: '900px', lineHeight: '1.5' }}>
                      Defects and code gaps generated by executing positive test case assertions against the live codebase. Clear differentiation of <strong style={{ color: 'var(--accent-emerald, #16a34a)' }}>SOLVED</strong> vs <strong style={{ color: '#b91c1c' }}>UNSOLVED</strong> status with full historical date, time, and actor audit logs. Every bug maps to standardized <strong style={{ color: '#0284c7' }}>Problem Types</strong> and <strong style={{ color: '#7c3aed' }}>Solution Types</strong> in DB.
                    </p>
                  </div>

                  {/* Filter Toolbar & Summary Badges */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <div style={{
                      display: 'flex',
                      backgroundColor: 'var(--bg-card-subtle, #f1f5f9)',
                      padding: '0.25rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-card, #e2e8f0)',
                      gap: '0.25rem'
                    }}>
                      {[
                        { key: 'ALL', label: `ALL (${details.bugs?.length || 0})` },
                        { key: 'UNSOLVED', label: `✕ UNSOLVED (${unsolvedBugsCount})`, color: '#dc2626' },
                        { key: 'SOLVED', label: `✓ SOLVED (${solvedBugsCount})`, color: '#16a34a' }
                      ].map(f => (
                        <button
                          key={f.key}
                          onClick={() => setBugStatusFilter(f.key)}
                          style={{
                            padding: '0.35rem 0.75rem',
                            border: bugStatusFilter === f.key ? '1px solid #cbd5e1' : 'none',
                            borderRadius: '6px',
                            backgroundColor: bugStatusFilter === f.key ? '#ffffff' : 'transparent',
                            color: bugStatusFilter === f.key ? (f.color || '#0f172a') : '#64748b',
                            fontWeight: bugStatusFilter === f.key ? 800 : 500,
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                            boxShadow: bugStatusFilter === f.key ? '0 1px 3px rgba(0, 0, 0, 0.08)' : 'none'
                          }}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <span style={{
                      backgroundColor: '#eff6ff',
                      color: '#2563eb',
                      border: '1px solid #bfdbfe',
                      padding: '0.4rem 0.85rem',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: 800
                    }}>
                      {details.bugs?.length || 0} Registered Defects
                    </span>
                  </div>
                </div>

                {filteredBugs.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted, #64748b)', backgroundColor: 'var(--bg-card-subtle, #f8fafc)', borderRadius: '12px', border: '1px solid var(--border-card, #e2e8f0)' }}>
                    No bug records matching filter "{bugStatusFilter}" for this page.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    {filteredBugs.map((bug) => {
                      const isSolved = bug.status === 'SOLVED';
                      return (
                        <div
                          key={bug.bug_id}
                          id={`bug-${bug.bug_id}`}
                          className={highlightedId === bug.bug_id ? 'brain-focused-card' : ''}
                          style={{
                            backgroundColor: isSolved ? '#f0fdf4' : '#ffffff',
                            border: isSolved ? '1.5px solid #86efac' : '1.5px solid #fecaca',
                            borderRadius: '16px',
                            padding: '1.5rem',
                            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)'
                          }}
                        >
                          {/* Bug Header Strip */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                                {/* Clickable Bug ID Badge */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigateToEntity({ type: 'bug', id: bug.bug_id, pageCode: bug.page_code || details.page?.page_code });
                                  }}
                                  title={`Defect ${bug.bug_id} (Click to focus)`}
                                  className="brain-link-badge"
                                  style={{
                                    fontSize: '0.85rem',
                                    fontWeight: 800,
                                    color: '#fff',
                                    fontFamily: 'monospace',
                                    backgroundColor: isSolved ? '#16a34a' : '#dc2626',
                                    padding: '0.25rem 0.65rem',
                                    borderRadius: '6px',
                                    cursor: 'pointer'
                                  }}
                                >
                                  🐛 {bug.bug_id} ↗
                                </button>

                                {/* Severity */}
                                <span style={{
                                  fontSize: '0.74rem',
                                  fontWeight: 800,
                                  padding: '0.2rem 0.55rem',
                                  borderRadius: '6px',
                                  backgroundColor: bug.severity === 'CRITICAL' ? '#fee2e2' : '#fef3c7',
                                  color: bug.severity === 'CRITICAL' ? '#b91c1c' : '#b45309',
                                  border: bug.severity === 'CRITICAL' ? '1px solid #fca5a5' : '1px solid #fcd34d'
                                }}>
                                  SEVERITY: {bug.severity}
                                </span>

                                {/* DISTINCT SOLVED vs UNSOLVED BADGE */}
                                <span className={isSolved ? 'badge-approved-light' : 'badge-rejected-light'} style={{ fontSize: '0.82rem', padding: '0.25rem 0.75rem' }}>
                                  {isSolved ? '✓ SOLVED' : '✕ UNSOLVED'}
                                </span>

                                {/* Problem Type Badge */}
                                {bug.problem_type && (
                                  <span style={{
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    padding: '0.2rem 0.6rem',
                                    borderRadius: '6px',
                                    backgroundColor: '#f3e8ff',
                                    color: '#7e22ce',
                                    border: '1px solid #d8b4fe'
                                  }}>
                                    PROBLEM: {bug.problem_type}
                                  </span>
                                )}

                                {/* Solution Type Badge */}
                                {bug.solution_type && (
                                  <span style={{
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    padding: '0.2rem 0.6rem',
                                    borderRadius: '6px',
                                    backgroundColor: '#e0f2fe',
                                    color: '#0369a1',
                                    border: '1px solid #bae6fd'
                                  }}>
                                    SOLUTION: {bug.solution_type}
                                  </span>
                                )}

                                {/* Inter-Connected Clickable Source Test Badge */}
                                {bug.test_id && (
                                  <button
                                    onClick={() => navigateToEntity({ type: 'testcase', id: bug.test_id, pageCode: bug.page_code || details.page?.page_code })}
                                    title={`Navigate to Source Test Case ${bug.test_id} in Flow Test Cases Tab`}
                                    className="brain-link-badge"
                                    style={{
                                      backgroundColor: '#eff6ff',
                                      color: '#2563eb',
                                      border: '1px solid #bfdbfe',
                                      fontSize: '0.74rem'
                                    }}
                                  >
                                    🧪 Source Test: {bug.test_id} ↗
                                  </button>
                                )}
                              </div>

                              <h4 style={{ margin: '0.4rem 0 0 0', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)', lineHeight: '1.4' }}>
                                {bug.title}
                              </h4>
                            </div>

                            {/* Action Buttons: strictly SYMBOL ALONE per user instructions */}
                            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                              {!isSolved ? (
                                <button
                                  onClick={() => handleSolveBug(bug)}
                                  disabled={actionBugId === bug.bug_id}
                                  title="Verify and Mark as Solved (Updates status to SOLVED, logs date & time)"
                                  className="btn-sym btn-sym-approve"
                                  style={{ width: '40px', height: '40px' }}
                                >
                                  ✓
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleReopenBug(bug)}
                                  disabled={actionBugId === bug.bug_id}
                                  title="Reopen Defect as Unsolved (Updates status to UNSOLVED, logs date & time)"
                                  className="btn-sym btn-sym-unlock"
                                  style={{ width: '40px', height: '40px' }}
                                >
                                  🔓
                                </button>
                              )}

                              {/* View History Logs Modal Button (Symbol Alone with Counter) */}
                              <button
                                onClick={() => handleOpenBugLogsModal(bug)}
                                title={`View Defect Lifecycle History Logs (${bug.log_count || 1} records)`}
                                className="btn-sym btn-sym-logs"
                                style={{ height: '40px', padding: '0 0.75rem' }}
                              >
                                <span>📜</span>
                                <span style={{
                                  fontSize: '0.72rem',
                                  backgroundColor: '#2563eb',
                                  color: '#ffffff',
                                  padding: '0.1rem 0.4rem',
                                  borderRadius: '10px',
                                  fontWeight: 800
                                }}>
                                  {bug.log_count || 1}
                                </span>
                              </button>
                            </div>
                          </div>

                          {/* Date, Time & Lifecycle Meta Strip */}
                          <div style={{
                            backgroundColor: 'var(--bg-card, #ffffff)',
                            border: '1px solid var(--border-card, #e2e8f0)',
                            borderRadius: '10px',
                            padding: '0.7rem 1.1rem',
                            marginBottom: '1.25rem',
                            display: 'flex',
                            gap: '1.5rem',
                            flexWrap: 'wrap',
                            fontSize: '0.8rem',
                            color: 'var(--text-muted, #64748b)',
                            alignItems: 'center'
                          }}>
                            <div>
                              <span>📅 Created: </span>
                              <strong style={{ color: 'var(--text-heading, #0f172a)' }}>{new Date(bug.created_at).toLocaleString()}</strong>
                            </div>
                            <div>
                              <span>⏱️ Updated: </span>
                              <strong style={{ color: 'var(--text-heading, #0f172a)' }}>{new Date(bug.updated_at || bug.created_at).toLocaleString()}</strong>
                            </div>
                            {isSolved ? (
                              <div style={{ color: '#15803d', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                <span>✓ Solved:</span>
                                <strong>{new Date(bug.solved_at).toLocaleString()}</strong>
                                <span>by</span>
                                <strong style={{ color: '#0284c7' }}>{bug.solved_by || 'Authority'}</strong>
                              </div>
                            ) : (
                              <div style={{ color: '#b91c1c', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                <span>✕ Defect Status:</span>
                                <strong>Active Code Gap (Awaiting Fix)</strong>
                              </div>
                            )}
                          </div>

                          {/* Solved Resolution Banner */}
                          {isSolved && bug.resolution_notes && (
                            <div style={{
                              backgroundColor: 'var(--bg-card, #ffffff)',
                              border: '1px solid #bbf7d0',
                              borderRadius: '10px',
                              padding: '0.85rem 1.15rem',
                              marginBottom: '1.25rem',
                              fontSize: '0.86rem'
                            }}>
                              <div style={{ color: '#15803d', fontWeight: 800, fontSize: '0.75rem', textTransform: 'uppercase', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                <span>✓</span> VERIFIED RESOLUTION NOTES & ARCHITECTURAL FIX
                              </div>
                              <div style={{ color: '#14532d', lineHeight: '1.5' }}>
                                {bug.resolution_notes}
                              </div>
                            </div>
                          )}

                          {/* Standardized Reusable Solution Knowledge Pattern */}
                          <div style={{
                            backgroundColor: 'var(--bg-card, #ffffff)',
                            border: '1px solid var(--border-card, #e2e8f0)',
                            borderLeft: '4px solid #0284c7',
                            borderRadius: '10px',
                            padding: '1.1rem',
                            marginBottom: '1.25rem'
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span style={{ fontSize: '1.1rem' }}>🧠</span>
                                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase' }}>
                                  Standard AI Solution Knowledge Pattern:
                                </span>
                                <button
                                  onClick={() => navigateToEntity({ type: 'solution', id: bug.solution_id || 'SOL-001' })}
                                  title={`Navigate to Solution Pattern ${bug.solution_id || 'SOL-001'} in Solutions Tab`}
                                  className="brain-link-badge"
                                  style={{
                                    backgroundColor: '#eff6ff',
                                    color: '#0284c7',
                                    border: '1px solid #bae6fd',
                                    fontSize: '0.74rem'
                                  }}
                                >
                                  {bug.solution_id || 'SOL-001'} ↗
                                </button>
                              </div>
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted, #64748b)', backgroundColor: 'var(--bg-card-subtle, #f1f5f9)', padding: '0.2rem 0.55rem', borderRadius: '4px', border: '1px solid var(--border-card, #e2e8f0)' }}>
                                Scope: {bug.reusability_scope || 'GLOBAL_ALL_MASTERS'}
                              </span>
                            </div>

                            <h5 style={{ margin: '0 0 0.6rem 0', fontSize: '1rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                              {bug.solution_name || 'Standardized Fix Pattern'}
                            </h5>

                            {bug.fix_pattern_code && (
                              <div style={{ marginBottom: '0.6rem' }}>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted, #64748b)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                                  Reusable Fix Pattern Code:
                                </div>
                                <pre style={{
                                  backgroundColor: 'var(--bg-card-subtle, #f8fafc)',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '6px',
                                  padding: '0.75rem 1rem',
                                  color: '#0369a1',
                                  fontSize: '0.8rem',
                                  fontFamily: 'monospace',
                                  margin: 0,
                                  overflowX: 'auto',
                                  lineHeight: '1.45'
                                }}>
                                  {bug.fix_pattern_code}
                                </pre>
                              </div>
                            )}

                            {bug.best_practices && (
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary, #475569)', lineHeight: '1.45', marginTop: '0.4rem', borderLeft: '2px solid #7c3aed', paddingLeft: '0.65rem' }}>
                                <strong style={{ color: '#7c3aed' }}>AI Architectural Guidance: </strong>
                                {bug.best_practices}
                              </div>
                            )}
                          </div>

                          {/* Multi-Dimensional Traceability Tree */}
                          <div style={{
                            backgroundColor: 'var(--bg-card, #ffffff)',
                            border: '1px solid var(--border-card, #e2e8f0)',
                            borderRadius: '10px',
                            padding: '0.85rem 1rem',
                            marginBottom: '1.25rem',
                            display: 'flex',
                            gap: '1.25rem',
                            flexWrap: 'wrap',
                            fontSize: '0.8rem',
                            alignItems: 'center'
                          }}>
                            <div>
                              <span style={{ color: 'var(--text-muted, #64748b)' }}>Module: </span>
                              <button
                                onClick={() => setSelectedPageCode(bug.page_code)}
                                title={`Switch to Page Module ${bug.page_code}`}
                                className="brain-link-badge"
                                style={{
                                  backgroundColor: '#eff6ff',
                                  color: '#0284c7',
                                  border: '1px solid #bae6fd',
                                  fontSize: '0.74rem'
                                }}
                              >
                                🖥️ {bug.page_code} ↗
                              </button>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <span style={{ color: 'var(--text-muted, #64748b)' }}>Violates Rule: </span>
                              <button
                                onClick={() => navigateToEntity({ type: 'rule', id: bug.rule_id, pageCode: bug.page_code || details.page?.page_code })}
                                title={`Navigate to Rule ${bug.rule_id} in Rules Tab`}
                                className="brain-link-badge"
                                style={{
                                  backgroundColor: '#faf5ff',
                                  color: '#7c3aed',
                                  border: '1px solid #e9d5ff',
                                  fontSize: '0.74rem'
                                }}
                              >
                                ⚖️ {bug.rule_id} ↗
                              </button>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <span style={{ color: 'var(--text-muted, #64748b)' }}>Triggering Flow: </span>
                              <button
                                onClick={() => navigateToEntity({ type: 'flow', id: bug.flow_id, pageCode: bug.page_code || details.page?.page_code })}
                                title={`Navigate to Flow ${bug.flow_id} in Flows Tab`}
                                className="brain-link-badge"
                                style={{
                                  backgroundColor: '#f0fdf4',
                                  color: '#059669',
                                  border: '1px solid #bbf7d0',
                                  fontSize: '0.74rem'
                                }}
                              >
                                🌊 {bug.flow_id} ↗
                              </button>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <span style={{ color: 'var(--text-muted, #64748b)' }}>Test Assertion: </span>
                              <button
                                onClick={() => navigateToEntity({ type: 'testcase', id: bug.test_id, pageCode: bug.page_code || details.page?.page_code })}
                                title={`Navigate to Test Case ${bug.test_id} in QA Tab`}
                                className="brain-link-badge"
                                style={{
                                  backgroundColor: '#fffbeb',
                                  color: '#b45309',
                                  border: '1px solid #fde68a',
                                  fontSize: '0.74rem'
                                }}
                              >
                                🧪 {bug.test_id} ↗
                              </button>
                            </div>
                          </div>

                          {/* 4-Section Grid */}
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                            {/* Root Cause */}
                            <div style={{ backgroundColor: 'var(--bg-card, #ffffff)', border: '1px solid var(--border-card, #e2e8f0)', borderRadius: '10px', padding: '1rem' }}>
                              <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#dc2626', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                                🔍 Root Cause Analysis
                              </div>
                              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary, #334155)', lineHeight: '1.45' }}>
                                {bug.root_cause}
                              </p>
                            </div>

                            {/* Affected Files */}
                            <div style={{ backgroundColor: 'var(--bg-card, #ffffff)', border: '1px solid var(--border-card, #e2e8f0)', borderRadius: '10px', padding: '1rem' }}>
                              <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                                📁 Affected Files & Components
                              </div>
                              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #334155)', lineHeight: '1.45', fontFamily: 'monospace' }}>
                                {bug.affected_files.split(',').map((f, i) => (
                                  <div key={i} style={{ backgroundColor: 'var(--bg-card-subtle, #f1f5f9)', border: '1px solid var(--border-card, #e2e8f0)', padding: '0.2rem 0.5rem', borderRadius: '4px', marginBottom: '0.3rem' }}>
                                    {f.trim()}
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Business Impact */}
                            <div style={{ backgroundColor: 'var(--bg-card, #ffffff)', border: '1px solid var(--border-card, #e2e8f0)', borderRadius: '10px', padding: '1rem' }}>
                              <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#d97706', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                                ⚠️ Business & Ledger Impact
                              </div>
                              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary, #334155)', lineHeight: '1.45' }}>
                                {bug.business_impact}
                              </p>
                            </div>

                            {/* Recommended Solution */}
                            <div style={{ backgroundColor: 'var(--bg-card, #ffffff)', border: '1px solid var(--border-card, #e2e8f0)', borderRadius: '10px', padding: '1rem' }}>
                              <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                                💡 Recommended Solution / Fix Pattern
                              </div>
                              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary, #334155)', lineHeight: '1.45' }}>
                                {bug.solution_summary}
                              </p>
                            </div>
                          </div>

                          {/* Reproduction Steps & Behavior Diff */}
                          <div style={{ backgroundColor: 'var(--bg-card, #ffffff)', border: '1px solid var(--border-card, #e2e8f0)', borderRadius: '10px', padding: '1rem' }}>
                            <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--text-muted, #64748b)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                              📋 Reproduction Steps (from Positive Test Case)
                            </div>
                            <pre style={{ margin: '0 0 1rem 0', whiteSpace: 'pre-wrap', color: 'var(--text-secondary, #334155)', fontSize: '0.82rem', fontFamily: 'inherit', lineHeight: '1.45', backgroundColor: 'var(--bg-card-subtle, #f8fafc)', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-card, #e2e8f0)' }}>
                              {bug.reproduction_steps}
                            </pre>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                              <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '0.75rem' }}>
                                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#15803d', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
                                  ✓ Expected Behavior (Test Assertion)
                                </div>
                                <div style={{ fontSize: '0.82rem', color: '#14532d', lineHeight: '1.4' }}>
                                  {bug.expected_behavior}
                                </div>
                              </div>

                              <div style={{ backgroundColor: '#fee2e2', border: '1px solid #fecaca', borderRadius: '8px', padding: '0.75rem' }}>
                                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#b91c1c', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
                                  ✕ Observed Actual Behavior (Code Gap)
                                </div>
                                <div style={{ fontSize: '0.82rem', color: '#991b1b', lineHeight: '1.4' }}>
                                  {bug.observed_behavior}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: STANDARDIZED SOLUTION PATTERNS KNOWLEDGE BASE */}
            {activeTab === 'solutions' && (
              <div className="brain-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <span style={{ fontSize: '1.4rem' }}>🧠</span>
                      <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                        Standardized Problem Type ➔ Solution Type Knowledge Base (`solution_knowledge`)
                      </h3>
                    </div>
                    <p style={{ margin: '0.4rem 0 0 0', color: 'var(--text-muted, #64748b)', fontSize: '0.88rem', maxWidth: '950px', lineHeight: '1.5' }}>
                      Central AI and engineering solution library maintained directly in the DB. Whenever an architectural gap or bug arises across different modules, mapping standard <strong style={{ color: '#7c3aed' }}>Problem Types</strong> to established <strong style={{ color: '#0284c7' }}>Solution Types</strong> ensures AI assistants implement identical, battle-tested fixes consistently.
                    </p>
                  </div>

                  <span style={{
                    backgroundColor: '#ede9fe',
                    color: '#6d28d9',
                    border: '1px solid #ddd6fe',
                    padding: '0.4rem 0.85rem',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 800
                  }}>
                    {solutionsList.length} Verified Solutions in DB
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '1.5rem' }}>
                  {solutionsList.map(sol => (
                    <div
                      key={sol.solution_id}
                      id={`solution-${sol.solution_id}`}
                      className={highlightedId === sol.solution_id ? 'brain-focused-card' : ''}
                      style={{
                        backgroundColor: 'var(--bg-card, #ffffff)',
                        border: '1px solid var(--border-card, #e2e8f0)',
                        borderRadius: '14px',
                        padding: '1.5rem',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
                      }}
                    >
                      <div>
                        {/* Header Badges */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              navigateToEntity({ type: 'solution', id: sol.solution_id, pageCode: details.page?.page_code });
                            }}
                            title={`Solution ${sol.solution_id} (Click to focus)`}
                            className="brain-link-badge"
                            style={{
                              backgroundColor: '#2563eb',
                              color: '#fff',
                              fontSize: '0.82rem',
                              fontWeight: 800,
                              padding: '0.2rem 0.6rem',
                              borderRadius: '6px',
                              fontFamily: 'monospace',
                              cursor: 'pointer'
                            }}
                          >
                            🧠 {sol.solution_id} ↗
                          </button>

                          <span className="badge-approved-light">
                            ✓ {sol.status}
                          </span>
                        </div>

                        <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)', lineHeight: '1.35' }}>
                          {sol.solution_name}
                        </h4>

                        {/* Mapping Box: Problem Type ➔ Solution Type */}
                        <div style={{
                          backgroundColor: 'var(--bg-card-subtle, #f8fafc)',
                          border: '1px solid var(--border-card, #e2e8f0)',
                          borderRadius: '8px',
                          padding: '0.75rem',
                          marginBottom: '1rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.75rem',
                          flexWrap: 'wrap'
                        }}>
                          <div style={{ flex: 1, minWidth: '160px' }}>
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted, #64748b)', fontWeight: 700, textTransform: 'uppercase' }}>
                              Problem Type:
                            </div>
                            <div style={{ fontSize: '0.82rem', color: '#7c3aed', fontWeight: 800, fontFamily: 'monospace' }}>
                              {sol.problem_type}
                            </div>
                          </div>
                          <span style={{ color: '#94a3b8', fontSize: '1.1rem' }}>➔</span>
                          <div style={{ flex: 1, minWidth: '160px' }}>
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted, #64748b)', fontWeight: 700, textTransform: 'uppercase' }}>
                              Solution Type:
                            </div>
                            <div style={{ fontSize: '0.82rem', color: '#0284c7', fontWeight: 800, fontFamily: 'monospace' }}>
                              {sol.solution_type}
                            </div>
                          </div>
                        </div>

                        {/* Description */}
                        <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: 'var(--text-secondary, #334155)', lineHeight: '1.45' }}>
                          {sol.description}
                        </p>

                        {/* Fix Pattern Code */}
                        {sol.fix_pattern_code && (
                          <div style={{ marginBottom: '1rem' }}>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted, #64748b)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.3rem' }}>
                              Standard Fix Implementation Pattern:
                            </div>
                            <pre style={{
                              backgroundColor: 'var(--bg-card-subtle, #f8fafc)',
                              border: '1px solid #cbd5e1',
                              borderRadius: '6px',
                              padding: '0.75rem 1rem',
                              color: '#0369a1',
                              fontSize: '0.78rem',
                              fontFamily: 'monospace',
                              margin: 0,
                              overflowX: 'auto',
                              lineHeight: '1.4'
                            }}>
                              {sol.fix_pattern_code}
                            </pre>
                          </div>
                        )}

                        {/* Best Practices */}
                        {sol.best_practices && (
                          <div style={{
                            backgroundColor: '#ede9fe',
                            border: '1px solid #ddd6fe',
                            borderRadius: '8px',
                            padding: '0.75rem',
                            marginBottom: '1rem',
                            fontSize: '0.8rem',
                            color: '#5b21b6',
                            lineHeight: '1.45'
                          }}>
                            <strong>Architectural Best Practice: </strong>
                            {sol.best_practices}
                          </div>
                        )}

                        {/* Linked Defects using this Solution Pattern */}
                        {(() => {
                          const linkedBugs = (details.bugs || []).filter(b => b.solution_id === sol.solution_id);
                          if (linkedBugs.length === 0) return null;
                          return (
                            <div style={{ marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-card, #e2e8f0)', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted, #64748b)', fontWeight: 700 }}>Applied in Defect:</span>
                              {linkedBugs.map(lb => (
                                <button
                                  key={lb.bug_id}
                                  onClick={() => navigateToEntity({ type: 'bug', id: lb.bug_id })}
                                  title={`Navigate to Defect ${lb.bug_id} (${lb.status}) in Bug Knowledge Tab`}
                                  className="brain-link-badge"
                                  style={{
                                    backgroundColor: lb.status === 'SOLVED' ? '#ecfdf5' : '#fef2f2',
                                    color: lb.status === 'SOLVED' ? '#059669' : '#dc2626',
                                    border: lb.status === 'SOLVED' ? '1px solid #a7f3d0' : '1px solid #fecaca',
                                    fontSize: '0.72rem'
                                  }}
                                >
                                  🐛 {lb.bug_id} ({lb.status === 'SOLVED' ? '✓ Solved' : '✕ Unsolved'}) ↗
                                </button>
                              ))}
                            </div>
                          );
                        })()}
                      </div>

                      <div style={{ borderTop: '1px solid var(--border-card, #e2e8f0)', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted, #64748b)', marginTop: '0.75rem' }}>
                        <span>Scope: <strong style={{ color: 'var(--text-heading, #0f172a)' }}>{sol.reusability_scope}</strong></span>
                        <span>Updated: {new Date(sol.updated_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB CONTENT: ROLE PERMISSION MATRIX (RBAC) */}
            {activeTab === 'permissions' && (
              <div className="brain-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                      Role-Based Access Control (RBAC Matrix) for {details.page?.page_name}
                    </h3>
                    <p style={{ margin: '0.35rem 0 0 0', color: 'var(--text-muted, #64748b)', fontSize: '0.88rem' }}>
                      Defines role-level authorizations (View, Create, Edit, Delete, Approve) and field-level restrictions for this screen.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <span className="badge-approved-light">
                      {details.permissions?.length || 0} Roles Configured
                    </span>
                  </div>
                </div>

                <div className="brain-table-container">
                  <table className="brain-table-light">
                    <thead>
                      <tr>
                        <th style={{ padding: '0.75rem 0.6rem', width: '160px' }}>Role Name</th>
                        <th style={{ padding: '0.75rem 0.6rem', width: '70px', textAlign: 'center' }}>View</th>
                        <th style={{ padding: '0.75rem 0.6rem', width: '70px', textAlign: 'center' }}>Create</th>
                        <th style={{ padding: '0.75rem 0.6rem', width: '70px', textAlign: 'center' }}>Edit</th>
                        <th style={{ padding: '0.75rem 0.6rem', width: '70px', textAlign: 'center' }}>Delete</th>
                        <th style={{ padding: '0.75rem 0.6rem', width: '80px', textAlign: 'center' }}>Approve</th>
                        <th style={{ padding: '0.75rem 0.6rem', minWidth: '220px' }}>Field-Level Restrictions</th>
                        <th style={{ padding: '0.75rem 0.6rem', minWidth: '220px' }}>Operational Notes</th>
                        <th style={{ padding: '0.75rem 0.6rem', width: '90px', textAlign: 'center' }}>Specification</th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.permissions?.map(p => {
                        const current = editedPermissions[p.perm_id] || p;
                        const isSaving = savingPermId === p.perm_id;

                        const renderPermBadge = (val) => {
                          const allowed = !!val;
                          return (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: '0.2rem 0.55rem',
                                borderRadius: '6px',
                                fontSize: '0.8rem',
                                fontWeight: 800,
                                backgroundColor: allowed ? '#dcfce7' : '#f1f5f9',
                                color: allowed ? '#15803d' : '#94a3b8',
                                border: allowed ? '1px solid #86efac' : '1px solid #e2e8f0'
                              }}
                              title={allowed ? 'Action Allowed in AI Specification' : 'Action Restricted / Denied'}
                            >
                              {allowed ? '✓' : '✕'}
                            </span>
                          );
                        };

                        return (
                          <tr key={p.perm_id}>
                            <td style={{ padding: '0.85rem 0.6rem' }}>
                              <span style={{
                                backgroundColor: '#ede9fe',
                                color: '#6d28d9',
                                padding: '0.25rem 0.55rem',
                                borderRadius: '4px',
                                fontWeight: 700,
                                fontSize: '0.8rem',
                                border: '1px solid #ddd6fe'
                              }}>
                                {p.role_name}
                              </span>
                            </td>

                            <td style={{ padding: '0.85rem 0.6rem', textAlign: 'center' }}>
                              {renderPermBadge(p.can_view)}
                            </td>

                            <td style={{ padding: '0.85rem 0.6rem', textAlign: 'center' }}>
                              {renderPermBadge(p.can_create)}
                            </td>

                            <td style={{ padding: '0.85rem 0.6rem', textAlign: 'center' }}>
                              {renderPermBadge(p.can_update)}
                            </td>

                            <td style={{ padding: '0.85rem 0.6rem', textAlign: 'center' }}>
                              {renderPermBadge(p.can_delete)}
                            </td>

                            <td style={{ padding: '0.85rem 0.6rem', textAlign: 'center' }}>
                              {renderPermBadge(p.can_approve)}
                            </td>

                            <td style={{ padding: '0.85rem 0.6rem', fontSize: '0.83rem', color: p.field_restrictions ? '#1e293b' : '#94a3b8', lineHeight: 1.4 }}>
                              {p.field_restrictions || <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>None</span>}
                            </td>

                            <td style={{ padding: '0.85rem 0.6rem', fontSize: '0.83rem', color: p.notes ? '#475569' : '#94a3b8', lineHeight: 1.4 }}>
                              {p.notes || <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>—</span>}
                            </td>

                            <td style={{ padding: '0.85rem 0.6rem', textAlign: 'center' }}>
                              <span style={{
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                padding: '0.2rem 0.5rem',
                                borderRadius: '4px',
                                backgroundColor: '#eff6ff',
                                color: '#2563eb',
                                border: '1px solid #bfdbfe'
                              }} title="Authoritative Specification Locked">
                                LOCKED
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB CONTENT: RELATIONSHIP MAP */}
            {activeTab === 'mapping' && (
              <div className="brain-card">
                <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                  Traceability Matrix (`brain_relationship_map`)
                </h3>
                <p style={{ margin: '0 0 1.5rem 0', color: 'var(--text-muted, #64748b)', fontSize: '0.88rem' }}>
                  Unified link connecting Page Code → Business Rule → Flow ID → Physical Code Reference.
                </p>

                <div className="brain-table-container">
                  <table className="brain-table-light">
                    <thead>
                      <tr>
                        <th style={{ padding: '0.75rem 0.6rem' }}>Map ID</th>
                        <th style={{ padding: '0.75rem 0.6rem' }}>Page Code</th>
                        <th style={{ padding: '0.75rem 0.6rem' }}>Rule ID</th>
                        <th style={{ padding: '0.75rem 0.6rem' }}>Flow ID</th>
                        <th style={{ padding: '0.75rem 0.6rem' }}>Handler Function</th>
                        <th style={{ padding: '0.75rem 0.6rem' }}>Module Path</th>
                        <th style={{ padding: '0.75rem 0.6rem' }}>Trace Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.mapping?.map(m => (
                        <tr key={m.map_id}>
                          <td style={{ padding: '0.85rem 0.6rem', color: 'var(--text-muted, #64748b)', fontFamily: 'monospace' }}>{m.map_id}</td>
                          <td style={{ padding: '0.85rem 0.6rem', color: '#2563eb', fontWeight: 700 }}>{m.page_code}</td>
                          <td style={{ padding: '0.85rem 0.6rem' }}>
                            {m.rule_id ? (
                              <button
                                onClick={() => navigateToEntity({ type: 'rule', id: m.rule_id })}
                                title={`Navigate to Rule ${m.rule_id} in Rules Tab`}
                                className="brain-link-badge"
                                style={{
                                  backgroundColor: '#ede9fe',
                                  color: '#6d28d9',
                                  border: '1px solid #ddd6fe',
                                  fontSize: '0.74rem'
                                }}
                              >
                                ⚖️ {m.rule_id} ↗
                              </button>
                            ) : (
                              <span style={{ color: '#94a3b8' }}>—</span>
                            )}
                          </td>
                          <td style={{ padding: '0.85rem 0.6rem' }}>
                            {m.flow_id ? (
                              <button
                                onClick={() => navigateToEntity({ type: 'flow', id: m.flow_id })}
                                title={`Navigate to Flow ${m.flow_id} in Flows Tab`}
                                className="brain-link-badge"
                                style={{
                                  backgroundColor: '#f0fdf4',
                                  color: '#059669',
                                  border: '1px solid #bbf7d0',
                                  fontSize: '0.74rem'
                                }}
                              >
                                🌊 {m.flow_id} ↗
                              </button>
                            ) : (
                              <span style={{ color: '#94a3b8' }}>—</span>
                            )}
                          </td>
                          <td style={{ padding: '0.85rem 0.6rem', color: '#d97706', fontWeight: 600 }}>{m.function_name || '—'}</td>
                          <td style={{ padding: '0.85rem 0.6rem', color: 'var(--text-secondary, #334155)', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                            {m.module_path || '—'}
                          </td>
                          <td style={{ padding: '0.85rem 0.6rem', color: 'var(--text-muted, #64748b)' }}>{m.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>
        )}

        {/* LOGS & AUDIT TRAIL POP-UP MODAL (Unified for Pages, Fields, Flows, Test Cases & Bugs) */}
        {logModalTarget && (
          <div className="brain-modal-overlay">
            <div className="brain-modal-content">
              {/* Modal Header */}
              <div className="brain-modal-header">
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 700, textTransform: 'uppercase' }}>
                    {logModalTarget.type === 'SYSTEM' ? 'OVERALL PRODUCT DESCRIPTION AUDIT LOG' : logModalTarget.type === 'PAGE' ? 'PAGE BUSINESS PURPOSE AUDIT LOG' : logModalTarget.type === 'FIELD' ? 'FIELD REASONING AUDIT LOG' : logModalTarget.type === 'FLOW' ? 'FLOW SPECIFICATION AUDIT LOG' : logModalTarget.type === 'TEST' ? 'FLOW TEST CASE AUDIT LOG' : 'BUG DEFECT LIFECYCLE AUDIT LOG'}
                  </div>
                  <h3 style={{ margin: '0.2rem 0 0 0', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                    {logModalTarget.type === 'SYSTEM' ? (logModalTarget.item.product_name || 'Wall-Dec ERP System') : logModalTarget.type === 'PAGE' ? logModalTarget.item.page_name : logModalTarget.type === 'FIELD' ? logModalTarget.item.field_name : logModalTarget.item.flow_name ? logModalTarget.item.flow_name : logModalTarget.item.title || logModalTarget.item.test_title}{' '}
                    <span style={{ color: 'var(--text-muted, #64748b)', fontSize: '0.9rem', fontWeight: 400 }}>
                      ({logModalTarget.type === 'SYSTEM' ? 'SYSTEM-OVERVIEW' : logModalTarget.type === 'PAGE' ? logModalTarget.item.page_code : logModalTarget.type === 'FIELD' ? logModalTarget.item.field_id : logModalTarget.type === 'FLOW' ? logModalTarget.item.flow_id : logModalTarget.type === 'TEST' ? logModalTarget.item.test_id : logModalTarget.item.bug_id})
                    </span>
                  </h3>
                  {logModalTarget.type === 'BUG' && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #475569)', marginTop: '0.2rem' }}>
                      <span style={{ color: '#7c3aed', fontWeight: 700 }}>Problem: {logModalTarget.item.problem_type}</span> • <span style={{ color: '#0284c7', fontWeight: 700 }}>Solution: {logModalTarget.item.solution_type}</span>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setLogModalTarget(null)}
                  style={{
                    backgroundColor: 'var(--bg-card-subtle, #f1f5f9)',
                    border: '1px solid var(--border-card, #e2e8f0)',
                    color: 'var(--text-secondary, #475569)',
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  ✕
                </button>
              </div>

              {/* Modal Body / History List */}
              <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
                {loadingLogs ? (
                  <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted, #64748b)' }}>Loading log history...</div>
                ) : logData.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted, #64748b)' }}>No modification logs recorded yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {logData.map((log) => {
                      const isApprove = log.action_type === 'APPROVED' || log.action_type === 'SOLVED';
                      const isReject = log.action_type === 'REJECTED';
                      const isReopen = log.action_type === 'REOPENED';
                      const currentText = log.new_description || log.new_text || log.new_purpose;
                      const previousText = log.previous_description || log.previous_text || log.previous_purpose;

                      return (
                        <div
                          key={log.log_id}
                          style={{
                            border: '1px solid var(--border-card, #e2e8f0)',
                            backgroundColor: 'var(--bg-card-subtle, #f8fafc)',
                            borderRadius: '10px',
                            padding: '1rem'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                padding: '0.2rem 0.5rem',
                                borderRadius: '4px',
                                backgroundColor: isApprove ? '#dcfce7' : isReject ? '#fee2e2' : isReopen ? '#fef3c7' : '#eff6ff',
                                color: isApprove ? '#15803d' : isReject ? '#b91c1c' : isReopen ? '#b45309' : '#2563eb',
                                border: isApprove ? '1px solid #86efac' : isReject ? '1px solid #fca5a5' : isReopen ? '1px solid #fcd34d' : '1px solid #bfdbfe'
                              }}>
                                {log.action_type}
                              </span>

                              {log.new_status && (
                                <span style={{
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  padding: '0.15rem 0.45rem',
                                  borderRadius: '4px',
                                  backgroundColor: 'var(--bg-card, #ffffff)',
                                  color: 'var(--text-secondary, #475569)',
                                  border: '1px solid var(--border-card, #e2e8f0)'
                                }}>
                                  {log.previous_status ? `${log.previous_status} ➔ ${log.new_status}` : `Initial: ${log.new_status}`}
                                </span>
                              )}
                            </div>

                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #64748b)' }}>
                              📅 {new Date(log.created_at).toLocaleString()}
                            </span>
                          </div>

                          {logModalTarget.type === 'BUG' ? (
                            <div>
                              {log.notes && (
                                <div style={{ backgroundColor: 'var(--bg-card, #ffffff)', border: '1px solid var(--border-card, #e2e8f0)', padding: '0.65rem 0.85rem', borderRadius: '6px', lineHeight: '1.45', fontSize: '0.85rem', color: 'var(--text-main, #1e293b)' }}>
                                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted, #64748b)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                                    Resolution & Audit Notes:
                                  </div>
                                  {log.notes}
                                </div>
                              )}
                            </div>
                          ) : (
                            <>
                              <div style={{ fontSize: '0.88rem', color: 'var(--text-main, #1e293b)', marginBottom: '0.5rem' }}>
                                {currentText ? (
                                  <div style={{ backgroundColor: 'var(--bg-card, #ffffff)', border: '1px solid var(--border-card, #e2e8f0)', padding: '0.6rem 0.75rem', borderRadius: '6px', lineHeight: '1.4' }}>
                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted, #64748b)', fontWeight: 700, marginBottom: '0.2rem' }}>
                                      {logModalTarget.type === 'SYSTEM' ? 'LOGGED PRODUCT DESCRIPTION / OPINION:' : logModalTarget.type === 'PAGE' ? 'LOGGED PAGE BUSINESS PURPOSE:' : logModalTarget.type === 'FIELD' ? 'LOGGED BUSINESS REASON:' : logModalTarget.type === 'FLOW' ? 'LOGGED FLOW SPECIFICATION DESCRIPTION:' : 'LOGGED EXPECTED RESULT:'}
                                    </div>
                                    {currentText}
                                  </div>
                                ) : (
                                  <span style={{ color: '#94a3b8' }}>No text recorded</span>
                                )}
                              </div>

                              {previousText && (
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', marginTop: '0.4rem', borderLeft: '2px solid #cbd5e1', paddingLeft: '0.5rem' }}>
                                  Previous: {previousText}
                                </div>
                              )}
                            </>
                          )}

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.65rem', fontSize: '0.75rem', color: 'var(--text-muted, #64748b)' }}>
                            <span>Action By: <strong style={{ color: '#2563eb' }}>{log.action_by}</strong></span>
                            {logModalTarget.type !== 'BUG' && log.notes && <span>Notes: {log.notes}</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="brain-modal-footer">
                <button
                  onClick={() => setLogModalTarget(null)}
                  style={{
                    padding: '0.5rem 1.25rem',
                    backgroundColor: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Close History
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
