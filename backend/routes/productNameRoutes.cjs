const express = require('express');
const router = express.Router();
const productNameController = require('../controllers/productNameController.cjs');

router.get('/', productNameController.list);
router.get('/:uid', productNameController.getByUid);
router.post('/', productNameController.create);
router.put('/:uid', productNameController.update);
router.delete('/:uid', productNameController.remove);

module.exports = router;
