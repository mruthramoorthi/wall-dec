const settingsModel = require('../models/settingsModel.cjs');
const billModel = require('../models/billModel.cjs');
const pool = require('../config/db.cjs');

async function runTest() {
  try {
    console.log('--- Testing Bill Prefix Setting & Invoice Logic ---');

    // 1. Check current setting
    const originalPrefix = await settingsModel.getSetting('bill_prefix', 'BILL-');
    console.log('Original bill_prefix:', JSON.stringify(originalPrefix));

    // 2. Test with empty prefix
    console.log('\nTesting with EMPTY prefix:');
    await settingsModel.updateSetting('bill_prefix', '');
    const emptyFormatted = await settingsModel.formatBillNumber(36);
    console.log('Formatted bill #36 with empty prefix:', JSON.stringify(emptyFormatted));
    if (emptyFormatted !== '0036') {
      throw new Error(`Expected '0036', got ${JSON.stringify(emptyFormatted)}`);
    }

    const billsEmpty = await billModel.list({ pageSize: 1 });
    if (billsEmpty.rows.length > 0) {
      console.log('billModel.list with empty prefix:', billsEmpty.rows[0].bill_number);
      if (billsEmpty.rows[0].bill_number.startsWith('BILL-')) {
        throw new Error(`Expected numeric bill_number without prefix, got: ${billsEmpty.rows[0].bill_number}`);
      }
    }

    // 3. Test with custom prefix "INV/"
    console.log('\nTesting with custom prefix "INV/":');
    await settingsModel.updateSetting('bill_prefix', 'INV/');
    const customFormatted = await settingsModel.formatBillNumber(36);
    console.log('Formatted bill #36 with "INV/":', JSON.stringify(customFormatted));
    if (customFormatted !== 'INV/0036') {
      throw new Error(`Expected 'INV/0036', got ${JSON.stringify(customFormatted)}`);
    }

    const billsCustom = await billModel.list({ pageSize: 1 });
    if (billsCustom.rows.length > 0) {
      console.log('billModel.list with "INV/" prefix:', billsCustom.rows[0].bill_number);
      if (!billsCustom.rows[0].bill_number.startsWith('INV/')) {
        throw new Error(`Expected bill_number starting with INV/, got: ${billsCustom.rows[0].bill_number}`);
      }
    }

    // 4. Test with standard prefix "BILL-"
    console.log('\nTesting with standard prefix "BILL-":');
    await settingsModel.updateSetting('bill_prefix', 'BILL-');
    const standardFormatted = await settingsModel.formatBillNumber(36);
    console.log('Formatted bill #36 with "BILL-":', JSON.stringify(standardFormatted));
    if (standardFormatted !== 'BILL-0036') {
      throw new Error(`Expected 'BILL-0036', got ${JSON.stringify(standardFormatted)}`);
    }

    console.log('\n ALL BILL PREFIX TESTS PASSED CLEANLY!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exit(1);
  }
}

runTest();
