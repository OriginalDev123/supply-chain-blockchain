/**
 * Các hàm tiện ích Web3
 */

/**
 * Convert BigNumber/BN hoặc string về number an toàn
 */
export function toNumber(value) {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'number') return value;
    if (typeof value === 'string') return parseFloat(value) || 0;
    // Handle BigNumber hoặc BN (từ Web3.js)
    if (typeof value === 'bigint') return Number(value);
    if (value.toNumber) return value.toNumber();
    if (value.toString) return parseFloat(value.toString()) || 0;
    return 0;
}

/**
 * Convert BigNumber về string an toàn
 */
export function toString(value) {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (value.toString) return value.toString();
    return String(value);
}

/**
 * Ước lượng gas với retry và fallback thông minh
 */
export async function estimateGasWithRetry(method, from, options = {}) {
    const { maxRetries = 2, baseGasLimit = 500000 } = options;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            // Thử estimate gas trước
            let gas;
            try {
                gas = await method.estimateGas({ from });
                // Thêm 30% buffer
                const gasWithBuffer = Math.floor(gas * 1.3);
                return await method.send({
                    from,
                    gas: gasWithBuffer
                });
            } catch (estimateError) {
                // Nếu estimate thất bại, dùng gas cố định tăng dần
                const fallbackGas = baseGasLimit * Math.pow(2, attempt);
                console.warn(`estimateGas failed (attempt ${attempt + 1}), using fallback: ${fallbackGas}`);

                if (attempt === maxRetries) {
                    // Lần cuối cùng: thử gas cao nhất
                    return await method.send({
                        from,
                        gas: baseGasLimit * 4
                    });
                }
            }
        } catch (err) {
            if (attempt === maxRetries) throw err;
            // Đợi 1s trước khi retry
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }
}

/**
 * Lấy balance ETH của address
 */
export async function getETHBalance(web3, address) {
    try {
        const balance = await web3.eth.getBalance(address);
        return web3.utils.fromWei(balance, 'ether');
    } catch (err) {
        console.error('Error getting balance:', err);
        return '0';
    }
}

/**
 * Chuyển Wei sang Ether
 */
export function weiToEther(weiValue) {
    if (!weiValue) return '0';
    // Import Web3 dynamically để tránh circular dependency
    const Web3 = require('web3');
    const web3 = new Web3();
    return web3.utils.fromWei(toString(weiValue), 'ether');
}
