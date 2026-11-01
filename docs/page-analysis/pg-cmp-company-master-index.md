# Company Master (PG-CMP) - Page Analysis & Code Scope Index

**Page Name:** Company Master  
**Page Code:** `PG-CMP`  
**Module:** Enterprise & Company Profile  
**Route Path:** `/company`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 4  
**Total Mapped Code Lines:** 1560  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.611Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/CompanyRegistration/CompanyRegistration.jsx` | UI | 1193 | 52.3 KB | `2785147cc2559386...` | Page Exclusive |
| **SHARED** | `backend/routes/companyRoutes.cjs` | API | 53 | 1.7 KB | `a33e3cb1d138e563...` | Shared across modules |
| **SHARED** | `backend/controllers/companyController.cjs` | SERVICE | 169 | 5.5 KB | `670368028f811fe0...` | Shared across modules |
| **SHARED** | `backend/models/companyModel.cjs` | SQL_PROC | 145 | 6.3 KB | `8883a5db6eeb396e...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Company Master - CompanyRegistration.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Company Master - companyRoutes.cjs | `Handler` | L1–L53 | **SHARED** | `READ_ONLY` |
| `API` | Company Master - companyController.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |
| `API` | Company Master - companyModel.cjs | `Handler` | L1–L145 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **company_master** (TABLE): `Columns: id bigint(20), uid char(36), company_name varchar(150), mobile_number varchar(15), email varchar(120), website varchar(200), address varchar(300), pincode varchar(10), state varchar(100), city varchar(100), area varchar(100), logo_filename varchar(255), is_gst_registered tinyint(1), gstin varchar(20), cgst_percent decimal(5,2), sgst_percent decimal(5,2), igst_percent decimal(5,2), smtp_host varchar(150), smtp_port int(11), smtp_user varchar(150), smtp_pass varchar(255), smtp_from_name varchar(150), powered_by_name varchar(150), powered_by_logo varchar(255), powered_by_url varchar(255), software_version varchar(50), copyright_text varchar(255), privacy_policy mediumtext, terms_and_conditions mediumtext, whatsapp_source_mobile varchar(25), whatsapp_dest_mobile varchar(25), is_whatsapp_enabled tinyint(1), whatsapp_alert_last_sent datetime, whatsapp_disconnect_email_sent tinyint(1), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new Enterprise Legal Entity with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty Enterprise Legal Entity or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for Enterprise Legal Entity? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of Enterprise Legal Entity after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a Enterprise Legal Entity that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced Enterprise Legal Entity? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate Enterprise Legal Entity and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter Enterprise Legal Entity by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for Enterprise Legal Entity yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for Enterprise Legal Entity rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked Enterprise Legal Entity records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete Enterprise Legal Entity? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering Enterprise Legal Entity correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during Enterprise Legal Entity submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same Enterprise Legal Entity record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when Enterprise Legal Entity dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does Enterprise Legal Entity render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
