# Benchmark Field Structural Standards & Anatomical Breakdowns

This reference provides established, industry-standard structural specifications for common enterprise and ERP fields. Use these templates when capturing intrinsic field behaviors in `page_fields`.

---

## 1. Banking & Financial Identifiers

### IFSC Code (`ifsc_code`)
* **Format Pattern:** `XXXX0YYYYYY`
* **Character Rules:** Exactly 11 characters, Alphanumeric (uppercase letters and digits).
* **Structural Behavior:**
  Length: Exactly 11 characters long. Type: Alphanumeric (contains letters & numbers). Format: `XXXX0YYYYYY`.
  - **First 4 characters (`XXXX`):** Alphabetic representing the unique Bank code (e.g., `SBIN`, `HDFC`, `ICIC`).
  - **5th character (`0`):** Strictly a constant zero `0` (reserved for future central routing expansion).
  - **Last 6 characters (`YYYYYY`):** Alphanumeric designating the specific bank branch.
* **Regex Pattern:** `^[A-Z]{4}0[A-Z0-9]{6}$`
* **Example Value:** `HDFC0001234`

### Indian Bank Account Number (`account_number`)
* **Format Pattern:** `9 to 18 Digits Numeric`
* **Character Rules:** Strictly numeric digits `[0-9]`, length 9 to 18 characters.
* **Structural Behavior:**
  Standard Indian commercial bank account number. Length varies between 9 and 18 digits depending on the issuing bank's Core Banking Solution (CBS). No letters or symbols allowed.
* **Regex Pattern:** `^\d{9,18}$`
* **Example Value:** `50200012345678`

### UPI Virtual Payment Address (`upi_id`)
* **Format Pattern:** `username@bankhandle`
* **Character Rules:** Alphanumeric username, single `@` delimiter, followed by bank/PSP handle.
* **Structural Behavior:**
  Virtual Payment Address (VPA) for UPI transactions. Structure: `[user/entity identifier]@[PSP handle]`. Username supports alphanumeric characters, dots, and hyphens. PSP handle is alphabetic.
* **Regex Pattern:** `^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$`
* **Example Value:** `business.merch@okaxis`

---

## 2. Tax & Corporate Identity Identifiers

### GSTIN (Goods and Services Tax Identification Number) (`gstin`)
* **Format Pattern:** `22AAAAA0000A1Z5` (15 Characters Alphanumeric)
* **Character Rules:** Exactly 15 characters, Alphanumeric uppercase.
* **Structural Behavior:**
  Length: Exactly 15 characters long. Format: `SS PAN E Z C`
  - **Chars 1-2 (`SS`):** Two-digit numeric State Code per Indian Census (e.g., `33` for Tamil Nadu, `27` for Maharashtra).
  - **Chars 3-12 (`PAN`):** Ten-digit Permanent Account Number of the business entity.
  - **Char 13 (`E`):** Alphanumeric entity registration number under same PAN within state (1-9, A-Z).
  - **Char 14 (`Z`):** Default alphabet letter 'Z' by statutory standard.
  - **Char 15 (`C`):** Alphanumeric checksum digit calculated over first 14 characters.
* **Regex Pattern:** `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$`
* **Example Value:** `33ABCDE1234F1Z5`

### PAN (Permanent Account Number) (`pan_number`)
* **Format Pattern:** `AAAAA0000A` (10 Characters Alphanumeric)
* **Character Rules:** Exactly 10 characters, Alphanumeric uppercase.
* **Structural Behavior:**
  Length: Exactly 10 characters.
  - **Chars 1-3:** Alphabetic series running from AAA to ZZZ.
  - **Char 4:** Taxpayer category (e.g., `C` for Company, `P` for Person, `H` for HUF, `F` for Firm).
  - **Char 5:** First character of taxpayer's last name or entity name.
  - **Chars 6-9:** 4-digit sequential sequential numbers from `0001` to `9999`.
  - **Char 10:** Alphabetic check digit.
* **Regex Pattern:** `^[A-Z]{5}[0-9]{4}[A-Z]{1}$`
* **Example Value:** `ABCDE1234F`

---

## 3. System & Technical Identifiers

### UUID v4 (`uid`)
* **Format Pattern:** `8-4-4-4-12 hex string`
* **Character Rules:** Exactly 36 characters, lowercase hexadecimal and hyphens.
* **Structural Behavior:**
  RFC4122 v4 Universally Unique Identifier standard. Formatted as 5 hyphen-separated groups of hexadecimal characters: 8 chars, 4 chars, 4 chars (starting with version `4`), 4 chars (starting with variant `8`, `9`, `a`, or `b`), and 12 chars.
* **Regex Pattern:** `^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`
* **Example Value:** `550e8400-e29b-41d4-a716-446655440000`

### Indian Mobile Number (`phone_number`)
* **Format Pattern:** `10 Digits Starting with 6-9`
* **Character Rules:** Exactly 10 numeric digits, leading digit must be 6, 7, 8, or 9.
* **Structural Behavior:**
  Indian National Telecom Numbering Plan format. 10 consecutive digits without prefix (+91 or 0 optional). First digit identifies mobile operator band (6, 7, 8, 9).
* **Regex Pattern:** `^[6-9]\d{9}$`
* **Example Value:** `9876543210`

---

## 4. Mathematical Formulas & Cross-Field Dependencies

When a field is not entered directly by human input, but calculated from adjacent fields, mark `is_computed = 1` and record the mathematical equation and input dependencies:

| Field Name | Formula Expression | Dependent Fields | Validation & Edge Case Handling |
| :--- | :--- | :--- | :--- |
| **`total_sqft`** | `width_ft * height_ft` | `width_ft, height_ft` | Both inputs must be strictly > 0.00. Result formatted to 2 decimals. |
| **`item_line_total`** | `round(billed_qty * unit_price, 2)` | `billed_qty, unit_price` | `billed_qty` must be non-negative integer or decimal; `unit_price` >= 0. |
| **`tax_amount`** | `round(taxable_value * (gst_rate / 100), 2)` | `taxable_value, gst_rate` | Divided equally into CGST and SGST for intra-state billing. |
| **`net_bill_amount`** | `subtotal - discount_amount + total_tax` | `subtotal, discount_amount, total_tax` | Net amount cannot be negative; cash rounding applied to nearest integer. |
| **`closing_balance`** | `opening_balance + total_credits - total_debits` | `opening_balance, total_credits, total_debits` | Balance carried forward into next accounting period. |

---

## 5. Role-Based Access Control (RBAC) Matrix Standards

Define baseline permissions (`can_view`, `can_create`, `can_update`, `can_delete`, `can_approve`) for standard enterprise personas:

| Role Name | View | Create | Edit | Delete | Approve | Standard Constraints & Responsibilities |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **`SUPER_ADMIN`** | ✓ | ✓ | ✓ | ✓ | ✓ | Unrestricted administrative control, schema configuration, and unlock authority. |
| **`FINANCE_MANAGER`** | ✓ | ✓ | ✓ | ✕ | ✓ | Authority to manage bank accounts, reconcile ledger entries, and approve payout channels. Delete restricted. |
| **`OPERATIONS_LEAD`** | ✓ | ✓ | ✓ | ✕ | ✓ | Manages production sizes, bill of materials (BOM), and material yield configurations. |
| **`SALES_EXECUTIVE`** | ✓ | ✕ | ✕ | ✕ | ✕ | Read-only inquiry on active products, sheet dimensions, and corporate collection bank QR codes. |
| **`CASHIER / POS`** | ✓ | ✕ | ✕ | ✕ | ✕ | Can select active payment modes for checkout; cannot modify banking settings or discount structures. |
