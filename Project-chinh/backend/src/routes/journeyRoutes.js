const express = require('express');
const router = express.Router();
const JourneyStep = require('../models/JourneyStep');

router.post('/', async (req, res) => {
  try {
    const step = new JourneyStep(req.body);
    const saved = await step.save();
    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/product/:productId', async (req, res) => {
  try {
    const steps = await JourneyStep.getProductJourney(parseInt(req.params.productId));
    res.json({ success: true, data: steps });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const { productId, status } = req.query;
    const filter = {};
    if (productId) filter.productId = parseInt(productId);
    if (status) filter.status = parseInt(status);

    const steps = await JourneyStep.find(filter).sort({ productId: 1, stepIndex: 1 });
    res.json({ success: true, data: steps });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const step = await JourneyStep.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!step) return res.status(404).json({ success: false, message: 'Journey step not found' });
    res.json({ success: true, data: step });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
