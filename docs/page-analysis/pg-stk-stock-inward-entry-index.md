# Stock Inward Entry (PG-STK) - Page Analysis & Code Scope Index

**Page Name:** Stock Inward Entry  
**Page Code:** `PG-STK`  
**Module:** Inventory & Suppliers (`MOD-INV`)  
**Route Path:** `/stock-inward`  
**Index Status:** `LOCKED` (Approved by Human Authority)  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 2128  
**Total Business Rules:** 10  
**Total Workflows:** 5  
**Total Scenarios Tested:** 17  
**Calibrated & Locked At:** 2026-11-02T03:14:00Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | Access Mode | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/StockInward/StockInward.jsx` | UI | 1735 | 79.5 KB | `EDITABLE` | Page Exclusive |
| **SHARED** | `backend/routes/stockInwardRoutes.cjs` | API | 10 | 0.3 KB | `READ_ONLY` | Shared across modules |
| **SHARED** | `frontend/src/api/stockInward.js` | API | 15 | 0.8 KB | `READ_ONLY` | Shared across modules |
| **SHARED** | `backend/controllers/stockInwardController.cjs` | SERVICE | 69 | 3.1 KB | `READ_ONLY` | Shared across modules |
| **SHARED** | `backend/models/stockInwardModel.cjs` | SQL_PROC | 244 | 10.9 KB | `READ_ONLY` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Stock Inward Entry - StockInward.jsx | `ComponentRoot` | L1–L1735 | **CORE** | `EDITABLE` |
| `API` | Stock Inward Entry - stockInward.js | `Handler` | L1–L15 | **SHARED** | `READ_ONLY` |
| `API` | Stock Inward Entry - stockInwardRoutes.cjs | `Handler` | L1–L10 | **SHARED** | `READ_ONLY` |
| `API` | Stock Inward Entry - stockInwardController.cjs | `Handler` | L1–L69 | **SHARED** | `READ_ONLY` |
| `API` | Stock Inward Entry - stockInwardModel.cjs | `Handler` | L1–L244 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **stock_inward** (TABLE): `Columns: id bigint(20), uid char(36), is_opening tinyint(1), dealer_uid char(36), stock_uid char(36), product_name_uid char(36), design_name_uid char(36), size_uid char(36), pieces int(11), avg_total_rate decimal(12,2), total_purchase_amount decimal(12,2), paid_amount decimal(12,2), due_amount decimal(12,2), payment_mode varchar(30), bank_uid char(36), ref_number varchar(100), due_date date, due_narration text, credit_status enum('paid','partially_paid','unpaid'), avg_rate_per_piece decimal(12,2), selling_price_per_piece decimal(12,2), entry_datetime datetime, delete_datetime datetime`
- **stock_master** (TABLE): `Columns: id bigint(20), uid char(36), design_number int(11), image_filename varchar(255), gallery_images longtext, size_uid char(36), product_name_uid char(36), design_name_uid char(36), selling_price_per_piece decimal(12,2), entry_datetime datetime, delete_datetime datetime`
- **dealer_master** (TABLE): `Columns: id bigint(20), uid char(36), dealer_name varchar(100), dealer_code char(5), mobile_number char(10), gstin varchar(15), city varchar(100), state varchar(100), delete_datetime datetime`
- **dealer_payments** (TABLE): `Columns: id bigint(20), uid char(36), inward_uid char(36), dealer_uid char(36), amount decimal(12,2), payment_mode varchar(30), bank_uid char(36), ref_number varchar(100), payment_date date, delete_datetime datetime`
- **bill_items** (TABLE): `Columns: id bigint(20), uid char(36), bill_uid char(36), stock_uid char(36), pieces int(11), rate_per_piece decimal(12,2), delete_datetime datetime`

---

## 4. Calibrated Business Rules (`business_rules`)

1. **BR-STK-001 (Inward Atomic Inventory Increment)**: Saving an inward consignment batch atomically increments warehouse on-hand physical inventory in `stock_master` for the exact tuple `(product_name_uid, design_name_uid, size_uid)` and assigns an auto-incremented `design_number` if new.
2. **BR-STK-002 (Mandatory Supplier for Commercial Consignments)**: Commercial stock purchases (`is_opening = 0`) strictly require a valid active supplier dealer (`dealer_uid`). Omission or deletion of dealer is rejected (`HTTP 400 Bad Request`).
3. **BR-STK-003 (Opening Inventory Liability & Supplier Exemption)**: Opening stock entries (`is_opening = 1`) establish baseline warehouse inventory on-hand without requiring a supplier dealer (`dealer_uid = NULL`) and without creating Accounts Payable liabilities (`due_amount = 0`, `credit_status = 'paid'`).
4. **BR-STK-004 (Strict Positive Quantity & Cost Validation)**: Every inward item line must specify `product_name_uid`, `design_name_uid`, `size_uid`, strictly positive integer pieces (`pieces > 0`), and strictly positive total purchase cost (`avg_total_rate > 0`). Zero or negative quantities/amounts are rejected (`HTTP 400`).
5. **BR-STK-005 (Weighted Unit Cost Computation)**: Unit purchase cost is computed using the authoritative mathematical formula: `avg_rate_per_piece = avg_total_rate / pieces`, rounded to 2 decimal places, serving as the cost basis for inventory valuation and gross margin accounting.
6. **BR-STK-006 (Optional Selling Price Propagation)**: `selling_price_per_piece` is optional at inward entry. When provided, it immediately sets/updates the default retail selling price in `stock_master`; when omitted, selling rates are managed downstream in Rate Master (`PG-RAT`).
7. **BR-STK-007 (Proportional Split-Payment Allocation)**: When upfront payment (cash, bank, or multi-split) is tendered on multi-line inward consignments, paid amounts are allocated proportionally across each item line based on its relative cost ratio (`item_paid = total_paid * (item_cost / batch_total)`), accurately tracking per-line due amounts.
8. **BR-STK-008 (General Ledger Double-Entry Posting)**: Commercial inward batches automatically post double-entry vouchers: Debit Inventory Asset Account (10010) and Credit Accounts Payable Dealer Account (20010), with upfront payments crediting Cash/Bank accounts and auto-generating payment vouchers in `dealer_payments`.
9. **BR-STK-009 (On-Hand Stock & AP Disbursement Deletion Blocker)**: An inward consignment CANNOT be deleted (`HTTP 400 Bad Request`) if current available on-hand stock is less than inward pieces (indicating items have already been sold in customer bills) or if accounts payable payment disbursements have already been recorded against the inward consignment.
10. **BR-STK-010 (Audit Preserving Soft Deletion & Journal Voiding)**: When an unreferenced, unsold inward record is deleted, it executes soft deletion (`delete_datetime = NOW()`) and automatically voids the linked General Ledger accounting journal entries (`voidJournalEntry`), preserving full audit compliance.

---

## 5. End-to-End Workflows (`flows`)

1. **FLW-STK-01: Commercial Stock Purchase Inward** (Trigger: Warehouse Incharge submits commercial inward consignment)
   - Selects active supplier dealer, stages multiple items (`pieces > 0`, `cost > 0`), tenders upfront cash/bank/split payment, updates warehouse inventory, creates AP liabilities, and posts GL journal entries.
2. **FLW-STK-02: Opening Balance Stock Inward** (Trigger: Admin toggles Opening Stock checkbox)
   - Initializes physical warehouse stock without requiring a supplier dealer (`is_opening = 1`, `dealer_uid = null`) and exempts the entry from Accounts Payable liability generation.
3. **FLW-STK-03: Visual Sample Image & CLIP Embedding Inward** (Trigger: Operator uploads or captures sample design image)
   - Uploads primary sample image and gallery photos, triggers Python CLIP vector embedding generation for AI visual similarity search during customer billing.
4. **FLW-STK-04: In-Place Consignment Line Update** (Trigger: User edits existing inward consignment line)
   - Updates pieces, total cost rate, or selling price with strict validation (`pieces > 0`, `cost > 0`) and records audit trail via `markSuperseded`.
5. **FLW-STK-05: Safe Inward Deletion Guard & Voiding** (Trigger: User clicks delete button on inward record)
   - Checks if items have already been sold in customer bills (`available stock < inward pieces`) or if AP disbursements exist in `dealer_payments`. If blocked, returns `HTTP 400` error; if clear, voids GL journal voucher and performs soft deletion.

---

## 6. Real-Code Gap Analysis & Code Fix Proposals

| Component | Current Implementation | Calibrated Human Requirement | Proposed Action |
|---|---|---|---|
| `stockInwardController.cjs:9` | Only checks `isNumeric(pieces)` | Must be strictly integer `> 0` | Add `Number(item.pieces) <= 0` rejection |
| `stockInwardController.cjs:10` | Only checks `isNumeric(avg_total_rate)` | Must be strictly `> 0` positive cost | Add `Number(item.avg_total_rate) <= 0` rejection |
| `stockInwardModel.cjs:236` | `softDelete` directly voids journal & marks deleted | Check if stock was already sold or payments disbursed | Add `checkDeletionBlocker` before deletion |
| `StockInward.jsx:708` | `confirmDelete` directly calls `deleteStockInward` | Catch server blocker message and display in UI | Wrap in try/catch and show `setError(err.message)` |
