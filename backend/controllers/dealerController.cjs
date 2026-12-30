const dealerModel = require('../models/dealerModel.cjs');
const { parsePagination, parseSort } = require('../utils/pagination.cjs');
const { isTradeName, isDealerCode, isMobile, isGstin, isGstinStateMatch, required } = require('../utils/validators.cjs');
const { ApiError } = require('../middleware/errorHandler.cjs');

const MANDATORY = ['dealer_name', 'dealer_code', 'mobile_number', 'city', 'state'];

function validateBody(body) {
  const missing = required(MANDATORY, body);
  if (missing.length) throw new ApiError(400, `Missing required field(s): ${missing.join(', ')}`, missing[0]);
  if (!isTradeName(body.dealer_name)) throw new ApiError(400, 'Dealer name must be valid trade name (letters, numbers, spaces, & . -)', 'dealer_name');
  if (!isDealerCode(body.dealer_code)) throw new ApiError(400, 'Dealer code must be exactly 5 characters', 'dealer_code');
  if (!isMobile(body.mobile_number)) throw new ApiError(400, 'Mobile number must be exactly 10 digits', 'mobile_number');
  if (body.gstin) {
    if (!isGstin(body.gstin)) throw new ApiError(400, 'Invalid GSTIN format', 'gstin');
    if (!isGstinStateMatch(body.gstin, body.state)) {
      throw new ApiError(400, `GSTIN state prefix (${body.gstin.trim().toUpperCase().slice(0, 2)}) does not match state '${body.state}'`, 'gstin');
    }
  }
}

async function assertNoConflicts(body, excludeUid = null) {
  const conflicts = await dealerModel.findConflicts(body, excludeUid);
  const field = Object.keys(conflicts)[0];
  if (field) throw new ApiError(409, `${field.replace('_', ' ')} already in use`, field);
}

exports.list = async (req, res, next) => {
  try {
    const { page, pageSize, offset, search } = parsePagination(req.query);
    const { sortColumn, sortDir, sortKey } = parseSort(req.query, dealerModel.SORT_COLUMNS, 'entry_datetime');
    const { rows, total } = await dealerModel.list({ pageSize, offset, search, sortColumn, sortDir });
    res.json({ data: rows, page, pageSize, total, sortBy: sortKey, sortDir });
  } catch (err) { next(err); }
};

exports.get = async (req, res, next) => {
  try {
    const row = await dealerModel.findByUid(req.params.uid);
    if (!row) throw new ApiError(404, 'Not found');
    res.json({ data: row });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    validateBody(req.body);
    await assertNoConflicts(req.body);
    const row = await dealerModel.create(req.body);
    res.status(201).json({ data: row });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    validateBody(req.body);
    const existing = await dealerModel.findByUid(req.params.uid);
    if (!existing) throw new ApiError(404, 'Not found');
    await assertNoConflicts(req.body, req.params.uid);
    const row = await dealerModel.edit(req.params.uid, req.body);
    res.json({ data: row });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const usage = await dealerModel.checkUsage(req.params.uid);
    if (usage.linked) {
      throw new ApiError(400, `Cannot delete dealer: linked to ${usage.count} active record(s) in ${usage.module}`);
    }
    const ok = await dealerModel.softDelete(req.params.uid);
    if (!ok) throw new ApiError(404, 'Not found');
    res.status(204).send();
  } catch (err) { next(err); }
};
