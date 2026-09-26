const designNameModel = require('../models/designNameModel.cjs');
const productNameModel = require('../models/productNameModel.cjs');

async function list(req, res, next) {
  try {
    if (req.query.all === 'true') {
      const data = await designNameModel.listAllActive(req.query.product_name_uid || req.query.productNameUid);
      return res.json({ data });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize, 10) || 20));
    const offset = (page - 1) * pageSize;
    const search = req.query.search || req.query.q || '';
    const sortBy = req.query.sortBy || 'design_name';
    const sortDir = req.query.sortDir || 'ASC';
    const productNameUid = req.query.product_name_uid || req.query.productNameUid || null;
    const isActive = req.query.isActive !== undefined ? req.query.isActive : null;

    const { rows, total } = await designNameModel.list({
      pageSize,
      offset,
      search,
      sortBy,
      sortDir,
      productNameUid,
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
    const data = await designNameModel.findByUid(req.params.uid);
    if (!data) {
      return res.status(404).json({ error: 'Design name not found' });
    }
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { product_name_uid, design_name, design_code, color_tone, description, is_active } = req.body;
    if (!product_name_uid || !product_name_uid.trim()) {
      return res.status(400).json({ error: 'Product selection is required' });
    }
    if (!design_name || !design_name.trim()) {
      return res.status(400).json({ error: 'Design name is required' });
    }

    // Verify product exists
    const product = await productNameModel.findByUid(product_name_uid);
    if (!product) {
      return res.status(400).json({ error: 'Selected product does not exist' });
    }

    // Check duplicate within same product
    const existing = await designNameModel.findByNameAndProduct(design_name, product_name_uid);
    if (existing) {
      return res.status(400).json({ error: 'A design with this name already exists for this product' });
    }

    const data = await designNameModel.create({
      product_name_uid,
      design_name,
      design_code,
      color_tone,
      description,
      is_active
    });

    res.status(201).json({ data, message: 'Design name created successfully' });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { uid } = req.params;
    const existing = await designNameModel.findByUid(uid);
    if (!existing) {
      return res.status(404).json({ error: 'Design name not found' });
    }

    const { product_name_uid, design_name, design_code, color_tone, description, is_active } = req.body;
    if (!product_name_uid || !product_name_uid.trim()) {
      return res.status(400).json({ error: 'Product selection is required' });
    }
    if (!design_name || !design_name.trim()) {
      return res.status(400).json({ error: 'Design name is required' });
    }

    // Verify product exists
    const product = await productNameModel.findByUid(product_name_uid);
    if (!product) {
      return res.status(400).json({ error: 'Selected product does not exist' });
    }

    // Check duplicate within same product
    const duplicate = await designNameModel.findByNameAndProduct(design_name, product_name_uid, uid);
    if (duplicate) {
      return res.status(400).json({ error: 'Another design with this name already exists for this product' });
    }

    const data = await designNameModel.edit(uid, {
      product_name_uid,
      design_name,
      design_code,
      color_tone,
      description,
      is_active
    });

    res.json({ data, message: 'Design name updated successfully' });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const { uid } = req.params;
    const existing = await designNameModel.findByUid(uid);
    if (!existing) {
      return res.status(404).json({ error: 'Design name not found' });
    }

    await designNameModel.softDelete(uid);
    res.json({ success: true, message: 'Design name deleted successfully' });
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
