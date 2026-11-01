// Shared field validators used by controllers. Kept framework-free (plain
// functions returning true/false or a normalized value) so they're easy to
// unit test and reuse between controllers.

const NUMERIC_RE = /^\d+(\.\d+)?$/;
const ALPHA_NO_SPACE_RE = /^[A-Za-z]+$/;
const MOBILE_RE = /^\d{10}$/;
// Standard GSTIN pattern: 2-digit state code + 10-char PAN + entity code + 'Z' + checksum
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const STATE_GST_CODES = {
  'Jammu and Kashmir': '01',
  'Himachal Pradesh': '02',
  'Punjab': '03',
  'Chandigarh': '04',
  'Uttarakhand': '05',
  'Haryana': '06',
  'Delhi': '07',
  'Rajasthan': '08',
  'Uttar Pradesh': '09',
  'Bihar': '10',
  'Sikkim': '11',
  'Arunachal Pradesh': '12',
  'Nagaland': '13',
  'Manipur': '14',
  'Mizoram': '15',
  'Tripura': '16',
  'Meghalaya': '17',
  'Assam': '18',
  'West Bengal': '19',
  'Jharkhand': '20',
  'Odisha': '21',
  'Chhattisgarh': '22',
  'Madhya Pradesh': '23',
  'Gujarat': '24',
  'Maharashtra': '27',
  'Andhra Pradesh': '37',
  'Karnataka': '29',
  'Goa': '30',
  'Kerala': '32',
  'Tamil Nadu': '33',
  'Puducherry': '34',
  'Telangana': '36',
};

const TRADE_NAME_RE = /^[A-Za-z0-9\s&.,'-]{2,100}$/;

const isNumeric = (v) => typeof v !== 'undefined' && v !== null && v !== '' && NUMERIC_RE.test(String(v).trim());
const isAlphaNoSpace = (v) => typeof v === 'string' && ALPHA_NO_SPACE_RE.test(v);
const isTradeName = (v) => typeof v === 'string' && TRADE_NAME_RE.test(v.trim());
const isMobile = (v) => typeof v === 'string' && MOBILE_RE.test(v);
const isDealerCode = (v) => typeof v === 'string' && v.length === 5;
const isGstin = (v) => typeof v === 'string' && GSTIN_RE.test(v);
const isGstinStateMatch = (gstin, state) => {
  if (!gstin || !state) return true;
  const expectedCode = STATE_GST_CODES[state];
  if (!expectedCode) return true;
  return gstin.trim().toUpperCase().slice(0, 2) === expectedCode;
};

function required(fields, body) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || body[f] === '');
  return missing;
}

module.exports = { isNumeric, isAlphaNoSpace, isTradeName, isMobile, isDealerCode, isGstin, isGstinStateMatch, STATE_GST_CODES, required };
