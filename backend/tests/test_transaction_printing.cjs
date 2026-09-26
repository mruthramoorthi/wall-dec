const http = require('http');
const transactionModel = require('../models/transactionModel.cjs');

function getPdf(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let len = 0;
      res.on('data', (chunk) => len += chunk.length);
      res.on('end', () => resolve({ status: res.statusCode, contentType: res.headers['content-type'], length: len }));
    }).on('error', reject);
  });
}

async function run() {
  try {
    console.log('--- Testing Transaction Printing Option ---');
    const { rows } = await transactionModel.listTransactions({ pageSize: 15 });
    console.log(`Fetched ${rows.length} transactions from ledger.`);

    if (rows.length === 0) {
      console.log('No transactions found.');
      process.exit(0);
    }

    let successCount = 0;
    for (const r of rows) {
      console.log(`\nChecking TX #${r.id} [${r.transaction_type}] Ref: ${r.reference_number}`);
      console.log(`  -> print_type: ${r.print_type}, print_uid: ${r.print_uid}`);

      if (!r.print_uid || !r.print_type) {
        throw new Error(`Transaction #${r.id} missing print_type or print_uid!`);
      }

      // 1. Test printing via direct document print
      const urlDirect = `http://localhost:4000/api/print/receipt-pdf?type=${encodeURIComponent(r.print_type)}&uid=${encodeURIComponent(r.print_uid)}`;
      const resDirect = await getPdf(urlDirect);
      if (resDirect.status !== 200 || !resDirect.contentType.includes('application/pdf')) {
        throw new Error(`Direct print failed for TX #${r.id} with status ${resDirect.status}`);
      }
      console.log(`  ✓ Direct PDF: HTTP ${resDirect.status}, ${resDirect.length} bytes`);

      // 2. Test printing via unified transaction print
      const urlUnified = `http://localhost:4000/api/print/receipt-pdf?type=transaction&uid=${encodeURIComponent(r.uid)}`;
      const resUnified = await getPdf(urlUnified);
      if (resUnified.status !== 200 || !resUnified.contentType.includes('application/pdf')) {
        throw new Error(`Unified transaction print failed for TX #${r.id} with status ${resUnified.status}`);
      }
      console.log(`  ✓ Unified PDF: HTTP ${resUnified.status}, ${resUnified.length} bytes`);

      successCount++;
    }

    console.log(`\n ALL ${successCount} TRANSACTIONS VERIFIED FOR THERMAL PDF PRINTING SUCCESSFULLY!`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exit(1);
  }
}

run();
