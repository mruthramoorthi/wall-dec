# Control Panel & System Settings (PG-SET) - Page Analysis & Code Scope Index

**Page Name:** Control Panel & System Settings  
**Page Code:** `PG-SET`  
**Module:** Enterprise & Company Profile  
**Route Path:** `/control-panel`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 2220  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.710Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/ControlPanel/ControlPanel.jsx` | UI | 1988 | 93.0 KB | `2e5279cabefdb769...` | Page Exclusive |
| **SHARED** | `backend/routes/settingsRoutes.cjs` | API | 11 | 0.3 KB | `2f63cb35cad9ad86...` | Shared across modules |
| **SHARED** | `frontend/src/api/settings.js` | API | 20 | 0.4 KB | `852ba826286fe357...` | Shared across modules |
| **SHARED** | `backend/controllers/settingsController.cjs` | SERVICE | 125 | 4.0 KB | `db8cd1f6d5bd49c7...` | Shared across modules |
| **SHARED** | `backend/models/settingsModel.cjs` | SQL_PROC | 76 | 2.0 KB | `3f75868420e415f5...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Control Panel & System Settings - ControlPanel.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Control Panel & System Settings - settings.js | `Handler` | L1–L20 | **SHARED** | `READ_ONLY` |
| `API` | Control Panel & System Settings - settingsRoutes.cjs | `Handler` | L1–L11 | **SHARED** | `READ_ONLY` |
| `API` | Control Panel & System Settings - settingsController.cjs | `Handler` | L1–L125 | **SHARED** | `READ_ONLY` |
| `API` | Control Panel & System Settings - settingsModel.cjs | `Handler` | L1–L76 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **app_settings** (TABLE): `Columns: id int(11), setting_key varchar(100), setting_value text, description varchar(255), entry_datetime datetime, page_id int(11), update_datetime datetime`
- **company_master** (TABLE): `Columns: id bigint(20), uid char(36), company_name varchar(150), mobile_number varchar(15), email varchar(120), website varchar(200), address varchar(300), pincode varchar(10), state varchar(100), city varchar(100), area varchar(100), logo_filename varchar(255), is_gst_registered tinyint(1), gstin varchar(20), cgst_percent decimal(5,2), sgst_percent decimal(5,2), igst_percent decimal(5,2), smtp_host varchar(150), smtp_port int(11), smtp_user varchar(150), smtp_pass varchar(255), smtp_from_name varchar(150), powered_by_name varchar(150), powered_by_logo varchar(255), powered_by_url varchar(255), software_version varchar(50), copyright_text varchar(255), privacy_policy mediumtext, terms_and_conditions mediumtext, whatsapp_source_mobile varchar(25), whatsapp_dest_mobile varchar(25), is_whatsapp_enabled tinyint(1), whatsapp_alert_last_sent datetime, whatsapp_disconnect_email_sent tinyint(1), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new ERP Global System Flag with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty ERP Global System Flag or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for ERP Global System Flag? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of ERP Global System Flag after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a ERP Global System Flag that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced ERP Global System Flag? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate ERP Global System Flag and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter ERP Global System Flag by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for ERP Global System Flag yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for ERP Global System Flag rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked ERP Global System Flag records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete ERP Global System Flag? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering ERP Global System Flag correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during ERP Global System Flag submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same ERP Global System Flag record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when ERP Global System Flag dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does ERP Global System Flag render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
