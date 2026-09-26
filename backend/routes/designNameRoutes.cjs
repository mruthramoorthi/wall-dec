const express = require('express');
const router = express.Router();
const designNameController = require('../controllers/designNameController.cjs');

router.get('/', designNameController.list);
router.get('/:uid', designNameController.getByUid);
router.post('/', designNameController.create);
router.put('/:uid', designNameController.update);
router.delete('/:uid', designNameController.remove);

module.exports = router;
