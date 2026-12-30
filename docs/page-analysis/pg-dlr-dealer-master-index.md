# Dealer Master (PG-DLR) - Page Analysis & Code Scope Index

**Page Name:** Dealer Master  
**Page Code:** `PG-DLR`  
**Module:** Inventory & Suppliers (`MOD-INV`)  
**Route Path:** `/dealer`  
**Index Status:** `LOCKED` (Approved by Human Authority)  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 531  
**Total Business Rules:** 10  
**Total Workflows:** 4  
**Total Scenarios Tested:** 17  
**Calibrated & Locked At:** 2026-11-02T03:00:00Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | Access Mode | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/DealerMaster/DealerMaster.jsx` | UI | 358 | 15.8 KB | `EDITABLE` | Page Exclusive |
| **SHARED** | `backend/routes/dealerRoutes.cjs` | API | 10 | 0.3 KB | `READ_ONLY` | Shared across modules |
| **SHARED** | `frontend/src/api/dealer.js` | API | 8 | 0.5 KB | `READ_ONLY` | Shared across modules |
| **SHARED** | `backend/controllers/dealerController.cjs` | SERVICE | 67 | 2.9 KB | `READ_ONLY` | Shared across modules |
| **SHARED** | `backend/models/dealerModel.cjs` | SQL_PROC | 88 | 3.4 KB | `READ_ONLY` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Dealer Master - DealerMaster.jsx | `ComponentRoot` | L1–L358 | **CORE** | `EDITABLE` |
| `API` | Dealer Master - dealer.js | `Handler` | L1–L8 | **SHARED** | `READ_ONLY` |
| `API` | Dealer Master - dealerRoutes.cjs | `Handler` | L1–L10 | **SHARED** | `READ_ONLY` |
| `API` | Dealer Master - dealerController.cjs | `Handler` | L1–L67 | **SHARED** | `READ_ONLY` |
| `API` | Dealer Master - dealerModel.cjs | `Handler` | L1–L88 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **dealer_master** (TABLE): `Columns: id bigint(20), uid char(36), dealer_name varchar(100), dealer_code char(5), mobile_number char(10), gstin varchar(15), city varchar(100), state varchar(100), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **stock_inward** (TABLE): `Columns: id bigint(20), uid char(36), is_opening tinyint(1), dealer_uid char(36), stock_uid char(36), product_name_uid char(36), design_name_uid char(36), size_uid char(36), pieces int(11), avg_total_rate decimal(12,2), total_purchase_amount decimal(12,2), paid_amount decimal(12,2), due_amount decimal(12,2), credit_status enum('paid','partially_paid','unpaid'), entry_datetime datetime, delete_datetime datetime`
- **dealer_payments** (TABLE): `Columns: id bigint(20), uid char(36), inward_uid char(36), dealer_uid char(36), amount decimal(12,2), payment_mode varchar(30), bank_uid char(36), ref_number varchar(100), payment_date date, entry_datetime datetime, delete_datetime datetime`

---

## 4. Calibrated Business Rules (`business_rules`)

1. **BR-DLR-001 (Dealer Code Length & Uniqueness)**: Dealer code must be exactly 5 alphanumeric characters (`/^[A-Za-z0-9]{5}$/`) and globally unique across active dealers (`HTTP 409 Conflict` on collision).
2. **BR-DLR-002 (Dealer Name Multi-Word Format)**: Dealer name supports real supplier commercial trade names with spaces, letters, numbers, and business punctuation (`/^[A-Za-z0-9\s&.,'-]{2,100}$/`) and must be unique among active dealers.
3. **BR-DLR-003 (10-Digit Mobile Identity)**: Dealer mobile number must be exactly 10 digits (`/^\d{10}$/`) and unique across active dealers (`HTTP 409 Conflict` on duplicate).
4. **BR-DLR-004 (Statutory GSTIN & State Nexus)**: When provided, GSTIN must conform to 15-character standard format (`/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/`) AND its first 2 digits must strictly match the selected State GST code (e.g., '33' for Tamil Nadu). Unique across active dealers.
5. **BR-DLR-005 (Mandatory Geographic Nexus)**: Every dealer requires registered City and State to determine tax origin and differentiate intra-state (CGST+SGST) vs inter-state (IGST) input tax credits.
6. **BR-DLR-006 (Mandatory Supplier Linkage for Stock Inward)**: Non-opening stock inward consignments (`stock_inward` with `is_opening = 0`) strictly require a valid `dealer_uid`. Opening balance stock (`is_opening = 1`) may omit dealer.
7. **BR-DLR-007 (Inward Batch & Accounts Payable Deletion Blocker)**: Dealers referenced in any commercial stock inward records or accounts payable payment vouchers CANNOT be deleted (`HTTP 400 Bad Request`), safeguarding purchase history and AP ledgers.
8. **BR-DLR-008 (Unreferenced Supplier Soft Deletion)**: Only dealers with zero inward consignments and zero payment vouchers may be deleted via soft deletion (`delete_datetime = NOW()`).
9. **BR-DLR-009 (Temporal Superseding Versioning)**: Editing a dealer profile archives the historical row with `update_datetime` and inserts the updated profile under the same `uid` via `markSuperseded`.
10. **BR-DLR-010 (Multi-Attribute Search & Sorting)**: Real-time debounced search across dealer name, code, mobile, GSTIN, city, and state, with bidirectional sorting and pagination.

---

## 5. End-to-End Workflows (`flows`)

1. **FLW-DLR-01: Register Supplier Profile** (Trigger: User submits new dealer form)
   - Validates 5-character dealer code, multi-word dealer name, 10-digit mobile, city, state, and state-matched GSTIN before inserting into `dealer_master`.
2. **FLW-DLR-02: Update Supplier Information** (Trigger: User edits existing dealer)
   - Updates contact/location details while enforcing uniqueness conflicts (excluding current UID) and archiving history via `markSuperseded`.
3. **FLW-DLR-03: Safe Deletion Guard & Blocker** (Trigger: User clicks delete)
   - Checks if dealer is referenced in `stock_inward` or `dealer_payments`. If referenced, returns strict blocker error (`HTTP 400`); if unreferenced, executes soft deletion.
4. **FLW-DLR-04: Supplier Inward & AP Settlement Workflow** (Trigger: Stock inward or voucher entry)
   - Links dealer to incoming inventory consignments in `stock_inward` (`is_opening = 0`) and tracks outstanding credit balances settled via `dealer_payments`.

---

## 6. Real-Code Gap Analysis & Code Fix Proposals

| Component | Current Implementation | Calibrated Human Requirement | Proposed Action |
|---|---|---|---|
| `DealerMaster.jsx:97` | `!/^[A-Za-z]+$/.test(dealer_name)` rejects spaces | Allow spaces, ampersands, dots for business names | Update regex to allow spaces & trade punctuation |
| `dealerController.cjs:11` | `!isAlphaNoSpace(body.dealer_name)` rejects spaces | Allow spaces for supplier business names | Update validator to allow multi-word business names |
| `DealerMaster.jsx:100` | Only checks 15-character GSTIN regex | First 2 digits must match selected State GST code | Add GST state code dictionary check |
| `dealerModel.cjs:83` | `softDelete` directly calls `markDeleted` | Block deletion if linked to `stock_inward` or `dealer_payments` | Add reference check query before deletion |
