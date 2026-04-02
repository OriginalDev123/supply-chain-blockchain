const express = require('express');
const router = express.Router();
const Web3 = require('web3');
const config = require('../config/blockchain');

// ============================================================
// KẾT NỐI BLOCKCHAIN VỚI SERVER PRIVATE KEY (TRẢ GAS)
// ============================================================

async function getServerWeb3() {
    const web3 = new Web3(new Web3.providers.HttpProvider(config.blockchain.rpcUrl));

    // Nếu có SERVER_PRIVATE_KEY, tạo account từ private key
    if (config.blockchain.serverPrivateKey) {
        const account = web3.eth.accounts.privateKeyToAccount(config.blockchain.serverPrivateKey);
        web3.eth.accounts.wallet.add(account);
        console.log('🔑 Server Web3: Using server private key');
        console.log(`   Server address: ${account.address}`);
        return { web3, serverAddress: account.address };
    }

    // Không có private key -> dùng tài khoản Ganache đầu tiên
    // Ganache tự động ký transaction khi dùng .send() với accounts[0]
    const accounts = await web3.eth.getAccounts();
    const serverAddress = accounts[0];

    console.log('⚠️ Không có SERVER_PRIVATE_KEY, dùng tài khoản Ganache:', serverAddress);
    console.log('   (Ganache sẽ tự động ký transaction với accounts[0])');

    return { web3, serverAddress };
}

// ============================================================
// WAIT FOR TRANSACTION CONFIRMATION
// ============================================================

async function waitForTransactionReceipt(web3, txHash, maxWaitMs = 30000) {
    const startTime = Date.now();
    return new Promise((resolve, reject) => {
        const pollInterval = setInterval(async () => {
            try {
                const receipt = await web3.eth.getTransactionReceipt(txHash);
                if (receipt) {
                    clearInterval(pollInterval);
                    if (receipt.status === false || receipt.status === '0x0') {
                        reject(new Error('Transaction thất bại trên blockchain'));
                    } else {
                        resolve(receipt);
                    }
                }
                // Timeout after maxWaitMs
                if (Date.now() - startTime > maxWaitMs) {
                    clearInterval(pollInterval);
                    reject(new Error('Timeout: Transaction chưa được confirm sau ' + (maxWaitMs / 1000) + 's'));
                }
            } catch (pollErr) {
                // Continue polling
            }
        }, 1000);
    });
}

// ============================================================
// API: ĐĂNG KÝ PARTICIPANT - KHÔNG TỐN GAS CỦA USER
// Backend dùng tài khoản Ganache (có ETH test) để đăng ký
// ============================================================

// POST /api/register/participant/register-free
router.post('/participant/register-free', async (req, res) => {
    try {
        const {
            userAddress,      // Địa chỉ MetaMask của người dùng
            name,             // Tên người dùng
            location,         // Địa chỉ
            phone,            // Số điện thoại
            role,             // Vai trò (0=PRODUCER, 1=INTERMEDIARY, 2=RETAILER)
            active = true     // Trạng thái active
        } = req.body;

        // Validate
        if (!userAddress || !name || role === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu thông tin bắt buộc: userAddress, name, role'
            });
        }

        // Validate role
        const roleNum = parseInt(role);
        if (roleNum < 0 || roleNum > 2) {
            return res.status(400).json({
                success: false,
                message: 'Role không hợp lệ. Chỉ chấp nhận: 0=PRODUCER, 1=INTERMEDIARY, 2=RETAILER'
            });
        }

        // Validate address
        if (!Web3.utils.isAddress(userAddress)) {
            return res.status(400).json({
                success: false,
                message: 'Địa chỉ blockchain không hợp lệ'
            });
        }

        // Lấy server account và Web3 instance
        const { web3, serverAddress } = await getServerWeb3();

        console.log(`\n========== REGISTRATION START ==========`);
        console.log(`📝 Đăng ký participant: ${userAddress}`);
        console.log(`   Tên: ${name}`);
        console.log(`   Vai trò: ${roleNum} (${['PRODUCER', 'INTERMEDIARY', 'RETAILER'][roleNum]})`);
        console.log(`   Server gửi tx từ: ${serverAddress}`);

        // Tạo contract instance
        const contract = new web3.eth.Contract(
            config.blockchain.abi,
            config.blockchain.contractAddress
        );

        // Kiểm tra đã đăng ký chưa (dùng Web3 đọc trực tiếp)
        try {
            const existing = await contract.methods.participants(userAddress).call();
            // Chỉ báo đã đăng ký nếu ĐANG HOẠT ĐỘNG và CÓ TÊN
            if (existing && existing.isActive && existing.name && existing.name !== '') {
                console.log(`⚠️ Tài khoản ${userAddress} đã được đăng ký`);
                return res.status(400).json({
                    success: false,
                    message: 'Tài khoản này đã được đăng ký trên blockchain',
                    alreadyRegistered: true
                });
            }
            console.log(`   Check: Tài khoản chưa đăng ký hoặc inactive`);
        } catch (checkErr) {
            console.log('   Check: Không thể kiểm tra participant (có thể contract chưa deploy):', checkErr.message);
        }

        // Ước tính gas
        let gas;
        try {
            gas = await contract.methods.registerParticipant(
                userAddress,
                name,
                location || 'Việt Nam',
                phone || '0000000000',
                roleNum,
                active
            ).estimateGas({ from: serverAddress });
            gas = Math.floor(gas * 1.3);
            console.log(`   Gas ước tính: ${gas}`);
        } catch (estErr) {
            console.log('   estimateGas thất bại, dùng gas mặc định 500000');
            gas = 500000;
        }

        // Lấy gas price
        let gasPrice;
        try {
            gasPrice = await web3.eth.getGasPrice();
        } catch {
            gasPrice = web3.utils.toWei('20', 'gwei');
        }
        console.log(`   Gas price: ${gasPrice} wei`);

        // GỬI TRANSACTION - Dùng phương pháp tương thích với cả 2 trường hợp
        let result;
        let txHash;

        if (config.blockchain.serverPrivateKey) {
            // === CASE 1: Có SERVER_PRIVATE_KEY ===
            // Dùng signed transaction
            console.log('   Method: Signed Transaction (có private key)');
            const data = contract.methods.registerParticipant(
                userAddress,
                name,
                location || 'Việt Nam',
                phone || '0000000000',
                roleNum,
                active
            ).encodeABI();

            const txParams = {
                from: serverAddress,
                to: config.blockchain.contractAddress,
                data: data,
                gas: web3.utils.toHex(gas),
                gasPrice: web3.utils.toHex(gasPrice),
                nonce: web3.utils.toHex(await web3.eth.getTransactionCount(serverAddress, 'pending')),
                chainId: await web3.eth.getChainId()
            };

            const signedTx = await web3.eth.accounts.signTransaction(txParams, config.blockchain.serverPrivateKey);
            txHash = await web3.eth.sendSignedTransaction(signedTx.rawTransaction);
            result = {
                transactionHash: txHash.transactionHash,
                blockNumber: txHash.blockNumber,
                gasUsed: txHash.gasUsed
            };
        } else {
            // === CASE 2: KHÔNG có SERVER_PRIVATE_KEY ===
            // Dùng Ganache auto-sign: contract.methods.X().send() với from=accounts[0]
            // Ganache HTTP provider tự động ký transaction với accounts[0]
            console.log('   Method: Ganache Auto-Sign (không có private key)');
            try {
                const receipt = await contract.methods.registerParticipant(
                    userAddress,
                    name,
                    location || 'Việt Nam',
                    phone || '0000000000',
                    roleNum,
                    active
                ).send({
                    from: serverAddress,
                    gas: gas,
                    gasPrice: gasPrice
                });

                result = {
                    transactionHash: receipt.transactionHash,
                    blockNumber: receipt.blockNumber,
                    gasUsed: receipt.gasUsed
                };
                txHash = receipt.transactionHash;
            } catch (ganacheErr) {
                console.error('   ❌ Ganache send failed:', ganacheErr.message);

                // Thử phương pháp khác: eth_sendTransaction qua JSON-RPC
                console.log('   Thử phương pháp eth_sendTransaction...');
                const data = contract.methods.registerParticipant(
                    userAddress,
                    name,
                    location || 'Việt Nam',
                    phone || '0000000000',
                    roleNum,
                    active
                ).encodeABI();

                const txParams = {
                    from: serverAddress,
                    to: config.blockchain.contractAddress,
                    data: data,
                    gas: web3.utils.toHex(gas),
                    gasPrice: web3.utils.toHex(gasPrice),
                    nonce: web3.utils.toHex(await web3.eth.getTransactionCount(serverAddress, 'pending')),
                    chainId: await web3.eth.getChainId()
                };

                // Sử dụng direct provider call
                const provider = new Web3.providers.HttpProvider(config.blockchain.rpcUrl);
                const txResult = await new Promise((resolve, reject) => {
                    provider.send({
                        jsonrpc: '2.0',
                        method: 'eth_sendTransaction',
                        params: [txParams],
                        id: Date.now()
                    }, (err, r) => {
                        if (err) reject(err);
                        else resolve(r);
                    });
                });

                if (txResult.error) {
                    throw new Error('eth_sendTransaction failed: ' + (txResult.error.message || JSON.stringify(txResult.error)));
                }

                txHash = txResult.result;
                console.log(`   Tx hash (eth_sendTransaction): ${txHash}`);

                // Chờ receipt
                const receipt = await waitForTransactionReceipt(web3, txHash);
                result = {
                    transactionHash: txHash,
                    blockNumber: receipt.blockNumber,
                    gasUsed: receipt.gasUsed
                };
            }
        }

        console.log(`\n✅ Đăng ký thành công!`);
        console.log(`   Transaction Hash: ${result.transactionHash}`);
        console.log(`   Block Number: ${result.blockNumber}`);
        console.log(`   Gas Used: ${result.gasUsed}`);
        console.log(`========== REGISTRATION END ==========\n`);

        // Verify lại đăng ký
        try {
            const verify = await contract.methods.participants(userAddress).call();
            console.log(`   Verify: name="${verify.name}", isActive=${verify.isActive}, role=${verify.role}`);
        } catch (verifyErr) {
            console.log('   Verify: Không thể verify (contract có thể chưa deploy hoặc chưa confirm)');
        }

        res.json({
            success: true,
            message: 'Đăng ký thành công trên blockchain!',
            data: {
                userAddress: userAddress,
                name: name,
                role: roleNum,
                roleName: ['PRODUCER', 'INTERMEDIARY', 'RETAILER'][roleNum],
                transactionHash: result.transactionHash,
                blockNumber: result.blockNumber,
                registeredBy: serverAddress,
                gasUsed: result.gasUsed,
                note: 'Transaction được gửi từ server (dùng ETH test từ Ganache), không tốn ETH của bạn!'
            }
        });

    } catch (err) {
        console.error(`\n❌ Lỗi đăng ký participant:`, err);
        console.error('   Error message:', err.message);
        if (err.receipt) {
            console.error('   Receipt status:', err.receipt.status);
            console.error('   Receipt gasUsed:', err.receipt.gasUsed);
        }
        console.error('========== REGISTRATION FAILED ==========\n');

        let errorMessage = err.message;

        if (err.message.includes('already') || err.message.includes('exists')) {
            errorMessage = 'Tài khoản này đã được đăng ký trên blockchain';
        } else if (err.message.includes('gas')) {
            errorMessage = 'Không đủ gas để thực hiện giao dịch. Kiểm tra số dư tài khoản Ganache.';
        } else if (err.message.includes('nonce')) {
            errorMessage = 'Lỗi nonce, vui lòng thử lại sau.';
        } else if (err.message.includes('connection') || err.message.includes('timeout') || err.message.includes('ECONNREFUSED')) {
            errorMessage = 'Không thể kết nối đến Ganache. Đảm bảo Ganache đang chạy trên cổng 7545.';
        } else if (err.message.includes('contract') || err.message.includes('call') || err.message.includes('invalid')) {
            errorMessage = 'Contract không tồn tại tại địa chỉ này. Vui lòng deploy lại contract.';
        } else if (err.message.includes('Unauthorized') || err.message.includes('authentication')) {
            errorMessage = 'Lỗi xác thực Ganache. Thử khởi động lại Ganache.';
        } else if (err.message.includes('revert')) {
            errorMessage = 'Smart contract từ chối transaction. Có thể tài khoản đã đăng ký rồi.';
        }

        res.status(500).json({
            success: false,
            message: errorMessage,
            error: err.message
        });
    }
});

// ============================================================
// API: KIỂM TRA XEM TÀI KHOẢN ĐÃ ĐĂNG KÝ CHƯA
// ============================================================

// GET /api/register/participant/check/:address
router.get('/participant/check/:address', async (req, res) => {
    try {
        const { address } = req.params;

        if (!Web3.utils.isAddress(address)) {
            return res.status(400).json({
                success: false,
                message: 'Địa chỉ blockchain không hợp lệ'
            });
        }

        const web3 = new Web3(config.blockchain.rpcUrl);
        const contract = new web3.eth.Contract(
            config.blockchain.abi,
            config.blockchain.contractAddress
        );

        const participant = await contract.methods.participants(address).call();

        const roleNum = parseInt(participant.role);
        const roleNames = ['PRODUCER', 'INTERMEDIARY', 'RETAILER', 'END_USER'];

        res.json({
            success: true,
            data: {
                address: address,
                name: participant.name,
                location: participant.location,
                phone: participant.phone,
                role: roleNum,
                roleName: roleNames[roleNum] || 'UNKNOWN',
                isActive: participant.isActive,
                isRegistered: participant.isActive && participant.name !== ''
            }
        });

    } catch (err) {
        console.error('Lỗi kiểm tra participant:', err);
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
});

// ============================================================
// API: LẤY THÔNG TIN SERVER BLOCKCHAIN
// ============================================================

// GET /api/register/server-info
router.get('/server-info', async (req, res) => {
    try {
        const web3 = new Web3(config.blockchain.rpcUrl);

        let serverInfo = {
            hasServerPrivateKey: !!config.blockchain.serverPrivateKey,
            rpcUrl: config.blockchain.rpcUrl,
            contractAddress: config.blockchain.contractAddress,
            networkConnected: false,
            serverAddress: null,
            serverBalance: null,
            contractDeployed: false,
            contractCode: null
        };

        try {
            // Check network connection
            const connected = await web3.eth.net.isListening();
            serverInfo.networkConnected = connected;

            // Get server address and balance
            if (config.blockchain.serverPrivateKey) {
                const account = web3.eth.accounts.privateKeyToAccount(config.blockchain.serverPrivateKey);
                serverInfo.serverAddress = account.address;
                const balance = await web3.eth.getBalance(account.address);
                serverInfo.serverBalance = web3.utils.fromWei(balance, 'ether') + ' ETH';
            } else {
                const accounts = await web3.eth.getAccounts();
                serverInfo.serverAddress = accounts[0];
                if (accounts[0]) {
                    const balance = await web3.eth.getBalance(accounts[0]);
                    serverInfo.serverBalance = web3.utils.fromWei(balance, 'ether') + ' ETH';
                }
            }

            // Check if contract is deployed at the address
            try {
                const code = await web3.eth.getCode(config.blockchain.contractAddress);
                if (code && code.length > 2) {
                    serverInfo.contractDeployed = true;
                    serverInfo.contractCode = code.substring(0, 20) + '...';
                } else {
                    serverInfo.contractDeployed = false;
                    serverInfo.contractCode = 'NO_CODE';
                }
            } catch (codeErr) {
                serverInfo.contractDeployed = false;
                serverInfo.contractCodeError = codeErr.message;
            }

            // Get current block number
            const blockNumber = await web3.eth.getBlockNumber();
            serverInfo.blockNumber = blockNumber;

        } catch (netErr) {
            serverInfo.networkError = netErr.message;
        }

        res.json({
            success: true,
            data: serverInfo
        });

    } catch (err) {
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
});

module.exports = router;
