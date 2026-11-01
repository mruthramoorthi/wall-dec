import request from './client.js';

export const getBrainSummary = () => request('/brain/summary');
export const getBrainPages = (type = '') => request(`/brain/pages${type ? `?type=${type}` : ''}`);
export const getBrainPageDetails = (pageCode) => request(`/brain/pages/${pageCode}`);
export const getBrainRelationships = () => request('/brain/relationships');

// Page Purpose / Description Management, Approvals & Logs
export const updatePagePurpose = (pageCode, data) =>
  request(`/brain/pages/${pageCode}/purpose`, { method: 'PUT', body: data });

export const approvePagePurpose = (pageCode, data = {}) =>
  request(`/brain/pages/${pageCode}/approve`, { method: 'POST', body: data });

export const rejectPagePurpose = (pageCode, data = {}) =>
  request(`/brain/pages/${pageCode}/reject`, { method: 'POST', body: data });

export const getPageLogs = (pageCode) =>
  request(`/brain/pages/${pageCode}/logs`);

// Page Field Purpose Management, Approvals & Logs
export const updateFieldPurpose = (fieldId, data) => 
  request(`/brain/fields/${fieldId}/purpose`, { method: 'PUT', body: data });

export const approveFieldPurpose = (fieldId, data = {}) => 
  request(`/brain/fields/${fieldId}/approve`, { method: 'POST', body: data });

export const rejectFieldPurpose = (fieldId, data = {}) => 
  request(`/brain/fields/${fieldId}/reject`, { method: 'POST', body: data });

export const getFieldLogs = (fieldId) => 
  request(`/brain/fields/${fieldId}/logs`);

// Flow Description Management, Approvals & Logs
export const updateFlowDescription = (flowId, data) =>
  request(`/brain/flows/${flowId}/description`, { method: 'PUT', body: data });

export const approveFlowDescription = (flowId, data = {}) =>
  request(`/brain/flows/${flowId}/approve`, { method: 'POST', body: data });

export const rejectFlowDescription = (flowId, data = {}) =>
  request(`/brain/flows/${flowId}/reject`, { method: 'POST', body: data });

export const getFlowLogs = (flowId) =>
  request(`/brain/flows/${flowId}/logs`);

// Flow Test Cases Management, Approvals & Logs
export const updateTestCase = (testId, data) =>
  request(`/brain/test-cases/${testId}`, { method: 'PUT', body: data });

export const approveTestCase = (testId, data = {}) =>
  request(`/brain/test-cases/${testId}/approve`, { method: 'POST', body: data });

export const rejectTestCase = (testId, data = {}) =>
  request(`/brain/test-cases/${testId}/reject`, { method: 'POST', body: data });

export const getTestCaseLogs = (testId) =>
  request(`/brain/test-cases/${testId}/logs`);

// Bug Knowledge Lifecycle & Logs
export const solveBug = (bugId, data = {}) =>
  request(`/brain/bugs/${bugId}/solve`, { method: 'POST', body: data });

export const reopenBug = (bugId, data = {}) =>
  request(`/brain/bugs/${bugId}/reopen`, { method: 'POST', body: data });

export const getBugLogs = (bugId) =>
  request(`/brain/bugs/${bugId}/logs`);

export const getAllBugs = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/brain/bugs${query ? `?${query}` : ''}`);
};

// Solution Knowledge Base
export const getSolutionKnowledge = () =>
  request('/brain/solutions');

// Role Permissions (RBAC Matrix)
export const updateRolePermission = (permId, data) =>
  request(`/brain/permissions/${permId}`, { method: 'PUT', body: data });

// Overall System Product Overview Management & Logs
export const getSystemOverview = () =>
  request('/brain/overview');

export const updateSystemOverviewPurpose = (data) =>
  request('/brain/overview/purpose', { method: 'PUT', body: data });

export const approveSystemOverviewPurpose = (data = {}) =>
  request('/brain/overview/approve', { method: 'POST', body: data });

export const rejectSystemOverviewPurpose = (data = {}) =>
  request('/brain/overview/reject', { method: 'POST', body: data });

export const getSystemOverviewLogs = () =>
  request('/brain/overview/logs');

// Scope Guard, Code Index, Drift Check & Decisions
export const getPageCodeIndex = (pageCode) =>
  request(`/brain/pages/${pageCode}/code-index`);

export const lockPageCodeIndex = (pageCode) =>
  request(`/brain/pages/${pageCode}/code-index/lock`, { method: 'POST' });

export const checkPageDrift = (pageCode) =>
  request(`/brain/pages/${pageCode}/code-index/drift-check`);

export const getPageScenarios = (pageCode) =>
  request(`/brain/pages/${pageCode}/scenarios`);

export const getPageDecisions = (pageCode) =>
  request(`/brain/pages/${pageCode}/decisions`);

export const submitDecision = (pageCode, data) =>
  request(`/brain/pages/${pageCode}/decisions`, { method: 'POST', body: data });

export const getPageScopeLog = (pageCode) =>
  request(`/brain/pages/${pageCode}/scope-log`);

export const addScopeLogItem = (pageCode, data) =>
  request(`/brain/pages/${pageCode}/scope-log`, { method: 'POST', body: data });

export const getBrainProgress = () =>
  request('/brain/progress');



