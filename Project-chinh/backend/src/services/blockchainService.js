const Web3 = require('web3');
const config = require('../config/blockchain');

let web3Instance = null;
let contractInstance = null;

// ============================================================
// KẾT NỐI BLOCKCHAIN
// ============================================================

function getWeb3() {
    if (!web3Instance) {
        web3Instance = new Web3(new Web3.providers.HttpProvider(config.blockchain.rpcUrl));
    }
    return web3Instance;
}

function getContract() {
    if (!contractInstance) {
        const web3 = getWeb3();
        contractInstance = new web3.eth.Contract(
            config.blockchain.abi,
            config.blockchain.contractAddress
        );
    }
    return contractInstance;
}

function isConnected() {
    try {
        const web3 = getWeb3();
        return web3.eth.net.isListening();
    } catch {
        return false;
    }
}

// ============================================================
// HELPER: GỌI VIEW FUNCTIONS (.call())
// ============================================================

async function callView(method) {
    return await method.call();
}

// ============================================================
// HELPER: GỬI TRANSACTION (.send())
// ============================================================

async function sendTransaction(method, from, extraGasBuffer = 1.3) {
    try {
        const gas = await method.estimateGas({ from });
        const gasWithBuffer = Math.floor(gas * extraGasBuffer);
        return await method.send({ from, gas: gasWithBuffer });
    } catch (err) {
        console.error('Transaction estimateGas failed:', err.message);
        // Fallback: thử gas cố định cao
        return await method.send({ from, gas: 2000000 });
    }
}

// ============================================================
// MAPPING CÁC SMART CONTRACT FUNCTION SANG JAVASCRIPT
// ============================================================

// --- PARTICIPANT ---

async function registerParticipant(address, name, location, phone, role, active, fromAddress) {
    const contract = getContract();
    const method = contract.methods.registerParticipant(address, name, location, phone, role, active);
    return await sendTransaction(method, fromAddress);
}

async function getParticipant(address) {
    const contract = getContract();
    return await contract.methods.participants(address).call();
}

async function getAllParticipants() {
    const contract = getContract();
    return await contract.methods.getAllParticipants().call();
}

// --- PRODUCTS ---

async function createProduct(name, seed, imgHash, log, fromAddress) {
    const contract = getContract();
    const method = contract.methods.createProduct(name, seed, imgHash, log);
    return await sendTransaction(method, fromAddress);
}

async function updateFarmingLog(productId, log, fromAddress) {
    const contract = getContract();
    const method = contract.methods.updateFarmingLog(parseInt(productId), log);
    return await sendTransaction(method, fromAddress);
}

async function confirmHarvest(productId, date, fromAddress) {
    const contract = getContract();
    const method = contract.methods.confirmHarvest(parseInt(productId), date);
    return await sendTransaction(method, fromAddress);
}

async function updateProductStatus(productId, status, location, temp, humid, fromAddress) {
    const contract = getContract();
    const method = contract.methods.updateProductStatus(
        parseInt(productId),
        parseInt(status),
        location,
        parseInt(temp) || 0,
        parseInt(humid) || 0
    );
    return await sendTransaction(method, fromAddress);
}

async function updateStorageConditions(productId, temp, humid, fromAddress) {
    const contract = getContract();
    const method = contract.methods.updateStorageConditions(
        parseInt(productId),
        parseInt(temp) || 0,
        parseInt(humid) || 0
    );
    return await sendTransaction(method, fromAddress);
}

async function confirmReceivedAtRetailer(productId, location, fromAddress) {
    const contract = getContract();
    const method = contract.methods.confirmReceivedAtRetailer(parseInt(productId), location);
    return await sendTransaction(method, fromAddress);
}

async function confirmSold(productId, fromAddress) {
    const contract = getContract();
    const method = contract.methods.confirmSold(parseInt(productId));
    return await sendTransaction(method, fromAddress);
}

async function addQualityCertification(productId, certification, testResults, passed, inspector, inspectionDate, fromAddress) {
    const contract = getContract();
    const method = contract.methods.addQualityCertification(
        parseInt(productId),
        parseInt(certification),
        testResults,
        passed,
        inspector,
        inspectionDate
    );
    return await sendTransaction(method, fromAddress);
}

// --- VIEW FUNCTIONS (READ-ONLY) ---

async function getAllProducts() {
    const contract = getContract();
    return await contract.methods.getAllProducts().call();
}

async function getProductDetails(productId) {
    const contract = getContract();
    return await contract.methods.getProductDetails(parseInt(productId)).call();
}

async function getJourneyCount(productId) {
    const contract = getContract();
    return await contract.methods.getJourneyCount(parseInt(productId)).call();
}

async function getJourneyStep(productId, index) {
    const contract = getContract();
    return await contract.methods.getJourneyStep(parseInt(productId), parseInt(index)).call();
}

async function getQualityCertificationCount(productId) {
    const contract = getContract();
    return await contract.methods.getQualityCertificationCount(parseInt(productId)).call();
}

async function getQualityCertification(productId, index) {
    const contract = getContract();
    return await contract.methods.getQualityCertification(parseInt(productId), parseInt(index)).call();
}

async function getLatestQualityCertification(productId) {
    const contract = getContract();
    return await contract.methods.getLatestQualityCertification(parseInt(productId)).call();
}

// --- BLOCKCHAIN INFO ---

async function getNetworkId() {
    const web3 = getWeb3();
    return await web3.eth.net.getId();
}

async function getBlockNumber() {
    const web3 = getWeb3();
    return await web3.eth.getBlockNumber();
}

async function getAccounts() {
    const web3 = getWeb3();
    return await web3.eth.getAccounts();
}

// ============================================================
// EXPORT
// ============================================================

module.exports = {
    // Core connections
    getWeb3,
    getContract,
    isConnected,

    // Participant
    registerParticipant,
    getParticipant,
    getAllParticipants,

    // Product write operations
    createProduct,
    updateFarmingLog,
    confirmHarvest,
    updateProductStatus,
    updateStorageConditions,
    confirmReceivedAtRetailer,
    confirmSold,
    addQualityCertification,

    // Product read operations
    getAllProducts,
    getProductDetails,

    // Journey
    getJourneyCount,
    getJourneyStep,

    // Certification
    getQualityCertificationCount,
    getQualityCertification,
    getLatestQualityCertification,

    // Network info
    getNetworkId,
    getBlockNumber,
    getAccounts,
};
