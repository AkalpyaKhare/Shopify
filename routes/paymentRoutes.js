const express = require('express');
const { createCodOrder } = require('../controller/paymentcontroller');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/cod', protect, createCodOrder);

module.exports = router;
