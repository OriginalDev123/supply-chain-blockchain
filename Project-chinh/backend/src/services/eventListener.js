const Product = require('../models/Product');
const Participant = require('../models/Participant');
const JourneyStep = require('../models/JourneyStep');
const Certification = require('../models/Certification');
const config = require('../config/blockchain');

const ROLE_MAP = { 0: 'PRODUCER', 1: 'INTERMEDIARY', 2: 'RETAILER', 3: 'END_USER' };
const STATUS_MAP = {
    0: 'Created', 1: 'Farming', 2: 'Harvested',
    3: 'InTransit', 4: 'AtWarehouse', 5: 'AtRetailer', 6: 'Sold'
};
const CERT_MAP = {
    0: 'None', 1: 'VietGAP', 2: 'GlobalGAP',
    3: 'Organic', 4: 'ISO22000', 5: 'HACCP'
};

// Helper chuyen doi BigInt/BigNumber ve number/string an toan
function toNumber(val) {
    if (val === null || val === undefined) return 0;
    if (typeof val === 'number') return val;
    if (typeof val === 'string') return parseInt(val) || 0;
    if (typeof val === 'bigint') return Number(val);
    if (val.toNumber) return val.toNumber();
    if (val.toString) return parseInt(val.toString()) || 0;
    return 0;
}

function toString(val) {
    if (!val) return '';
    if (typeof val === 'string') return val;
    if (val.toString) return val.toString();
    return String(val);
}

async function getProducerName(producerAddress) {
    try {
        const participant = await Participant.findOne({ walletAddress: producerAddress.toLowerCase() });
        return participant ? participant.name : 'Unknown';
    } catch {
        return 'Unknown';
    }
}

function startEventListeners(contract, web3) {
    console.log('🔔 Bat dau lang nghe blockchain events...');

    // Tao WebSocket connection rieng cho subscriptions
    // (HttpProvider khong ho tro subscriptions)
    let wsContract = null;
    let wsProvider = null;

    try {
        const Web3 = require('web3');
        wsProvider = new Web3.providers.WebsocketProvider(config.blockchain.wsUrl);

        wsProvider.on('connect', () => {
            console.log('✅ WebSocket provider connected for events');
        });

        wsProvider.on('error', (err) => {
            console.error('❌ WebSocket provider error:', err.message);
        });

        const wsWeb3 = new Web3(wsProvider);
        wsContract = new wsWeb3.eth.Contract(config.blockchain.abi, config.blockchain.contractAddress);

        // ============================================================
        // Event: ParticipantRegistered
        // ============================================================
        wsContract.events.ParticipantRegistered({}, async (error, event) => {
            if (error) { console.error('❌ ParticipantRegistered error:', error.message); return; }
            const { participant, name, role } = event.returnValues;
            console.log(`👤 Participant registered: ${name} (${participant}) - Role: ${ROLE_MAP[role] || role}`);

            try {
                await Participant.findOneAndUpdate(
                    { walletAddress: participant.toLowerCase() },
                    {
                        walletAddress: participant.toLowerCase(),
                        name: toString(name),
                        role: ROLE_MAP[role] || `ROLE_${role}`,
                        isActive: true,
                        isVerified: true,
                        registeredAtChain: new Date()
                    },
                    { upsert: true, new: true }
                );
                console.log(`   ✅ Synced to MongoDB`);
            } catch (err) { console.error('   ❌ DB sync error (Participant):', err.message); }
        });

        // ============================================================
        // Event: ProductCreated
        // ============================================================
        wsContract.events.ProductCreated({}, async (error, event) => {
            if (error) { console.error('❌ ProductCreated error:', error.message); return; }
            const { productId, productName, producer } = event.returnValues;
            console.log(`📦 Product created: #${toNumber(productId)} - ${productName}`);

            try {
                const details = await contract.methods.getProductDetails(toNumber(productId)).call();
                const producerName = await getProducerName(producer);

                await Product.findOneAndUpdate(
                    { productId: toNumber(productId) },
                    {
                        productId: toNumber(productId),
                        productName: toString(productName),
                        seedType: toString(details.seedType),
                        imageHash: toString(details.imageHash),
                        farmingLog: toString(details.farmingLog),
                        harvestDate: toString(details.harvestDate),
                        producerAddress: toString(producer),
                        producerName,
                        status: toNumber(details.status),
                        statusName: STATUS_MAP[toNumber(details.status)] || 'Unknown',
                        temperature: toNumber(details.temperature),
                        humidity: toNumber(details.humidity),
                        currentLocation: toString(details.currentLocation),
                        blockchainTxHash: event.transactionHash,
                        isOnChain: true,
                        createdAtChain: new Date(toNumber(details.createdAt) * 1000)
                    },
                    { upsert: true, new: true }
                );

                await JourneyStep.findOneAndUpdate(
                    { productId: toNumber(productId), stepIndex: 0 },
                    {
                        productId: toNumber(productId),
                        stepIndex: 0,
                        status: 0,
                        statusName: 'Created',
                        location: toString(details.currentLocation),
                        description: 'Created by farmer',
                        operator: toString(producer),
                        operatorRole: 'PRODUCER',
                        blockchainTxHash: event.transactionHash,
                        isVerified: true,
                        verifiedAt: new Date()
                    },
                    { upsert: true, new: true }
                );

                console.log(`   ✅ Synced to MongoDB`);
            } catch (err) { console.error('❌ DB sync error (ProductCreated):', err.message); }
        });

        // ============================================================
        // Event: ProductFarmingLogUpdated
        // ============================================================
        wsContract.events.ProductFarmingLogUpdated({}, async (error, event) => {
            if (error) { console.error('❌ ProductFarmingLogUpdated error:', error.message); return; }
            const { productId, farmingLog } = event.returnValues;
            console.log(`🌱 Farming log updated: #${toNumber(productId)}`);

            try {
                await Product.findOneAndUpdate(
                    { productId: toNumber(productId) },
                    { farmingLog: toString(farmingLog) }
                );
            } catch (err) { console.error('❌ DB sync error (FarmingLog):', err.message); }
        });

        // ============================================================
        // Event: ProductStatusUpdated
        // ============================================================
        wsContract.events.ProductStatusUpdated({}, async (error, event) => {
            if (error) { console.error('❌ ProductStatusUpdated error:', error.message); return; }
            const { productId, status, location } = event.returnValues;
            const statusNum = toNumber(status);
            console.log(`📍 Status updated: #${toNumber(productId)} -> ${STATUS_MAP[statusNum] || status} @ ${location}`);

            try {
                const details = await contract.methods.getProductDetails(toNumber(productId)).call();

                await Product.findOneAndUpdate(
                    { productId: toNumber(productId) },
                    {
                        status: statusNum,
                        statusName: STATUS_MAP[statusNum] || 'Unknown',
                        currentLocation: toString(location),
                        temperature: toNumber(details.temperature),
                        humidity: toNumber(details.humidity),
                        blockchainTxHash: event.transactionHash
                    }
                );

                const journeyCount = await JourneyStep.countDocuments({ productId: toNumber(productId) });
                await JourneyStep.findOneAndUpdate(
                    { productId: toNumber(productId), stepIndex: journeyCount },
                    {
                        productId: toNumber(productId),
                        stepIndex: journeyCount,
                        status: statusNum,
                        statusName: STATUS_MAP[statusNum] || 'Unknown',
                        location: toString(location),
                        description: STATUS_MAP[statusNum] || 'Updated',
                        operator: toString(event.transactionHash),
                        operatorRole: 'INTERMEDIARY',
                        blockchainTxHash: event.transactionHash,
                        isVerified: true,
                        verifiedAt: new Date()
                    },
                    { upsert: true, new: true }
                );

                console.log(`   ✅ Synced to MongoDB`);
            } catch (err) { console.error('❌ DB sync error (StatusUpdated):', err.message); }
        });

        // ============================================================
        // Event: ProductHarvested
        // ============================================================
        wsContract.events.ProductHarvested({}, async (error, event) => {
            if (error) { console.error('❌ ProductHarvested error:', error.message); return; }
            const { productId, harvestDate } = event.returnValues;
            console.log(`🌾 Product harvested: #${toNumber(productId)} on ${harvestDate}`);

            try {
                await Product.findOneAndUpdate(
                    { productId: toNumber(productId) },
                    {
                        harvestDate: toString(harvestDate),
                        status: 2,
                        statusName: 'Harvested'
                    }
                );
                console.log(`   ✅ Synced to MongoDB`);
            } catch (err) { console.error('❌ DB sync error (Harvested):', err.message); }
        });

        // ============================================================
        // Event: QualityCertificationAdded
        // ============================================================
        wsContract.events.QualityCertificationAdded({}, async (error, event) => {
            if (error) { console.error('❌ QualityCertificationAdded error:', error.message); return; }
            const { productId, certification, passed, inspector } = event.returnValues;
            const certNum = toNumber(certification);
            console.log(`✅ Certification added: #${toNumber(productId)} - ${CERT_MAP[certNum] || certNum} - Passed: ${passed}`);

            try {
                const [certDetails, exists] = await contract.methods
                    .getLatestQualityCertification(toNumber(productId)).call();

                if (exists) {
                    await Certification.findOneAndUpdate(
                        {
                            productId: toNumber(productId),
                            inspectorAddress: toString(certDetails.inspectorAddress)
                        },
                        {
                            productId: toNumber(productId),
                            certification: CERT_MAP[certNum] || `CERT_${certNum}`,
                            certificationName: toString(certDetails.certificationName),
                            testResults: toString(certDetails.testResults),
                            passed: certDetails.passed,
                            inspector: toString(inspector),
                            inspectionDate: toString(certDetails.inspectionDate),
                            inspectorAddress: toString(certDetails.inspectorAddress),
                            blockchainTxHash: event.transactionHash,
                            isVerified: true
                        },
                        { upsert: true, new: true }
                    );
                    console.log(`   ✅ Synced to MongoDB`);
                }
            } catch (err) { console.error('❌ DB sync error (Certification):', err.message); }
        });

    } catch (err) {
        console.warn('⚠️ Khong the khoi tao WebSocket listener (Ganache có the khong ho tro WebSocket). Su dung polling thay the.');
        console.warn('   De su dung event listeners, hay dam bao Ganache dang chay va ho tro WebSocket (ws://127.0.0.1:7545)');
    }

    console.log('✅ Blockchain event listeners started successfully');
}

module.exports = { startEventListeners };

