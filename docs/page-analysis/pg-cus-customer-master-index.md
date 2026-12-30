# Customer Master (PG-CUS) - Page Analysis & Code Scope Index

**Page Name:** Customer Master  
**Page Code:** `PG-CUS`  
**Module:** Sales, Billing & Pricing (`MOD-SAL`)  
**Route Path:** `/customer`  
**Index Status:** `LOCKED` (Approved by Human Authority)  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 807  
**Total Business Rules:** 10  
**Total Workflows:** 5  
**Total Scenarios Tested:** 17  
**Calibrated & Locked At:** 2026-11-02T03:31:00Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | Access Mode | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/CustomerMaster/CustomerMaster.jsx` | UI | 573 | 22.4 KB | `EDITABLE` | Page Exclusive |
| **SHARED** | `backend/routes/customerRoutes.cjs` | API | 13 | 0.3 KB | `READ_ONLY` | Shared across modules |
| **SHARED** | `frontend/src/api/customer.js` | API | 17 | 0.7 KB | `READ_ONLY` | Shared across modules |
| **SHARED** | `backend/controllers/customerController.cjs` | SERVICE | 83 | 2.8 KB | `READ_ONLY` | Shared across modules |
| **SHARED** | `backend/models/customerModel.cjs` | SQL_PROC | 121 | 4.0 KB | `READ_ONLY` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Customer Master - CustomerMaster.jsx | `ComponentRoot` | L1–L573 | **CORE** | `EDITABLE` |
| `API` | Customer Master - customer.js | `Handler` | L1–L17 | **SHARED** | `READ_ONLY` |
| `API` | Customer Master - customerRoutes.cjs | `Handler` | L1–L13 | **SHARED** | `READ_ONLY` |
| `API` | Customer Master - customerController.cjs | `Handler` | L1–L83 | **SHARED** | `READ_ONLY` |
| `API` | Customer Master - customerModel.cjs | `Handler` | L1–L121 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **customer_master** (TABLE): `Columns: id bigint(20), uid char(36), customer_name varchar(100), mobile_number char(10), email varchar(120), address varchar(255), pincode varchar(10), state varchar(100), city varchar(100), area varchar(100), country varchar(100), entry_datetime datetime, delete_datetime datetime`
- **bill_master** (TABLE): `Columns: id bigint(20), uid char(36), customer_uid char(36), total_amount decimal(12,2), grand_total decimal(12,2), delete_datetime datetime`
- **customer_advance** (TABLE): `Columns: id int(11), uid char(36), customer_uid char(36), amount decimal(12,2), is_prebook tinyint(1), delete_datetime datetime`
- **credit_receipts** (TABLE): `Columns: id bigint(20), uid char(36), bill_uid char(36), customer_uid char(36), amount decimal(12,2), delete_datetime datetime`
- **orders_master** (TABLE): `Columns: id bigint(20), uid char(36), customer_user_uid char(36), total_amount decimal(12,2), delete_datetime datetime`

---

## 4. Calibrated Business Rules (`business_rules`)

1. **BR-CUS-001 (10-Digit Mobile Identity & Uniqueness)**: Customer mobile numbers must be exactly 10 digits (`/^\d{10}$/`). Submitting an existing mobile number returns the existing customer profile to prevent duplicate customer records at sales counters.
2. **BR-CUS-002 (Active Transaction & Credit Deletion Blocker)**: Customer records actively linked to historical retail bills (`bill_master`), pre-booking advances (`customer_advance`), credit balance receipts (`credit_receipts`), or store orders (`orders_master`) CANNOT be deleted (`HTTP 400 Bad Request`) to protect revenue journals, GST invoices, and accounts receivable ledgers.
3. **BR-CUS-003 (Statutory Invoice Identity & Mandatory Parameters)**: Valid customer name, 10-digit mobile number, state, city, and area are strictly mandatory on customer registration to establish customer identity and ensure GST invoice compliance.
4. **BR-CUS-004 (Geographic Location Hierarchy Integrity)**: Customer registration enforces a strict structured geographical hierarchy: State, City, and Area are mandatory. Dependent dropdowns restrict cities and areas to the chosen state jurisdiction.
5. **BR-CUS-005 (6-Digit Pincode Auto-Lookup & Location Fill)**: Entering a valid 6-digit postal pincode automatically queries the internal postal repository (`lookupPincode`) to auto-populate the corresponding State, City, and Area, while permitting manual override.
6. **BR-CUS-006 (GST Tax Jurisdiction Anchor)**: The customer registered state provides the authoritative statutory tax anchor for POS billing: if customer state matches company state, intra-state CGST + SGST applies; otherwise inter-state IGST applies.
7. **BR-CUS-007 (Temporal Superseding Versioning on Update)**: Updating a customer profile retains complete historical auditability via `markSuperseded`: existing rows are archived with update timestamps while a new current record is inserted under the same `uid`.
8. **BR-CUS-008 (Multi-Customer Mobile Collision Guard on Edit)**: Modifying a customer's mobile number strictly verifies that the new 10-digit number is not already registered to another active customer (`HTTP 409 Conflict`).
9. **BR-CUS-009 (Unreferenced Customer Soft Deletion)**: Only customers with zero sales bills, zero advances, zero credit receipts, and zero store orders may be deleted via soft deletion (`delete_datetime = NOW()`), safely archiving unreferenced data.
10. **BR-CUS-010 (Debounced Multi-Field Search)**: Counter operators can locate customer records via a debounced multi-field search scanning partial substrings across customer name, mobile number, email, area, city, and pincode.

---

## 5. End-to-End Workflows (`flows`)

1. **FLW-CUS-01: Register Customer Profile** (Trigger: User submits customer form or registers at POS)
   - Validates 10-digit mobile, name, state, city, and area. If mobile already exists, returns existing customer profile to prevent duplication; otherwise inserts new record.
2. **FLW-CUS-02: Update Customer Profile** (Trigger: User edits existing customer details)
   - Updates contact, address, or location while verifying mobile collision against other active profiles and preserving audit history via `markSuperseded`.
3. **FLW-CUS-03: Safe Deletion Guard & Blocker** (Trigger: User clicks Delete button on customer row)
   - Checks if customer is linked to sales bills, customer advances, credit receipts, or store orders. If referenced, returns `HTTP 400` blocker error; if unreferenced, executes soft deletion.
4. **FLW-CUS-04: Pincode Auto-Lookup & Location Fill** (Trigger: User types 6-digit postal pincode)
   - Queries internal postal repository to auto-populate State, City, and Area, reducing manual data entry friction at counter checkout.
5. **FLW-CUS-05: POS Counter Customer Detection & Tax Nexus** (Trigger: Billing counter enters customer mobile number)
   - Auto-detects registered customer profile and establishes statutory state nexus for intra-state (CGST+SGST) vs inter-state (IGST) tax calculation.

---

## 6. Real-Code Gap Analysis & Code Fix Proposals

| Component | Current Implementation | Calibrated Human Requirement | Proposed Action |
|---|---|---|---|
| `customerController.cjs:58` | Update does not check if new mobile conflicts with other customers | Block edit if new mobile belongs to another customer | Add `findMobileConflict` check throwing `HTTP 409 Conflict` |
| `customerModel.cjs:116` | `softDelete` directly marks deleted without transaction check | Block deletion if linked to bills, advances, receipts, or orders | Add `checkUsage` check throwing `HTTP 400 Bad Request` |
