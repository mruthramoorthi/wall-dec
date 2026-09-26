const productNameModel = require('../models/productNameModel.cjs');
const { ApiError } = require('../middleware/errorHandler.cjs');

async function list(req, res, next) {
  try {
    if (req.query.all === 'true') {
      const data = await productNameModel.listAllActive();
      return res.json({ data });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize, 10) || 20));
    const offset = (page - 1) * pageSize;
    const search = req.query.search || req.query.q || '';
    const sortBy = req.query.sortBy || 'product_name';
    const sortDir = req.query.sortDir || 'ASC';
    const isActive = req.query.isActive !== undefined ? req.query.isActive : null;

    const { rows, total } = await productNameModel.list({
      pageSize,
      offset,
      search,
      sortBy,
      sortDir,
      isActive
    });

    res.json({
      data: rows,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize) || 1
    });
  } catch (err) {
    next(err);
  }
}

async function getByUid(req, res, next) {
  try {
    const data = await productNameModel.findByUid(req.params.uid);
    if (!data) {
      return res.status(404).json({ error: 'Product name not found' });
    }
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { product_name, product_code, hsn_code, description, is_active } = req.body;
    if (!product_name || !product_name.trim()) {
      return res.status(400).json({ error: 'Product name is required' });
    }

    // Check duplicate
    const existing = await productNameModel.findByName(product_name);
    if (existing) {
      return res.status(400).json({ error: 'A product with this name already exists' });
    }

    const data = await productNameModel.create({
      product_name,
      product_code,
      hsn_code,
      description,
      is_active
    });

    res.status(201).json({ data, message: 'Product name created successfully' });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { uid } = req.params;
    const existing = await productNameModel.findByUid(uid);
    if (!existing) {
      return res.status(404).json({ error: 'Product name not found' });
    }

    const { product_name, product_code, hsn_code, description, is_active } = req.body;
    if (!product_name || !product_name.trim()) {
      return res.status(400).json({ error: 'Product name is required' });
    }

    // Check duplicate if name changed
    const duplicate = await productNameModel.findByName(product_name, uid);
    if (duplicate) {
      return res.status(400).json({ error: 'Another product with this name already exists' });
    }

    const data = await productNameModel.edit(uid, {
      product_name,
      product_code,
      hsn_code,
      description,
      is_active
    });

    res.json({ data, message: 'Product name updated successfully' });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const { uid } = req.params;
    const existing = await productNameModel.findByUid(uid);
    if (!existing) {
      return res.status(404).json({ error: 'Product name not found' });
    }

    await productNameModel.softDelete(uid);
    res.json({ success: true, message: 'Product name deleted successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  list,
  getByUid,
  create,
  update,
  remove
};
