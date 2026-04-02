const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const paymentRoutes = require('./routes/paymentRoutes');
const productRoutes = require('./routes/productRoutes');
const journeyRoutes = require('./routes/journeyRoutes');
const certificationRoutes = require('./routes/certificationRoutes');
const participantRoutes = require('./routes/participantRoutes');
const blockchainRoutes = require('./routes/blockchainRoutes');
const ipfsRoutes = require('./routes/ipfsRoutes');
const registerRoutes = require('./routes/registerRoutes');

const { startEventListeners } = require('./services/eventListener');
const blockchain = require('./services/blockchainService');

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/payments', paymentRoutes);
app.use('/api/products', productRoutes);
app.use('/api/journey', journeyRoutes);
app.use('/api/certifications', certificationRoutes);
app.use('/api/participants', participantRoutes);
app.use('/api/blockchain', blockchainRoutes);
app.use('/api/ipfs', ipfsRoutes);
app.use('/api/register', registerRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'MongoDB connected',
        timestamp: new Date().toISOString()
    });
});

// Blockchain health
app.get('/api/blockchain/health', async (req, res) => {
    try {
        const connected = blockchain.isConnected();
        const blockNumber = connected ? await blockchain.getBlockNumber() : null;
        res.json({
            status: connected ? 'OK' : 'ERROR',
            connected,
            blockNumber,
            rpcUrl: process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:7545',
            contractAddress: process.env.CONTRACT_ADDRESS || '',
            timestamp: new Date().toISOString()
        });
    } catch (err) {
        res.status(500).json({
            status: 'ERROR',
            connected: false,
            error: err.message
        });
    }
});

// ============================================================
// KẾT NỐI MONGODB VÀ KHỞI ĐỘNG SERVER
// ============================================================

mongoose.connect(process.env.MONGO_URI)
    .then(async () => {
        console.log('✅ MongoDB connected successfully');

        // Khởi động blockchain event listener
        try {
            const connected = blockchain.isConnected();
            if (connected) {
                const contract = blockchain.getContract();
                startEventListeners(contract);
                console.log('✅ Blockchain event listener started');
            } else {
                console.warn('⚠️ Blockchain not connected. Event listeners not started.');
                console.warn('   Make sure Ganache is running on port 7545');
            }
        } catch (err) {
            console.warn('⚠️ Khong the khoi dong event listener:', err.message);
        }

        app.listen(process.env.PORT, () => {
            console.log(`🚀 Server running on http://localhost:${process.env.PORT}`);
            console.log(`📡 Blockchain API: http://localhost:${process.env.PORT}/api/blockchain`);
            console.log(`🔗 Blockchain RPC: ${process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:7545'}`);
            console.log(`📝 Contract Address: ${process.env.CONTRACT_ADDRESS || 'not set'}`);
        });
    })
    .catch((err) => {
        console.error('❌ MongoDB connection error:', err.message);
        process.exit(1);
    });

module.exports = app;
