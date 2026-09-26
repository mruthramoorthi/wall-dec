const offerModel = require('../models/offerModel.cjs');
const { parsePagination } = require('../utils/pagination.cjs');
const { ApiError } = require('../middleware/errorHandler.cjs');
const path = require('path');

exports.list = async (req, res, next) => {
  try {
    const { page, pageSize, offset, search } = parsePagination(req.query);
    const { sortBy = 'entry_datetime', sortDir = 'DESC', isActive, targetType } = req.query;

    const { rows, total } = await offerModel.list({
      pageSize,
      offset,
      search,
      sortBy,
      sortDir,
      isActive,
      targetType
    });

    res.json({
      data: rows,
      page,
      pageSize,
      total,
      sortBy,
      sortDir
    });
  } catch (err) {
    next(err);
  }
};

exports.get = async (req, res, next) => {
  try {
    const row = await offerModel.findByUid(req.params.uid);
    if (!row) throw new ApiError(404, 'Offer not found');
    res.json({ data: row });
  } catch (err) {
    next(err);
  }
};

exports.getActive = async (req, res, next) => {
  try {
    const rows = await offerModel.getActiveOffers();
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { title, start_date, end_date } = req.body;
    if (!title || !title.trim()) {
      throw new ApiError(400, 'Offer Title is required.', 'title');
    }
    if (!start_date) {
      throw new ApiError(400, 'Start Date is required.', 'start_date');
    }
    if (!end_date) {
      throw new ApiError(400, 'End Date is required.', 'end_date');
    }

    const row = await offerModel.create(req.body);
    res.status(201).json({ data: row, message: 'Offer created successfully' });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const existing = await offerModel.findByUid(req.params.uid);
    if (!existing) throw new ApiError(404, 'Offer not found');

    const { title, start_date, end_date } = req.body;
    if (!title || !title.trim()) {
      throw new ApiError(400, 'Offer Title is required.', 'title');
    }
    if (!start_date) {
      throw new ApiError(400, 'Start Date is required.', 'start_date');
    }
    if (!end_date) {
      throw new ApiError(400, 'End Date is required.', 'end_date');
    }

    const row = await offerModel.edit(req.params.uid, req.body);
    res.json({ data: row, message: 'Offer updated successfully' });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const existing = await offerModel.findByUid(req.params.uid);
    if (!existing) throw new ApiError(404, 'Offer not found');

    await offerModel.softDelete(req.params.uid);
    res.json({ ok: true, message: 'Offer deleted successfully' });
  } catch (err) {
    next(err);
  }
};

exports.toggleStatus = async (req, res, next) => {
  try {
    const existing = await offerModel.findByUid(req.params.uid);
    if (!existing) throw new ApiError(404, 'Offer not found');

    const updated = await offerModel.toggleActive(req.params.uid, Boolean(req.body.is_active));
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
};

exports.uploadMedia = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, 'No media file provided for upload');
    }
    const ext = path.extname(req.file.filename).toLowerCase();
    let mediaType = 'image';
    if (['.mp4', '.webm', '.mov'].includes(ext)) mediaType = 'video';
    else if (ext === '.gif') mediaType = 'gif';

    res.json({
      ok: true,
      filename: req.file.filename,
      media_type: mediaType,
      url: `/images/${req.file.filename}`
    });
  } catch (err) {
    next(err);
  }
};
