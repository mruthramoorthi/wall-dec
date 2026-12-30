# Rate Master (PG-RAT) - Page Analysis & Code Scope Index

**Page Name:** Rate Master  
**Page Code:** `PG-RAT`  
**Module:** Sales, Billing & Pricing (`MOD-SAL`)  
**Route Path:** `/rate-master`  
**Index Status:** `LOCKED` (Approved by Human Authority)  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 1143  
**Total Business Rules:** 10  
**Total Workflows:** 4  
**Total Scenarios Tested:** 17  
**Calibrated & Locked At:** 2026-11-02T03:23:00Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | Access Mode | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/RateMaster/RateMaster.jsx` | UI | 951 | 39.6 KB | `EDITABLE` | Page Exclusive |
| **SHARED** | `backend/routes/rateMasterRoutes.cjs` | API | 7 | 0.2 KB | `READ_ONLY` | Shared across modules |
| **SHARED** | `frontend/src/api/rateMaster.js` | API | 12 | 0.6 KB | `READ_ONLY` | Shared across modules |
| **SHARED** | `backend/controllers/rateMasterController.cjs` | SERVICE | 23 | 0.9 KB | `READ_ONLY` | Shared across modules |
| **SHARED** | `backend/models/rateMasterModel.cjs` | SQL_PROC | 92 | 3.2 KB | `READ_ONLY` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Rate Master - RateMaster.jsx | `ComponentRoot` | L1–L951 | **CORE** | `EDITABLE` |
| `API` | Rate Master - rateMaster.js | `Handler` | L1–L12 | **SHARED** | `READ_ONLY` |
| `API` | Rate Master - rateMasterRoutes.cjs | `Handler` | L1–L7 | **SHARED** | `READ_ONLY` |
| `API` | Rate Master - rateMasterController.cjs | `Handler` | L1–L23 | **SHARED** | `READ_ONLY` |
| `API` | Rate Master - rateMasterModel.cjs | `Handler` | L1–L92 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **stock_inward** (TABLE): `Columns: id bigint(20), uid char(36), is_opening tinyint(1), dealer_uid char(36), stock_uid char(36), pieces int(11), avg_total_rate decimal(12,2), avg_rate_per_piece decimal(12,2), selling_price_per_piece decimal(12,2), entry_datetime datetime, update_datetime datetime, delete_datetime datetime`
- **stock_master** (TABLE): `Columns: id bigint(20), uid char(36), design_number int(11), image_filename varchar(255), size_uid char(36), product_name_uid char(36), design_name_uid char(36), selling_price_per_piece decimal(12,2), entry_datetime datetime, update_datetime datetime, delete_datetime datetime`
- **size_master** (TABLE): `Columns: id bigint(20), uid char(36), width_ft decimal(8,2), height_ft decimal(8,2), thickness_mm decimal(8,2), delete_datetime datetime`
- **dealer_master** (TABLE): `Columns: id bigint(20), uid char(36), dealer_name varchar(100), delete_datetime datetime`

---

## 4. Calibrated Business Rules (`business_rules`)

1. **BR-RAT-001 (Base Retail Selling Price per Piece)**: Default retail selling price (`selling_price_per_piece`) is maintained on the inward catalog variant; wholesale customer tiering and trade discounts are handled at the counter during customer billing.
2. **BR-RAT-002 (Strict Non-Negative Rate Validation)**: Selling price per piece cannot be negative (`selling_price_per_piece >= 0.00`). Negative rates are rejected with `HTTP 400 Bad Request`.
3. **BR-RAT-003 (Immutable Weighted Purchase Rate Formula)**: Purchase rate per piece is strictly non-editable and dynamically derived from the inward consignment batch using the formula: `purchase_rate_per_piece = ROUND(si.avg_total_rate / si.pieces, 2)`.
4. **BR-RAT-004 (Gross Margin Visual Indicator)**: System computes and displays the calculated margin percentage and markup spread (`((selling_price - purchase_rate) / purchase_rate) * 100`) with visual indicators to guide operators against unintentional losses.
5. **BR-RAT-005 (Unpriced Priority Sorting Queue)**: Inward batches lacking a selling price (`is_unpriced = 1`) are automatically prioritized at the top of the queue (`ORDER BY is_unpriced DESC, si.entry_datetime DESC`) so unpriced stock is immediately resolved before sales floor display.
6. **BR-RAT-006 (Atomic Stock Catalog Synchronization)**: Updating `selling_price_per_piece` in Rate Master atomically synchronizes `stock_master.selling_price_per_piece`, immediately reflecting on billing checkout terminals and catalog lookups.
7. **BR-RAT-007 (Dual-Entry Surface)**: Operators can update selling prices directly within table cells or via full-screen photo swipe modal with keyboard navigation (`ArrowLeft`, `ArrowRight`, `Enter` to auto-advance).
8. **BR-RAT-008 (Price Revision Audit Logging)**: Every rate change records update timestamp (`update_datetime = NOW()`) and originates from authorized page scope (`page_id = 11`) to preserve pricing accountability.
9. **BR-RAT-009 (Null Clearing Support)**: Setting the sell price to empty string or null resets the selling rate (`selling_price_per_piece = NULL`), re-flagging the item as `is_unpriced = 1` for repricing.
10. **BR-RAT-010 (Search by Design Number and Supplier)**: Fast multi-column filtering by design number or supplier dealer name (`sm.design_number LIKE ? OR d.dealer_name LIKE ?`) with responsive server pagination.

---

## 5. End-to-End Workflows (`flows`)

1. **FLW-RAT-01: Set Variant Selling Price** (Trigger: Operator updates unit selling rate)
   - Validates `selling_price >= 0`, updates `stock_inward.selling_price_per_piece`, synchronizes `stock_master`, and logs update timestamp.
2. **FLW-RAT-02: Unpriced Queue Resolution** (Trigger: Operator opens Rate Master page)
   - Sorts unpriced inwards (`is_unpriced = 1`) at the top of the queue; operator reviews purchase cost, enters retail price, and auto-advances to next unpriced item.
3. **FLW-RAT-03: Visual Photo Swipe Pricing Review** (Trigger: Operator opens full-screen photo modal)
   - Inspects high-resolution design photography, reviews purchase rate, enters selling price, and uses keyboard shortcuts (`Enter`/Arrow keys) to price sequentially.
4. **FLW-RAT-04: POS Counter Rate Synchronization** (Trigger: Counter staff selects design in Billing module)
   - Billing terminal queries `stock_master.selling_price_per_piece` and pre-populates unit sale price per piece automatically.

---

## 6. Real-Code Gap Analysis & Code Fix Proposals

| Component | Current Implementation | Calibrated Human Requirement | Proposed Action |
|---|---|---|---|
| `rateMasterController.cjs:16` | Accepts any payload without validation | Must reject negative rates (`< 0`) | Add `Number(selling_price) < 0` validation throwing `HTTP 400` |
| `rateMasterModel.cjs:78` | `if (sp !== null)` syncs to stock_master | Clearing rate to null should also sync null to stock_master | Remove `if (sp !== null)` check so null resets both tables |
