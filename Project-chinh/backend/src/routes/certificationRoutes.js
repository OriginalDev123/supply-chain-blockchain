const express = require('express');
const router = express.Router();
const Certification = require('../models/Certification');

router.post('/', async (req, res) => {
  try {
    const cert = new Certification(req.body);
    const saved = await cert.save();
    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/product/:productId', async (req, res) => {
  try {
    const certs = await Certification.getByProduct(parseInt(req.params.productId));
    res.json({ success: true, data: certs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/product/:productId/valid', async (req, res) => {
  try {
    const certs = await Certification.getValidCertifications(parseInt(req.params.productId));
    res.json({ success: true, data: certs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const { productId, certification, passed } = req.query;
    const filter = {};
    if (productId) filter.productId = parseInt(productId);
    if (certification) filter.certification = certification;
    if (passed !== undefined) filter.passed = passed === 'true';

    const certs = await Certification.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: certs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
