---
name: software-ai-brain
description: >-
  Guides the end-to-end design, generation, and governance of an enterprise Software AI Brain
  for ERPs and web applications. Use this skill whenever creating, extending, or reverse-engineering
  an AI Brain, cataloging page dictionaries, capturing intrinsic field structural behaviors
  (length, format patterns like XXXX0YYYYYY, regex, anatomical breakdown), tracking mathematical formulas
  and cross-field dependencies, configuring role-based permissions (RBAC), defining business purposes,
  mapping workflows, generating positive bug test cases, managing solutions knowledge, and implementing
  human-in-the-loop approval locking.
---

# Software AI Brain Engineering & Governance Skill

This skill teaches the agent how to architect, build, populate, and govern a **Software AI Brain** for any web application or ERP system.

The Software AI Brain is not a generic summary document; it is a **living, machine-readable, human-governed relational knowledge system** that models the software's structural reality, business justifications, behavioral rules, computational formulas, role access policies, workflows, test cases, bugs, and reusable solution patterns.

---

## 0. Prime Directive: Pure Business Reality & Technology Agnosticism

The Software AI Brain is **strictly and completely technology-agnostic**.

### What the Brain MUST NEVER Care About:
- **Frameworks & Architectures:** React, Vue, Angular, MVC, SPA, SSR, microservices, or monoliths.
- **Programming Languages or Versions:** PHP 7 vs 8, Node.js 18 vs 20, Python, Java, Go, C#.
- **Infrastructure & Configurations:** Webpack, Vite, Docker, Nginx, server ports, environment variables, or dev tooling.
- **Software/Framework Limitations:** Route loaders, state management libraries (Redux/Zustand), ORM quirks, or CSS framework syntax.

### What the Brain CARES ABOUT (Business & Operational Reality Only):
1. **Business Rules & Logic:** What the enterprise legally, operationally, and commercially permits or forbids (e.g., *"No invoice can be generated without an approved commercial bank account"*).
2. **Intrinsic Field Standards:** Universal structural behaviors independent of software (e.g., *"IFSC is 11 chars: 4 bank code + constant 0 + 6 branch code"*).
3. **Business Formulas & Math:** Real-world arithmetic (e.g., `total_sqft = width_ft * height_ft`, `net_total = subtotal - discount + tax`, `closing_balance = opening_balance + credits - debits`).
4. **Human Workflows:** The actual operational sequence of steps a human operator, department, or business role performs to achieve an outcome.
5. **Business Roles & Governance Authority:** Who (Super Admin, Finance Manager, Cashier, Operator) holds legal/operational authority to view, create, edit, delete, or approve actions.

> **The Rewrite Rule:** If the software application is rewritten tomorrow from React/Node to Python, Flutter, Java, or an iOS/Android native app, **the Software AI Brain remains 100% identical and unchanged**, because business rules, calculation math, field standards, and human operations do not depend on programming syntax.

---

## 1. Core Architecture Principles

### A. The Dual-Truth Knowledge Model
For every element (pages, fields, workflows):
1. **Intrinsic Structural Truth (Technical Reality)**:
   - What the field/page structurally *is*, independent of any business opinion.
   - For fields: format mask (e.g. `XXXX0YYYYYY`), exact character length, character sets (alphanumeric, numeric, hex), constant characters (e.g. `0` at 5th position for IFSC), regex patterns, benchmark examples, and part-by-part anatomical breakdown.
2. **Business Purpose (Human Ground Truth)**:
   - *Why* the organization, ledger, or user needs this field or workflow.
   - Separated into **AI Suggestion** (initial draft) and **Human Description** (authoritative).

### B. Mathematical Formulas & Cross-Field Dependencies
- Beyond static validation, enterprise systems calculate derived values from adjacent fields (e.g., `total_sqft = width_ft * height_ft`, `tax_amount = round(base_amount * gst_rate / 100, 2)`).
- When a field is computed:
  - Set `is_computed = 1`.
  - Record the exact equation in `computation_formula`.
  - Catalog the input dependencies in `dependent_fields` (comma-separated).

### C. Role-Based Access Control (RBAC Matrix)
- Every master page and workflow must document role-level authorizations:
  - Actions: `can_view`, `can_create`, `can_update`, `can_delete`, `can_approve`.
  - Field-level restrictions (e.g. *"Cannot modify opening_balance after initialization"*).
  - Explicit operational notes for each enterprise persona (`SUPER_ADMIN`, `FINANCE_MANAGER`, `SALES_EXECUTIVE`, `OPERATOR`, etc.).

### D. Human Authority & Approval Locking
- Records have lifecycle states: `DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `REJECTED`.
- **Read-Only Lock:** Once marked `APPROVED` by a human authority, the record becomes strictly immutable in the backend (HTTP 403 on edit attempts) and renders read-only in the UI.
- **Reopen / Unlock:** Only an explicit rejection/unlock action (`🔓`) returns it to `REJECTED`/`PENDING_APPROVAL` for further edits.
- **Symbol-Only UI Rule:** Action buttons must use clean symbols alone without text labels:
  - `💾` Save / Submit
  - `✓` Approve & Lock
  - `✕` Reject / Request Revision
  - `🔓` Unlock / Reopen
  - `📜` Audit History Logs

### E. Full Auditability
Every modification, approval, and rejection must write a historical log entry into dedicated audit tables (`*_logs`) with:
- Previous value, new value, action performed (`UPDATE`, `APPROVE`, `REJECT`, `UNLOCK`), actor identifier, and timestamp.

---

## 2. Database Schema Standard (`software_ai_brain`)

The Brain database must be structured with the following relational tables:

```text
software_ai_brain/
├── pages                  # Master pages, routes, AI & human descriptions, approval status
├── page_logs              # Historical audit logs for page purpose changes
├── page_fields            # Field dictionary, intrinsic structural behaviors, formulas, business purpose
├── page_field_logs        # Audit logs for field modifications and approvals
├── page_rules             # Business and operational rules
├── page_relationships     # Foreign keys and data dependencies
├── page_role_permissions  # RBAC Matrix: Role authorizations and field restrictions
├── page_flows             # Step-by-step user workflows and navigation logic
├── flow_logs              # Audit logs for flow description changes
├── flow_test_cases        # Positive & negative test cases with expected assertions
├── test_case_logs         # Audit logs for test case changes
├── page_bugs              # Bug tracking linked to test cases, problem types, and solution types
├── bug_logs               # Audit logs for bug status and resolution changes
└── solution_knowledge     # Reusable solution templates matched to problem types
```

For the complete SQL creation script, see [database-schema.sql](./references/database-schema.sql).

---

## 3. Protocol: Capturing Intrinsic Field Structural Behaviors & Formulas

### Critical Rule for Field Standards
> **Never store vague or purely superficial validation strings** (e.g., just *"required text"*).
> Every field must be analyzed for its **underlying standard format, length, character composition, computational formulas, and anatomical breakdown**.
> If a field's standard is unknown or ambiguous during Brain creation, **STOP and ask the user** or prompt them immediately via the Brain UI.

### Standard Field Structure Specification Checklist:
Every field in `page_fields` must capture:
1. `format_pattern`: The standard format mask (e.g., `XXXX0YYYYYY`, `username@bankhandle`, `8-4-4-4-12 hex string`, `9 to 18 Digits Numeric`).
2. `character_rules`: Precise length and character set rules (e.g., `Exactly 11 characters, Alphanumeric (uppercase letters and digits)`).
3. `structural_behavior`: Detailed anatomical breakdown of what each position or segment signifies:
   - *Example (IFSC):* Length: Exactly 11 characters long. Type: Alphanumeric. Format: `XXXX0YYYYYY`. Breakdown: First 4 characters (`XXXX`) are alphabetic representing bank code; 5th character is strictly constant zero `0`; Last 6 characters (`YYYYYY`) are alphanumeric branch code.
4. `regex_pattern`: Formal regex pattern (e.g., `^[A-Z]{4}0[A-Z0-9]{6}$`).
5. `example_value`: Benchmark realistic sample (e.g., `HDFC0001234`).
6. `is_computed`: Flag (`1` or `0`) indicating whether the field is derived dynamically.
7. `computation_formula`: Exact mathematical formula (e.g., `width_ft * height_ft`).
8. `dependent_fields`: Comma-separated list of inputs needed for computation.

For a library of common industry standard field definitions (GSTIN, PAN, UPI, IFSC, UUID, etc.), refer to [field-standards.md](./references/field-standards.md).

---

## 4. Protocol: Workflow, Test Cases & Positive Bug Governance

1. **Flow Definitions (`page_flows`)**:
   - Model the exact sequence of actions a user performs (e.g., setup, form input, validation, API submission, ledger entry).
   - Display AI description and human description separately.
2. **Flow Test Cases (`flow_test_cases`)**:
   - Provide concrete test scenarios with initial conditions and strict expected assertions.
   - Include both positive (happy path) and negative (boundary/error) scenarios.
3. **Positive Bugs & Bug Lifecycle (`page_bugs`)**:
   - If a test case reveals an edge-case discrepancy or requires an explicit solution pattern, catalog it as a bug.
   - Record `problem_type` and `solution_type`.
   - Maintain lifecycle status: `UNSOLVED` (red) vs. `SOLVED` (green).
4. **Solution Knowledge Engine (`solution_knowledge`)**:
   - Maintain a repository of known solution patterns for repeated problem types.
   - When a bug occurs, query `solution_knowledge` to retrieve proven solutions so the AI and engineers apply consistent fixes.

---

## 5. Protocol: Frontend Light Theme & UI Guidelines

When building the Brain UI:
- **Theme:** Clean, modern enterprise Light Mode (`#ffffff`, `#f5f6f8`, `#e2e8f0`, `#0f172a`).
- **Completeness Banner:** Display a prominent banner at the top of the fields view:
  - If any fields lack structural behaviors, show an amber alert:
    `⚠️ X Field(s) Missing Intrinsic Structural Behavior. Define base standards.`
  - If complete, show green confirmation:
    `📐 Intrinsic Field Standards Active: All fields maintain structural behavioral standards.`
- **Action Buttons:** Must use symbols alone (`💾`, `✓`, `✕`, `🔓`, `📜`) with tooltip titles.
- **Drawer / Inline Editor:** Provide an expandable editor (`📐 Edit Standard & Breakdown`) allowing human authorities to calibrate format masks, formulas, regexes, and anatomical breakdowns.
- **RBAC Matrix Tab:** Include a dedicated `Role Permissions` tab to visualize and toggle View, Create, Edit, Delete, and Approve permissions with field restrictions.

---

## 6. Execution Runbook: Creating a New Software AI Brain

When the user asks to build or extend an AI Brain:

1. **Step 1: Discover & Map Codebase**:
   - Inspect database tables, models, and routes in the target project.
   - Identify master screens, child screens, and API endpoints.
2. **Step 2: Initialize Brain Database**:
   - Run the migration script to create `software_ai_brain` and tables.
3. **Step 3: Populate Pages, Fields, Formulas & Permissions**:
   - Insert records into `pages`.
   - For every field, identify its intrinsic standard. If standard is uncertain, ask the user.
   - Catalog mathematical formulas (`is_computed`, `computation_formula`, `dependent_fields`).
   - Define role permissions in `page_role_permissions`.
4. **Step 4: Map Workflows & Test Cases**:
   - Document standard operator flows.
   - Generate test cases with expected assertions and positive bug scenarios.
5. **Step 5: Connect Backend API & Frontend UI**:
   - Implement read/update/approve/reject/log endpoints with 403 lock protections.
   - Provide the light-mode UI with symbol-only buttons, formula badges, and RBAC matrix table.
6. **Step 6: Build & Verify**:
   - Compile frontend (`npm run build`).
   - Validate API endpoints and database audit logging.
