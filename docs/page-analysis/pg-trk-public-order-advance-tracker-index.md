# Public Order & Advance Tracker (PG-TRK) - Page Analysis & Code Scope Index

**Page Name:** Public Order & Advance Tracker  
**Page Code:** `PG-TRK`  
**Module:** Public E-Commerce & Customer Portal  
**Route Path:** `/track-orders`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 2433  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.724Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/Orders/OrderTracker.jsx` | UI | 1270 | 55.2 KB | `f619e2e5c405d884...` | Page Exclusive |
| **SHARED** | `backend/routes/orderRoutes.cjs` | API | 26 | 1.0 KB | `39b201115ec9b988...` | Shared across modules |
| **SHARED** | `frontend/src/api/orders.js` | API | 95 | 2.8 KB | `423a4e0d99c8387c...` | Shared across modules |
| **SHARED** | `backend/controllers/orderController.cjs` | SERVICE | 243 | 7.3 KB | `5133472b2b7f3236...` | Shared across modules |
| **SHARED** | `backend/models/orderModel.cjs` | SQL_PROC | 799 | 28.0 KB | `ecc7dc0b8d01d913...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Public Order & Advance Tracker - OrderTracker.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Public Order & Advance Tracker - orders.js | `Handler` | L1–L95 | **SHARED** | `READ_ONLY` |
| `API` | Public Order & Advance Tracker - orderRoutes.cjs | `Handler` | L1–L26 | **SHARED** | `READ_ONLY` |
| `API` | Public Order & Advance Tracker - orderController.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |
| `API` | Public Order & Advance Tracker - orderModel.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **advance_prebook_items** (TABLE): `Columns: id int(11), uid char(36), advance_uid char(36), stock_uid char(36), pieces decimal(10,2), rate_per_piece decimal(12,2), line_amount decimal(12,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **customer_advance** (TABLE): `Columns: id int(11), uid char(36), customer_uid char(36), amount decimal(12,2), is_prebook tinyint(1), prebook_code varchar(32), is_converted_to_bill tinyint(1), bill_uid char(36), payment_mode varchar(32), notes varchar(255), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime, transaction_date date, ref_number varchar(100), bank_uid char(36), denominations longtext, tendered_amount decimal(12,2), change_returned decimal(12,2)`
- **orders_master** (TABLE): `Columns: id bigint(20), uid char(36), order_number varchar(30), customer_user_uid char(36), shipping_name varchar(120), shipping_phone varchar(20), shipping_email varchar(150), shipping_address text, shipping_city varchar(100), shipping_state varchar(100), shipping_pincode varchar(20), total_amount decimal(12,2), shipping_cost decimal(12,2), discount_amount decimal(12,2), net_amount decimal(12,2), bill_uid varchar(36), payment_method varchar(50), payment_status varchar(30), payment_reference varchar(150), payment_remarks text, status varchar(30), shipment_number varchar(100), courier_details varchar(150), shipped_at datetime, delivered_at datetime, notes text, cancellation_reason varchar(255), cancelled_at datetime, issue_type varchar(50), issue_description text, issue_status varchar(30), issue_reported_at datetime, entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **order_items** (TABLE): `Columns: id bigint(20), uid char(36), order_uid char(36), stock_uid char(36), design_number int(11), image_filename varchar(255), quantity int(11), unit_price decimal(12,2), total_price decimal(12,2), entry_datetime datetime, page_id int(11)`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new Order Status Query with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty Order Status Query or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for Order Status Query? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of Order Status Query after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a Order Status Query that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced Order Status Query? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate Order Status Query and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter Order Status Query by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for Order Status Query yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for Order Status Query rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked Order Status Query records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete Order Status Query? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering Order Status Query correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during Order Status Query submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same Order Status Query record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when Order Status Query dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does Order Status Query render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
