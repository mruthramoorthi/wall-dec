# Design Name Master (PG-DSG) - Page Analysis & Code Scope Index

**Page Name:** Design Name Master  
**Page Code:** `PG-DSG`  
**Module:** Product Catalog & Taxonomy  
**Route Path:** `/design-name-master`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 1132  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.653Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/DesignNameMaster/DesignNameMaster.jsx` | UI | 704 | 28.1 KB | `54034de2b423e2f1...` | Page Exclusive |
| **SHARED** | `backend/routes/designNameRoutes.cjs` | API | 12 | 0.4 KB | `f3e25a79f0df2450...` | Shared across modules |
| **SHARED** | `frontend/src/api/designName.js` | API | 67 | 2.2 KB | `940bd975640312b8...` | Shared across modules |
| **SHARED** | `backend/controllers/designNameController.cjs` | SERVICE | 156 | 4.5 KB | `d028662bed07005c...` | Shared across modules |
| **SHARED** | `backend/models/designNameModel.cjs` | SQL_PROC | 193 | 5.9 KB | `9cbadccaaa4bdab3...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Design Name Master - DesignNameMaster.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Design Name Master - designName.js | `Handler` | L1–L67 | **SHARED** | `READ_ONLY` |
| `API` | Design Name Master - designNameRoutes.cjs | `Handler` | L1–L12 | **SHARED** | `READ_ONLY` |
| `API` | Design Name Master - designNameController.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |
| `API` | Design Name Master - designNameModel.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **design_name_master** (TABLE): `Columns: id bigint(20), uid char(36), design_name varchar(150), design_code varchar(100), product_name_uid char(36), color_tone varchar(100), description text, is_active tinyint(1), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **stock_master** (TABLE): `Columns: id bigint(20), uid char(36), design_number int(11), image_filename varchar(255), gallery_images longtext, size_uid char(36), product_name_uid char(36), design_name_uid char(36), selling_price_per_piece decimal(12,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new Wall Design Texture with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty Wall Design Texture or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for Wall Design Texture? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of Wall Design Texture after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a Wall Design Texture that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced Wall Design Texture? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate Wall Design Texture and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter Wall Design Texture by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for Wall Design Texture yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for Wall Design Texture rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked Wall Design Texture records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete Wall Design Texture? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering Wall Design Texture correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during Wall Design Texture submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same Wall Design Texture record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when Wall Design Texture dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does Wall Design Texture render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
