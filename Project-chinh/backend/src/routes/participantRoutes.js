const express = require('express');
const router = express.Router();
const Participant = require('../models/Participant');

router.post('/', async (req, res) => {
  try {
    const participant = new Participant(req.body);
    const saved = await participant.save();
    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'Wallet address already registered' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const { role, active } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (active !== undefined) filter.isActive = active === 'true';

    const participants = await Participant.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: participants });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/role/:role', async (req, res) => {
  try {
    const participants = await Participant.getByRole(req.params.role);
    res.json({ success: true, data: participants });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/wallet/:address', async (req, res) => {
  try {
    const participant = await Participant.findByWallet(req.params.address);
    if (!participant) return res.status(404).json({ success: false, message: 'Participant not found' });
    res.json({ success: true, data: participant });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const participant = await Participant.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!participant) return res.status(404).json({ success: false, message: 'Participant not found' });
    res.json({ success: true, data: participant });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
