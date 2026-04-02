const express = require('express');
const router = express.Router();
const blockchain = require('../services/blockchainService');

// ============================================================
// MAPPING: FRONTEND -> BLOCKCHAIN SERVICE LAYER
// ============================================================

// --- BLOCKCHAIN HEALTH ---

router.get('/health', async (req, res) => {
    try {
        const connected = blockchain.isConnected();
        const blockNumber = connected ? await blockchain.getBlockNumber() : null;
        res.json({
            success: true,
            data: {
                connected,
                blockNumber,
                rpcUrl: process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:7545',
                contractAddress: process.env.CONTRACT_ADDRESS || ''
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// --- PARTICIPANT ---

// POST /api/blockchain/participant/register
router.post('/participant/register', async (req, res) => {
    try {
        const { address, name, location, phone, role, active, fromAddress } = req.body;
        if (!address || !name || role === undefined || !fromAddress) {
            return res.status(400).json({ success: false, message: 'Thieu thong tin bat buoc' });
        }
        const result = await blockchain.registerParticipant(address, name, location, phone, parseInt(role), !!active, fromAddress);
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// GET /api/blockchain/participant/:address
router.get('/participant/:address', async (req, res) => {
    try {
        const participant = await blockchain.getParticipant(req.params.address);
        res.json({ success: true, data: participant });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// GET /api/blockchain/participants
router.get('/participants', async (req, res) => {
    try {
        const participants = await blockchain.getAllParticipants();
        res.json({ success: true, data: participants });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// --- PRODUCTS ---

// POST /api/blockchain/product/create
router.post('/product/create', async (req, res) => {
    try {
        const { name, seed, imgHash, log, fromAddress } = req.body;
        if (!name || !fromAddress) {
            return res.status(400).json({ success: false, message: 'Thieu thong tin bat buoc' });
        }
        const result = await blockchain.createProduct(
            name,
            seed || '',
            imgHash || 'https://ipfs.io/ipfs/',
            log || 'Giai doan dau canh tac',
            fromAddress
        );
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// PUT /api/blockchain/product/farming-log
router.put('/product/farming-log', async (req, res) => {
    try {
        const { productId, log, fromAddress } = req.body;
        if (!productId || !log || !fromAddress) {
            return res.status(400).json({ success: false, message: 'Thieu thong tin bat buoc' });
        }
        const result = await blockchain.updateFarmingLog(parseInt(productId), log, fromAddress);
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// PUT /api/blockchain/product/harvest
router.put('/product/harvest', async (req, res) => {
    try {
        const { productId, date, fromAddress } = req.body;
        if (!productId || !fromAddress) {
            return res.status(400).json({ success: false, message: 'Thieu thong tin bat buoc' });
        }
        const result = await blockchain.confirmHarvest(
            parseInt(productId),
            date || new Date().toLocaleDateString('vi-VN'),
            fromAddress
        );
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// PUT /api/blockchain/product/status
router.put('/product/status', async (req, res) => {
    try {
        const { productId, status, location, temperature, humidity, fromAddress } = req.body;
        if (!productId || status === undefined || !fromAddress) {
            return res.status(400).json({ success: false, message: 'Thieu thong tin bat buoc' });
        }
        const result = await blockchain.updateProductStatus(
            parseInt(productId),
            parseInt(status),
            location || '',
            temperature || 0,
            humidity || 0,
            fromAddress
        );
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// PUT /api/blockchain/product/storage-conditions
router.put('/product/storage-conditions', async (req, res) => {
    try {
        const { productId, temperature, humidity, fromAddress } = req.body;
        if (!productId || !fromAddress) {
            return res.status(400).json({ success: false, message: 'Thieu thong tin bat buoc' });
        }
        const result = await blockchain.updateStorageConditions(
            parseInt(productId),
            temperature || 0,
            humidity || 0,
            fromAddress
        );
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// PUT /api/blockchain/product/confirm-received
router.put('/product/confirm-received', async (req, res) => {
    try {
        const { productId, location, fromAddress } = req.body;
        if (!productId || !fromAddress) {
            return res.status(400).json({ success: false, message: 'Thieu thong tin bat buoc' });
        }
        const result = await blockchain.confirmReceivedAtRetailer(
            parseInt(productId),
            location || 'Cua hang ban le',
            fromAddress
        );
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// PUT /api/blockchain/product/confirm-sold
router.put('/product/confirm-sold', async (req, res) => {
    try {
        const { productId, fromAddress } = req.body;
        if (!productId || !fromAddress) {
            return res.status(400).json({ success: false, message: 'Thieu thong tin bat buoc' });
        }
        const result = await blockchain.confirmSold(parseInt(productId), fromAddress);
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// PUT /api/blockchain/product/quality-certification
router.put('/product/quality-certification', async (req, res) => {
    try {
        const { productId, certification, testResults, passed, inspector, inspectionDate, fromAddress } = req.body;
        if (!productId || !fromAddress) {
            return res.status(400).json({ success: false, message: 'Thieu thong tin bat buoc' });
        }
        const result = await blockchain.addQualityCertification(
            parseInt(productId),
            parseInt(certification) || 0,
            testResults || '',
            !!passed,
            inspector || 'Trung tam kiem dinh',
            inspectionDate || new Date().toLocaleDateString('vi-VN'),
            fromAddress
        );
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// --- VIEW FUNCTIONS (READ-ONLY) ---

// GET /api/blockchain/products
router.get('/products', async (req, res) => {
    try {
        const products = await blockchain.getAllProducts();
        res.json({ success: true, data: products });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// GET /api/blockchain/product/:id
router.get('/product/:id', async (req, res) => {
    try {
        const product = await blockchain.getProductDetails(parseInt(req.params.id));
        res.json({ success: true, data: product });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// GET /api/blockchain/journey/:productId
router.get('/journey/:productId', async (req, res) => {
    try {
        const count = await blockchain.getJourneyCount(parseInt(req.params.productId));
        const steps = [];
        for (let i = 0; i < parseInt(count); i++) {
            const step = await blockchain.getJourneyStep(parseInt(req.params.productId), i);
            steps.push(step);
        }
        res.json({ success: true, data: steps });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// GET /api/blockchain/certifications/:productId
router.get('/certifications/:productId', async (req, res) => {
    try {
        const count = await blockchain.getQualityCertificationCount(parseInt(req.params.productId));
        const certs = [];
        for (let i = 0; i < parseInt(count); i++) {
            const cert = await blockchain.getQualityCertification(parseInt(req.params.productId), i);
            certs.push(cert);
        }
        res.json({ success: true, data: certs });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// GET /api/blockchain/certification/:productId/latest
router.get('/certification/:productId/latest', async (req, res) => {
    try {
        const result = await blockchain.getLatestQualityCertification(parseInt(req.params.productId));
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ============================================================
// EXPORT
// ============================================================

module.exports = router;
