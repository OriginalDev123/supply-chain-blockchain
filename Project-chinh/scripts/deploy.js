const fs = require('fs');
const path = require('path');
const solc = require('solc');
const Web3 = require('web3');

// Cấu hình kết nối Ganache
const GANACHE_URL = 'http://127.0.0.1:7545'; // Cổng mặc định của Ganache

// Đường dẫn file contract (từ thư mục scripts đi lên parent rồi vào contracts)
const CONTRACT_PATH = path.join(__dirname, '..', 'contracts', 'SupplyChain.sol');

// Hàm compile contract
function compileContract() {
    const source = fs.readFileSync(CONTRACT_PATH, 'utf8');

        const input = {
        language: 'Solidity',
        sources: {
            'SupplyChain.sol': {
                content: source
            }
        },
        settings: {
            optimizer: {
                enabled: true,
                runs: 200
            },
            evmVersion: 'berlin',
            outputSelection: {
                '*': {
                    '*': ['*']
                }
            }
        }
    };

    const output = JSON.parse(solc.compile(JSON.stringify(input)));
    
    // Check for errors first
    if (output.errors) {
        const errors = output.errors.filter(e => e.severity === 'error');
        if (errors.length > 0) {
            console.log('Compilation Errors:');
            errors.forEach(error => {
                console.log(error.message);
            });
            throw new Error('Compilation failed');
        }
    }

    const contractName = 'SupplyChain';
    const compiledContract = output.contracts['SupplyChain.sol'][contractName];
    
    if (!compiledContract) {
        throw new Error('Contract not found in compilation output');
    }
    
    const bytecode = compiledContract.evm.bytecode.object;
    const abi = compiledContract.abi;

    console.log('ABI length:', abi ? abi.length : 0);

    return { bytecode, abi };
}

// Hàm deploy contract
async function deployContract() {
    try {
        console.log('=== Bắt đầu deploy SupplyChain Contract ===\n');

        // Kết nối với Ganache
        const { Web3 } = require('web3');
        const provider = new Web3.providers.HttpProvider(GANACHE_URL);
        const web3 = new Web3(provider);
        
        // Lấy danh sách tài khoản từ Ganache
        const accounts = await web3.eth.getAccounts();
        console.log('Danh sách tài khoản từ Ganache:');
        accounts.forEach((acc, index) => {
            console.log(`  [${index}] ${acc}`);
        });
        console.log('');

        // Sử dụng tài khoản đầu tiên để deploy
        const deployerAccount = accounts[0];
        console.log(`Deployer: ${deployerAccount}\n`);

        // Compile contract
        console.log('Đang compile contract...');
        const { bytecode, abi } = compileContract();
        console.log('Compile thành công!\n');

        // Tạo contract instance
        const contract = new web3.eth.Contract(abi);

        // Deploy contract
        console.log('Đang deploy contract...');
        
        // Use a fixed high gas limit to avoid estimation issues
        const deployedContract = await contract.deploy({ 
            data: '0x' + bytecode 
        })
        .send({ 
            from: deployerAccount, 
            gas: 5000000 
        });

        console.log('=== Deploy thành công! ===');
        console.log(`Contract Address: ${deployedContract.options.address}`);
        console.log(`Transaction Hash: ${deployedContract.transactionHash}\n`);

        // Lưu ABI và address vào file để sử dụng ở frontend
        const frontendDir = path.join(__dirname, '..', 'frontend', 'src');
        
        // Lưu ABI
        fs.writeFileSync(
            path.join(frontendDir, 'SupplyChainABI.js'), 
            `export default ${JSON.stringify(abi, null, 2)};`
        );

        // Lưu Address
        fs.writeFileSync(
            path.join(frontendDir, 'ContractAddress.js'), 
            `export default "${deployedContract.options.address}";`
        );

        // Lưu config
        const config = {
            contractAddress: deployedContract.options.address,
            transactionHash: deployedContract.transactionHash,
            deployerAccount: deployerAccount,
            ganacheUrl: GANACHE_URL,
            deployTime: new Date().toISOString()
        };
        
        fs.writeFileSync(
            path.join(__dirname, 'config.json'),
            JSON.stringify(config, null, 2)
        );

        console.log('Đã lưu ABI và Address vào frontend/src/');
        console.log('=== Hoàn tất deploy ===\n');

        // Đăng ký vai trò cho các tài khoản
        console.log('=== Đang phân quyền vai trò ===\n');

        const contractWithABI = new web3.eth.Contract(abi, deployedContract.options.address);

        // PRODUCER - Tài khoản 0
        console.log('Đăng ký PRODUCER (Tai khoan 0)...');
        try {
            await contractWithABI.methods.registerParticipant(
                accounts[0],
                'Nong Dan Dong Thap',
                'Dong Thap, Viet Nam',
                '0912345678',
                0,  // PRODUCER
                true
            ).send({ from: deployerAccount, gas: 200000 });
            console.log('  ✅ PRODUCER da duoc dang ky!\n');
        } catch (err) {
            console.log('  ⚠️  Da ton tai hoac loi: ' + err.message.slice(0, 100) + '\n');
        }

        // INTERMEDIARY - Tài khoản 1
        console.log('Dang ky INTERMEDIARY (Tai khoan 1)...');
        try {
            await contractWithABI.methods.registerParticipant(
                accounts[1],
                'Don Vi Van Chuyen ABC',
                'TP. Ho Chi Minh, Viet Nam',
                '0923456789',
                1,  // INTERMEDIARY
                true
            ).send({ from: deployerAccount, gas: 200000 });
            console.log('  ✅ INTERMEDIARY da duoc dang ky!\n');
        } catch (err) {
            console.log('  ⚠️  Da ton tai hoac loi: ' + err.message.slice(0, 100) + '\n');
        }

        // RETAILER - Tài khoản 2
        console.log('Dang ky RETAILER (Tai khoan 2)...');
        try {
            await contractWithABI.methods.registerParticipant(
                accounts[2],
                'Sieu thi Big C',
                'Quan 1, TP. Ho Chi Minh, Viet Nam',
                '0934567890',
                2,  // RETAILER
                true
            ).send({ from: deployerAccount, gas: 200000 });
            console.log('  ✅ RETAILER da duoc dang ky!\n');
        } catch (err) {
            console.log('  ⚠️  Da ton tai hoac loi: ' + err.message.slice(0, 100) + '\n');
        }

        console.log('=== Phan quyen vai tro hoan tat ===\n');
        console.log('Danh sach tai khoan:');
        console.log('  [0] PRODUCER (Nong Dan)     : ' + accounts[0]);
        console.log('  [1] INTERMEDIARY (Van Chuyen): ' + accounts[1]);
        console.log('  [2] RETAILER (Nha Ban Le)  : ' + accounts[2]);
        console.log('\n');

        return {
            address: deployedContract.options.address,
            abi: abi
        };

    } catch (error) {
        console.error('Lỗi khi deploy:', error);
        throw error;
    }
}

// Chạy deploy
deployContract();
