const brainPool = require('../config/brainDb.cjs');

async function populateBilRules() {
  console.log('--- Populating business rules for Billing & POS Invoicing (PG-BIL) ---');

  const rules = [
    [
      'BR-BIL-001',
      'PG-BIL',
      'Strict Physical Inventory & Reservation Allocation: No invoice item can be confirmed if requested pieces exceed free physical store stock: freeAvailable = physical_stock - prebooked_pcs - online_ordered_pcs. Attempting to bill beyond available stock is blocked (HTTP 422).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-BIL-002',
      'PG-BIL',
      'Statutory GST Tax Splitting & Inter-State Determination: For GST-registered companies, intra-state sales split statutory taxes equally into CGST and SGST; inter-state sales (customer_state != company_state) apply IGST at full rate: grand_total = net_amount + (cgst_amount + sgst_amount + igst_amount).',
      'LEGAL_REGULATORY',
      1,
      'VALIDATED',
      'Tax Consultant'
    ],
    [
      'BR-BIL-003',
      'PG-BIL',
      'Mandatory Credit Bill Due Date & Justification Narration: Credit invoices (is_credit = 1) strictly mandate an exact payment due date (due_date) and reason (due_narration). Paid amount cannot exceed grand total, and credit status transitions automatically (unpaid, partially_paid, paid).',
      'CREDIT_POLICY',
      1,
      'VALIDATED',
      'Credit Manager'
    ],
    [
      'BR-BIL-004',
      'PG-BIL',
      'Non-Credit Settlement Exact Equivalence: For standard counter sales (is_credit = 0), total tendered payments plus applied advance pre-booking must exactly equal grand_total (paymentsSum + advance_amount === grand_total). Overpayment or underpayment is blocked (HTTP 422).',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Head'
    ],
    [
      'BR-BIL-005',
      'PG-BIL',
      'Single-Use Pre-Booking Conversion Lock: Converting an advance pre-booking (advance_uid) to an invoice permanently flags is_converted_to_bill = 1. Attempting to convert or bill against an already-billed pre-booking is rejected unless the previous invoice is deleted.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Operations Head'
    ],
    [
      'BR-BIL-006',
      'PG-BIL',
      'Home Bill Zero-Stock Exception Handling: Custom or catalog items explicitly marked as Home Bill (is_home_bill = 1 / ensureHomeBillStock) bypass physical warehouse stock deductions, permitting direct sales orders without physical on-hand inventory.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Store Lead'
    ],
    [
      'BR-BIL-007',
      'PG-BIL',
      'General Ledger & Multi-Mode Payment Ledger Sync: Invoices automatically trigger double-entry journal vouchers: Debit Cash/Bank, Advance Adjusted, Accounts Receivable (Customer); Credit Sales Revenue & GST Output Tax. Syncs each payment split into unified account_transactions with cash denominations and bank references.',
      'DOUBLE_ENTRY',
      1,
      'VALIDATED',
      'Chief Accountant'
    ],
    [
      'BR-BIL-008',
      'PG-BIL',
      'Invoice Deletion Reversibility & Journal Voiding: Soft-deleting an invoice (delete_datetime = NOW()) automatically voids linked General Ledger journal entries (voidJournalEntry), deletes payment records in account_transactions, and releases linked pre-bookings back to unbilled active status (is_converted_to_bill = 0).',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-BIL-009',
      'PG-BIL',
      'Customer Association & 10-Digit Mobile Identity: Every invoice requires a registered customer record (customer_uid). Fast in-line counter registration strictly requires customer name and a valid 10-digit numeric mobile number (/^\\d{10}$/).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Compliance Lead'
    ]
  ];

  for (const r of rules) {
    const [existing] = await brainPool.execute(
      'SELECT rule_id FROM business_rules WHERE rule_id = ?',
      [r[0]]
    );

    if (existing.length > 0) {
      await brainPool.execute(
        `UPDATE business_rules 
         SET page_code = ?, rule_description = ?, evidence_type = ?, version = ?, status = ?, validated_by = ?, effective_date = CURRENT_TIMESTAMP
         WHERE rule_id = ?`,
        [r[1], r[2], r[3], r[4], r[5], r[6], r[0]]
      );
      console.log(`Updated rule: ${r[0]}`);
    } else {
      await brainPool.execute(
        `INSERT INTO business_rules (rule_id, page_code, rule_description, evidence_type, version, status, validated_by, effective_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        r
      );
      console.log(`Inserted rule: ${r[0]}`);
    }
  }

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-BIL']);
  console.log(`✅ Successfully populated. Total business rules for PG-BIL: ${count[0].total}`);
  process.exit(0);
}

populateBilRules().catch(err => {
  console.error('Error populating PG-BIL rules:', err);
  process.exit(1);
});
