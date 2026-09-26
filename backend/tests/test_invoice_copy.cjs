const http = require('http');
const settingsModel = require('../models/settingsModel.cjs');
const pool = require('../config/db.cjs');

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    }).on('error', reject);
  });
}

async function run() {
  try {
    console.log('Testing Invoice Copy with different prefixes...');
    const [[bill]] = await pool.query(`SELECT uid, id FROM bill_master WHERE delete_datetime IS NULL ORDER BY id DESC LIMIT 1`);
    if (!bill) {
      console.log('No bills found to test.');
      process.exit(0);
    }
    console.log(`Latest Bill: ID=${bill.id}, UID=${bill.uid}`);

    // 1. Set to empty
    await settingsModel.updateSetting('bill_prefix', '');
    const numOnly = String(bill.id).padStart(4, '0');
    console.log(`With empty prefix, expected docNumberValue: "${numOnly}"`);
    const formattedEmpty = await settingsModel.formatBillNumber(bill.id);
    console.log(`Result: "${formattedEmpty}"`);
    if (formattedEmpty !== numOnly) {
      throw new Error(`Expected "${numOnly}", got "${formattedEmpty}"`);
    }

    // 2. Set to custom prefix 'TAX-INV/'
    await settingsModel.updateSetting('bill_prefix', 'TAX-INV/');
    const customExpected = `TAX-INV/${numOnly}`;
    console.log(`With "TAX-INV/" prefix, expected: "${customExpected}"`);
    const formattedCustom = await settingsModel.formatBillNumber(bill.id);
    console.log(`Result: "${formattedCustom}"`);
    if (formattedCustom !== customExpected) {
      throw new Error(`Expected "${customExpected}", got "${formattedCustom}"`);
    }

    // 3. Set back to BILL-
    await settingsModel.updateSetting('bill_prefix', 'BILL-');
    const stdExpected = `BILL-${numOnly}`;
    console.log(`With "BILL-" prefix, expected: "${stdExpected}"`);
    const formattedStd = await settingsModel.formatBillNumber(bill.id);
    console.log(`Result: "${formattedStd}"`);
    if (formattedStd !== stdExpected) {
      throw new Error(`Expected "${stdExpected}", got "${formattedStd}"`);
    }

    console.log(' Invoice copy formatting verified successfully!');
    process.exit(0);
  } catch (e) {
    console.error('Test error:', e);
    process.exit(1);
  }
}

run();
