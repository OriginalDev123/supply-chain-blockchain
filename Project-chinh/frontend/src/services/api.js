const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

async function request(method, endpoint, body = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json'
        }
    };

    if (body) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(`${API_BASE}${endpoint}`, options);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    return data;
}

export const api = {
    // ============================================================
    // BLOCKCHAIN OPERATIONS (via backend service layer)
    // ============================================================

    // --- Blockchain Health ---
    getBlockchainHealth: () => request('GET', '/blockchain/health'),

    // --- Participants ---
    getParticipant: (address) => request('GET', `/blockchain/participant/${address}`),
    getAllParticipants: () => request('GET', '/blockchain/participants'),
    registerParticipant: (data) => request('POST', '/blockchain/participant/register', data),

    // --- Products (Write) ---
    createProduct: (data) => request('POST', '/blockchain/product/create', data),
    updateFarmingLog: (data) => request('PUT', '/blockchain/product/farming-log', data),
    confirmHarvest: (data) => request('PUT', '/blockchain/product/harvest', data),
    updateProductStatus: (data) => request('PUT', '/blockchain/product/status', data),
    updateStorageConditions: (data) => request('PUT', '/blockchain/product/storage-conditions', data),
    confirmReceivedAtRetailer: (data) => request('PUT', '/blockchain/product/confirm-received', data),
    confirmSold: (data) => request('PUT', '/blockchain/product/confirm-sold', data),
    addQualityCertification: (data) => request('PUT', '/blockchain/product/quality-certification', data),

    // --- Products (Read) ---
    getAllProducts: () => request('GET', '/blockchain/products'),
    getProductDetails: (id) => request('GET', `/blockchain/product/${id}`),

    // --- Journey ---
    getProductJourney: (productId) => request('GET', `/blockchain/journey/${productId}`),

    // --- Certifications ---
    getProductCertifications: (productId) => request('GET', `/blockchain/certifications/${productId}`),
    getLatestCertification: (productId) => request('GET', `/blockchain/certification/${productId}/latest`),

    // ============================================================
    // IPFS UPLOAD (via backend proxy)
    // ============================================================

    uploadToIPFS: async (file) => {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(`${API_BASE}/ipfs/upload`, {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (!data.success) {
            throw new Error(data.message || 'Upload failed');
        }

        return data.data;
    },

    // ============================================================
    // MONGODB BACKUP OPERATIONS (đọc từ MongoDB đã sync từ blockchain)
    // ============================================================

    // Products (MongoDB backup - từ event sync)
    getProductsMongo: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request('GET', `/products${query ? '?' + query : ''}`);
    },
    getProductMongo: (id) => request('GET', `/products/${id}`),
    getProductStats: () => request('GET', '/products/stats'),

    // Payments
    getPayments: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request('GET', `/payments${query ? '?' + query : ''}`);
    },
    getPaymentForProduct: (productId) => request('GET', `/payments/product/${productId}`),
    getPaymentStats: () => request('GET', '/payments/stats'),
    createPayment: (data) => request('POST', '/payments', data),

    // Participants (MongoDB)
    getParticipantsMongo: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request('GET', `/participants${query ? '?' + query : ''}`);
    },
    getParticipantByWallet: (address) => request('GET', `/participants/wallet/${address}`),

    // Journey (MongoDB)
    getJourneyMongo: (productId) => request('GET', `/journey/product/${productId}`),

    // Certifications (MongoDB)
    getCertificationsMongo: (productId) => request('GET', `/certifications/product/${productId}`),
    getValidCertifications: (productId) => request('GET', `/certifications/product/${productId}/valid`),
};

// Export API_BASE for other modules
export { API_BASE };
