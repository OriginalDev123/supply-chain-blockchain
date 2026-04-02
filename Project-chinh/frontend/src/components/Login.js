import React, {
    useState,
    useEffect,
    useContext,
    useCallback
} from 'react';
import Web3 from 'web3';
import {
    useNavigate
} from 'react-router-dom';
import {
    AccountContext
} from '../AccountContext';
import IPConnectGanache from '../config/IPConnectGanache';
import contractABI from '../config/SupplyChainABI';
import contractAddr from '../config/ContractAddress';
import {
    ROLE_NAMES,
    ROLE_NUM_TO_STRING
} from '../config/roles';
import {
    parseBlockchainError
} from '../utils/blockchainErrors';

const BACKEND_URL = 'http://localhost:5000';

function Login() {
    const navigate = useNavigate();
    const [web3, setWeb3] = useState(null);
    const [contract, setContract] = useState(null);
    const [accounts, setAccounts] = useState([]);
    const [selectedAccount, setSelectedAccount] = useState('');
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [isMetaMaskConnected, setIsMetaMaskConnected] = useState(false);
    const [registering, setRegistering] = useState(false);

    // Blockchain status from backend
    const [blockchainStatus, setBlockchainStatus] = useState(null);
    const [loadingStatus, setLoadingStatus] = useState(true);
    const [networkMismatch, setNetworkMismatch] = useState(false);

    // Thông tin đăng ký mới
    const [showRegisterForm, setShowRegisterForm] = useState(false);
    const [registerForm, setRegisterForm] = useState({
        name: '',
        location: '',
        phone: '',
        role: '0'
    });

    const {
        setAccountList,
        setCurrentAccount,
        setProductStatus,
        verifyBlockchainRole,
        registerOnBlockchain,
        contract: ctxContract,
        initWeb3
    } = useContext(AccountContext);

    const contractAddress = contractAddr;

    // Trạng thái sản phẩm
    const productStatus = {
        0: "Tạo mới",
        1: "Đang canh tác",
        2: "Đã thu hoạch",
        3: "Đang vận chuyển",
        4: "Trong kho",
        5: "Tại nhà bán lẻ",
        6: "Đã bán"
    };

    // ============================================================
    // LẤY THÔNG TIN BLOCKCHAIN TỪ BACKEND (DEBUG)
    // ============================================================
    const fetchBlockchainStatus = useCallback(async () => {
        setLoadingStatus(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/register/server-info`);
            const data = await res.json();
            if (data.success) {
                setBlockchainStatus(data.data);
                console.log('🔍 Blockchain Status:', data.data);
            } else {
                setBlockchainStatus({ error: data.message || 'Không thể kết nối backend' });
            }
        } catch (err) {
            setBlockchainStatus({ error: 'Không thể kết nối backend server. Đảm bảo backend đang chạy trên cổng 5000.' });
            console.error('Lỗi lấy blockchain status:', err);
        }
        setLoadingStatus(false);
    }, []);

    // ============================================================
    // KIỂM TRA META MASK NETWORK
    // ============================================================
    const checkMetaMaskNetwork = useCallback(async (web3Instance) => {
        if (window.ethereum) {
            try {
                const chainId = await window.ethereum.request({ method: 'eth_chainId' });
                const ganacheChainId = '0x539'; // 1337 in hex = 5777 in decimal, but Ganache often uses 0x539
                // Ganache can be 0x539 (1337) or 0x1691 (5777) depending on version
                const expectedChains = ['0x539', '0x1691', '0x1', '0x5', '0x11155111']; // Mainnet, Goerli, Sepolia, etc.
                if (!expectedChains.includes(chainId) && chainId !== '0x539' && chainId !== '0x1691') {
                    setNetworkMismatch(true);
                    console.warn(`⚠️ MetaMask đang kết nối chain ID: ${chainId} - Khác với Ganache`);
                } else {
                    setNetworkMismatch(false);
                }
            } catch (err) {
                console.warn('Không thể kiểm tra MetaMask network:', err);
            }
        }
    }, []);

    // ============================================================
    // KIỂM TRA CONTRACT CÓ TỒN TẠI KHÔNG
    // ============================================================
    const checkContractExists = useCallback(async (web3Instance) => {
        if (!web3Instance || !contractAddress) return false;
        try {
            const code = await web3Instance.eth.getCode(contractAddress);
            if (code && code.length > 2) {
                console.log('✅ Contract tồn tại tại:', contractAddress);
                return true;
            } else {
                console.error('❌ Contract KHÔNG tồn tại tại:', contractAddress);
                return false;
            }
        } catch (err) {
            console.error('❌ Lỗi kiểm tra contract:', err);
            return false;
        }
    }, [contractAddress]);

    // ============================================================
    // KHỞI TẠO WEB3
    // ============================================================
    async function initWeb3Local() {
        try {
            let web3Instance;
            let accountsLocal = [];

            if (window.ethereum) {
                try {
                    const metaMaskAccounts = await window.ethereum.request({
                        method: 'eth_requestAccounts'
                    });
                    if (metaMaskAccounts.length > 0) {
                        web3Instance = new Web3(window.ethereum);
                        accountsLocal = metaMaskAccounts;
                        setIsMetaMaskConnected(true);
                        console.log('✅ Connected via MetaMask:', accountsLocal.length, 'accounts');

                        // Check network
                        await checkMetaMaskNetwork(web3Instance);
                    }
                } catch (mmErr) {
                    console.log('MetaMask connection failed, trying Ganache:', mmErr.message);
                    web3Instance = new Web3(IPConnectGanache);
                    accountsLocal = await web3Instance.eth.getAccounts();
                }
            } else {
                console.log('MetaMask not detected, using Ganache directly');
                web3Instance = new Web3(IPConnectGanache);
                accountsLocal = await web3Instance.eth.getAccounts();
            }

            // Check contract exists
            const contractExists = await checkContractExists(web3Instance);

            setWeb3(web3Instance);

            if (contractAddress && contractAddress !== '0x0000000000000000000000000000000000000000') {
                if (contractExists) {
                    try {
                        const contractInstance = new web3Instance.eth.Contract(contractABI, contractAddress);
                        setContract(contractInstance);
                        console.log('✅ Contract instance created');
                    } catch (err) {
                        console.error('Contract init error:', err);
                        setError('Lỗi khởi tạo contract. Kiểm tra ABI có đúng không.');
                    }
                } else {
                    setError(`⚠️ Contract không tồn tại tại địa chỉ ${contractAddress}. Vui lòng deploy lại contract.`);
                }
            }

            if (accountsLocal.length === 0) {
                accountsLocal = await web3Instance.eth.getAccounts();
            }
            setAccounts(accountsLocal);

        } catch (err) {
            console.error('Lỗi kết nối Web3:', err);
            setError('Không thể kết nối với Ganache/MetaMask. Vui lòng kiểm tra Ganache đang chạy và cổng 7545.');
        }
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {
        fetchBlockchainStatus();
        initWeb3();
        initWeb3Local();
    }, []);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (ctxContract) {
            setContract(ctxContract);
        }
    }, [ctxContract]);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (accounts.length > 0) {
            const updatedAccountList = [{
                    role: 'PRODUCER',
                    name: 'Nông dân',
                    address: accounts[0] || ''
                },
                {
                    role: 'INTERMEDIARY',
                    name: 'Vận chuyển/Kiểm định',
                    address: accounts[1] || ''
                },
                {
                    role: 'RETAILER',
                    name: 'Nhà bán lẻ',
                    address: accounts[2] || ''
                },
            ];
            setAccountList(updatedAccountList);
        }
    }, [accounts]);

    // ============================================================
    // Hàm helper tự động tính gas
    // ============================================================
    async function estimateGasAndSend(method, from) {
        try {
            const gas = await method.estimateGas({ from });
            const gasWithBuffer = Math.floor(gas * 1.2);
            return await method.send({
                from,
                gas: gasWithBuffer
            });
        } catch (err) {
            console.warn('estimateGas failed, using fallback gas:', err.message);
            return await method.send({
                from,
                gas: 2000000
            });
        }
    }

    // ============================================================
    // Hàm kiểm tra xem account đã đăng ký chưa
    // ============================================================
    async function checkRegistration(address) {
        if (!contract) {
            console.warn('Contract chưa được khởi tạo, không thể kiểm tra registration');
            return null;
        }
        try {
            console.log('🔍 Checking registration for:', address);
            const participant = await contract.methods.participants(address).call();
            const roleNum = parseInt(participant.role);
            const isActive = participant.isActive;
            console.log('   Participant data:', { roleNum, isActive, name: participant.name });

            if (isActive && roleNum >= 0 && participant.name && participant.name !== '') {
                return {
                    roleNum,
                    roleName: ROLE_NUM_TO_STRING[roleNum] || 'UNKNOWN',
                    displayName: ROLE_NAMES[roleNum] || 'Chưa xác định',
                    isActive
                };
            }
            return null;
        } catch (err) {
            console.error('   Lỗi kiểm tra registration:', err);
            return null;
        }
    }

    // ============================================================
    // Hàm đăng nhập
    // ============================================================
    async function handleLogin() {
        setError('');
        setSuccessMsg('');
        setRegistering(true);

        if (!selectedAccount) {
            setError('Vui lòng chọn tài khoản!');
            setRegistering(false);
            return;
        }

        if (!contract) {
            setError('Contract chưa được khởi tạo. Kiểm tra Ganache và contract address.');
            setRegistering(false);
            return;
        }

        const index = accounts.indexOf(selectedAccount);
        const roleOptions = ['PRODUCER', 'INTERMEDIARY', 'RETAILER'];
        const role = index >= 0 && index < 3 ? roleOptions[index] : 'UNKNOWN';

        console.log('🔑 Đang đăng nhập với account:', selectedAccount);

        // Kiểm tra xem đã đăng ký trên blockchain chưa
        const registration = await checkRegistration(selectedAccount);

        if (!registration) {
            console.log('   Tài khoản chưa đăng ký trên blockchain');
            // Chưa đăng ký -> hiện form đăng ký
            setShowRegisterForm(true);
            setRegistering(false);
            return;
        }

        console.log('   ✅ Tài khoản đã đăng ký với vai trò:', registration.roleName);

        // Đã đăng ký -> đăng nhập
        const account = {
            name: registration.displayName,
            role: registration.roleName,
            address: selectedAccount,
            roleNum: registration.roleNum,
            roleName: registration.roleName,
            location: '',
            phone: ''
        };

        setCurrentAccount(account);
        setProductStatus(productStatus);
        setRegistering(false);
        navigate('/master/trang-chu');
    }

    // ============================================================
    // Hàm đăng ký participant - DÙNG BACKEND API
    // ============================================================
    async function handleRegister(e) {
        e.preventDefault();
        setError('');
        setSuccessMsg('');
        setRegistering(true);

        if (!selectedAccount) {
            setError('Vui lòng chọn tài khoản trước!');
            setRegistering(false);
            return;
        }

        if (!registerForm.name.trim()) {
            setError('Vui lòng nhập tên của bạn.');
            setRegistering(false);
            return;
        }

        try {
            console.log('📝 Bắt đầu đăng ký...');
            console.log('   Address:', selectedAccount);
            console.log('   Name:', registerForm.name.trim());
            console.log('   Role:', registerForm.role);

            // Gọi API backend để đăng ký - backend sẽ dùng ETH test từ Ganache
            const response = await fetch(`${BACKEND_URL}/api/register/participant/register-free`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    userAddress: selectedAccount,
                    name: registerForm.name.trim(),
                    location: registerForm.location.trim() || 'Việt Nam',
                    phone: registerForm.phone.trim() || '0000000000',
                    role: parseInt(registerForm.role),
                    active: true
                })
            });

            const result = await response.json();
            console.log('   Backend response:', result);

            if (!response.ok || !result.success) {
                if (result.alreadyRegistered) {
                    // Đã đăng ký rồi -> thử đăng nhập luôn
                    setShowRegisterForm(false);
                    setSuccessMsg('Tài khoản đã được đăng ký trước đó. Đang đăng nhập...');
                    setRegistering(false);

                    // Đợi 2 giây rồi thử đăng nhập
                    setTimeout(async () => {
                        await handleLogin();
                    }, 2000);
                    return;
                }
                throw new Error(result.message || result.error || 'Đăng ký thất bại');
            }

            console.log('✅ Backend đăng ký thành công!');
            console.log('   Transaction Hash:', result.data.transactionHash);

            setSuccessMsg(`✅ Đăng ký thành công!\nTx: ${result.data.transactionHash}\nĐang chờ xác nhận...`);

            // Đợi transaction được confirm rồi mới đăng nhập
            // Transaction cần thời gian để được blockchain confirm
            setTimeout(async () => {
                console.log('⏳ Đợi transaction confirm, kiểm tra lại registration...');

                // Re-init contract to make sure we have latest state
                if (web3 && contractAddress) {
                    try {
                        const freshContract = new web3.eth.Contract(contractABI, contractAddress);
                        setContract(freshContract);
                        const regCheck = await freshContract.methods.participants(selectedAccount).call();
                        console.log('   Fresh check - isActive:', regCheck.isActive, 'name:', regCheck.name, 'role:', regCheck.role);
                    } catch (freshErr) {
                        console.warn('   Không thể check fresh:', freshErr.message);
                    }
                }

                // Đăng nhập
                const roleOptions = ['PRODUCER', 'INTERMEDIARY', 'RETAILER'];
                const role = roleOptions[parseInt(registerForm.role)] || 'UNKNOWN';

                const account = {
                    name: registerForm.name.trim(),
                    role,
                    address: selectedAccount,
                    roleNum: parseInt(registerForm.role),
                    roleName: role,
                    location: registerForm.location.trim() || 'Việt Nam',
                    phone: registerForm.phone.trim() || '0000000000',
                    txHash: result.data.transactionHash
                };

                setCurrentAccount(account);
                setProductStatus(productStatus);
                setShowRegisterForm(false);
                setRegistering(false);
                setSuccessMsg('');
                navigate('/master/trang-chu');
            }, 3000); // Đợi 3 giây để transaction được confirm

        } catch (err) {
            console.error('❌ Registration error:', err);
            let errorMsg = err.message || parseBlockchainError(err);

            // Thông báo lỗi cụ thể hơn
            if (err.message.includes('Failed to fetch')) {
                errorMsg = 'Không thể kết nối backend server. Đảm bảo backend đang chạy trên cổng 5000.';
            } else if (err.message.includes('CORS')) {
                errorMsg = 'Lỗi CORS. Kiểm tra backend CORS configuration.';
            } else if (err.message.includes('ECONNREFUSED')) {
                errorMsg = 'Backend server từ chối kết nối. Đảm bảo backend đang chạy.';
            }

            setError(errorMsg);
            setRegistering(false);
        }
    }

    // ============================================================
    // Kết nối MetaMask
    // ============================================================
    async function connectMetaMask() {
        if (window.ethereum) {
            try {
                const metaMaskAccounts = await window.ethereum.request({
                    method: 'eth_requestAccounts'
                });
                if (metaMaskAccounts.length > 0) {
                    setIsMetaMaskConnected(true);
                    setAccounts(prev => [...new Set([...prev, ...metaMaskAccounts])]);
                    setError('');
                    setSuccessMsg('');
                    await checkMetaMaskNetwork(new Web3(window.ethereum));
                }
            } catch (err) {
                setError('Không thể kết nối với MetaMask: ' + err.message);
            }
        } else {
            setError('Vui lòng cài đặt MetaMask!');
        }
    }

    // ============================================================
    // Helper cho blockchain status panel
    // ============================================================
    const getStatusBgColor = () => {
        if (loadingStatus) return '#fff3cd';
        if (blockchainStatus && blockchainStatus.error) return '#f8d7da';
        if (blockchainStatus && blockchainStatus.contractDeployed) return '#d4edda';
        return '#f8d7da';
    };

    const getStatusBdColor = () => {
        if (loadingStatus) return '#ffc107';
        if (blockchainStatus && blockchainStatus.error) return '#f5c6cb';
        if (blockchainStatus && blockchainStatus.contractDeployed) return '#c3e6cb';
        return '#f5c6cb';
    };

    const getStatusTextColor = () => {
        if (blockchainStatus && blockchainStatus.contractDeployed) return '#155724';
        return '#721c24';
    };

    // ============================================================
    // RENDER
    // ============================================================
    return (
        <div className="login-container">
            <h2>Đăng nhập Hệ thống</h2>
            <h3 style={{ textAlign: 'center', marginBottom: '20px', color: '#666' }}>
                Theo dõi nguồn gốc Nông sản
            </h3>

            {/* ====== BLOCKCHAIN STATUS PANEL ====== */}
            <div style={{
                marginBottom: '20px',
                padding: '12px',
                backgroundColor: getStatusBgColor(),
                border: '1px solid',
                borderColor: getStatusBdColor(),
                borderRadius: '5px',
                fontSize: '12px'
            }}>
                {loadingStatus ? (
                    <div>⏳ Đang kiểm tra kết nối blockchain...</div>
                ) : (blockchainStatus && blockchainStatus.error) ? (
                    <div>
                        <strong style={{ color: '#721c24' }}>❌ Lỗi Backend: {blockchainStatus.error}</strong>
                    </div>
                ) : (
                    <div>
                        <strong style={{ color: getStatusTextColor() }}>
                            {(blockchainStatus && blockchainStatus.contractDeployed) ? '✅ ' : '❌ '}
                            Contract: {(blockchainStatus && blockchainStatus.contractDeployed) ? 'Đã deploy' : 'CHƯA deploy'}
                        </strong>
                        <br />
                        Contract Address: <code>{(blockchainStatus && blockchainStatus.contractAddress) || 'N/A'}</code>
                        <br />
                        Server: {(blockchainStatus && blockchainStatus.serverAddress) ? blockchainStatus.serverAddress.substring(0, 10) : 'N/A'}...
                        ({(blockchainStatus && blockchainStatus.serverBalance) || 'N/A'})
                        <br />
                        {(blockchainStatus && blockchainStatus.hasServerPrivateKey) ? (
                            <span style={{ color: 'green' }}>🔑 Có SERVER_PRIVATE_KEY</span>
                        ) : (
                            <span style={{ color: '#856404' }}>⚠️ Không có SERVER_PRIVATE_KEY (dùng Ganache auto-sign)</span>
                        )}
                    </div>
                )}
                <button
                    onClick={fetchBlockchainStatus}
                    style={{
                        marginTop: '8px',
                        padding: '4px 12px',
                        fontSize: '11px',
                        backgroundColor: '#6c757d',
                        color: 'white',
                        border: 'none',
                        borderRadius: '3px',
                        cursor: 'pointer'
                    }}
                >
                    🔄 Refresh Status
                </button>
            </div>

            {/* ====== NETWORK MISMATCH WARNING ====== */}
            {networkMismatch && (
                <div style={{
                    marginBottom: '15px',
                    padding: '10px',
                    backgroundColor: '#fff3cd',
                    border: '1px solid #ffc107',
                    borderRadius: '5px',
                    color: '#856404',
                    fontSize: '13px'
                }}>
                    ⚠️ <strong>Cảnh báo:</strong> MetaMask đang kết nối đến network khác với Ganache.
                    Vui lòng chuyển MetaMask sang <strong>Custom RPC</strong> với RPC URL: <code>http://127.0.0.1:7545</code>
                    và Network ID: <code>5777</code>
                </div>
            )}

            {/* ====== METAMASK BUTTON ====== */}
            <div style={{ marginBottom: '20px' }}>
                <button
                    onClick={connectMetaMask}
                    style={{
                        width: '100%',
                        padding: '12px',
                        backgroundColor: isMetaMaskConnected ? '#4caf50' : '#f6851b',
                        color: 'white',
                        border: 'none',
                        borderRadius: '5px',
                        fontSize: '14px',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        marginBottom: '15px'
                    }}
                >
                    {isMetaMaskConnected ? '✓ MetaMask đã kết nối' : '🔶 Kết nối MetaMask'}
                </button>
            </div>

            {/* ====== ACCOUNT SELECT ====== */}
            <select
                value={selectedAccount}
                onChange={(e) => {
                    setSelectedAccount(e.target.value);
                    setShowRegisterForm(false);
                    setError('');
                    setSuccessMsg('');
                }}
                style={{
                    width: '100%',
                    padding: '10px',
                    marginBottom: '10px',
                    borderRadius: '5px',
                    border: '1px solid #ccc',
                    fontSize: '13px'
                }}
            >
                <option value="">Chọn tài khoản (Ganache / MetaMask)</option>
                {accounts.map((acc, index) => {
                    const roleNames = ['PRODUCER (Nông dân)', 'INTERMEDIARY (Vận chuyển)', 'RETAILER (Bán lẻ)'];
                    const displayName = index < 3 ? roleNames[index] : 'Tài khoản ' + (index + 1);
                    return (
                        <option key={index} value={acc}>
                            {displayName}: {acc.substring(0, 10)}...{acc.substring(38)}
                        </option>
                    );
                })}
            </select>

            {/* ====== LOGIN / REGISTER FORM ====== */}
            {!showRegisterForm ? (
                <>
                    <button
                        onClick={handleLogin}
                        disabled={registering || !contract}
                        style={{
                            marginTop: '15px',
                            width: '100%',
                            padding: '12px',
                            backgroundColor: registering ? '#ccc' : '#2e7d32',
                            color: 'white',
                            border: 'none',
                            borderRadius: '5px',
                            fontSize: '15px',
                            fontWeight: 'bold',
                            cursor: registering ? 'not-allowed' : 'pointer'
                        }}
                    >
                        {registering ? '⏳ Đang kiểm tra...' : '🔐 Đăng nhập'}
                    </button>

                    {accounts.length > 0 && selectedAccount && (
                        <button
                            onClick={() => {
                                const index = accounts.indexOf(selectedAccount);
                                const suggestedRole = index >= 0 && index < 3 ? index : 0;
                                setRegisterForm(prev => ({
                                    ...prev,
                                    role: String(suggestedRole)
                                }));
                                setShowRegisterForm(true);
                            }}
                            style={{
                                marginTop: '10px',
                                width: '100%',
                                padding: '10px',
                                backgroundColor: '#666',
                                color: 'white',
                                border: 'none',
                                borderRadius: '5px',
                                fontSize: '13px',
                                cursor: 'pointer'
                            }}
                        >
                            Hoặc đăng ký vai trò mới (MIỄN PHÍ - không tốn ETH)
                        </button>
                    )}
                </>
            ) : (
                <form onSubmit={handleRegister} style={{ marginTop: '15px' }}>
                    <div style={{ marginBottom: '10px' }}>
                        <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                            Tên của bạn:
                        </label>
                        <input
                            type="text"
                            value={registerForm.name}
                            onChange={(e) => setRegisterForm(prev => ({ ...prev, name: e.target.value }))}
                            placeholder="Ví dụ: Nông trại Đồng Tháp"
                            required
                            style={{ width: '100%', padding: '8px', borderRadius: '5px', border: '1px solid #ccc' }}
                        />
                    </div>

                    <div style={{ marginBottom: '10px' }}>
                        <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                            Địa chỉ:
                        </label>
                        <input
                            type="text"
                            value={registerForm.location}
                            onChange={(e) => setRegisterForm(prev => ({ ...prev, location: e.target.value }))}
                            placeholder="Ví dụ: Đồng Tháp, Việt Nam"
                            style={{ width: '100%', padding: '8px', borderRadius: '5px', border: '1px solid #ccc' }}
                        />
                    </div>

                    <div style={{ marginBottom: '10px' }}>
                        <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                            Số điện thoại:
                        </label>
                        <input
                            type="text"
                            value={registerForm.phone}
                            onChange={(e) => setRegisterForm(prev => ({ ...prev, phone: e.target.value }))}
                            placeholder="Ví dụ: 0912345678"
                            style={{ width: '100%', padding: '8px', borderRadius: '5px', border: '1px solid #ccc' }}
                        />
                    </div>

                    <div style={{ marginBottom: '15px' }}>
                        <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                            Vai trò:
                        </label>
                        <select
                            value={registerForm.role}
                            onChange={(e) => setRegisterForm(prev => ({ ...prev, role: e.target.value }))}
                            style={{ width: '100%', padding: '8px', borderRadius: '5px', border: '1px solid #ccc' }}
                        >
                            <option value="0">Nông dân (Producer)</option>
                            <option value="1">Vận chuyển / Kiểm định (Intermediary)</option>
                            <option value="2">Nhà bán lẻ (Retailer)</option>
                        </select>
                    </div>

                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                            type="submit"
                            disabled={registering}
                            style={{
                                flex: 1,
                                padding: '12px',
                                backgroundColor: registering ? '#ccc' : '#2e7d32',
                                color: 'white',
                                border: 'none',
                                borderRadius: '5px',
                                fontSize: '14px',
                                fontWeight: 'bold',
                                cursor: registering ? 'not-allowed' : 'pointer'
                            }}
                        >
                            {registering ? '⏳ Đang đăng ký...' : '✅ Đăng ký & Đăng nhập'}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setShowRegisterForm(false);
                                setError('');
                                setSuccessMsg('');
                            }}
                            style={{
                                padding: '12px 20px',
                                backgroundColor: '#666',
                                color: 'white',
                                border: 'none',
                                borderRadius: '5px',
                                cursor: 'pointer'
                            }}
                        >
                            Hủy
                        </button>
                    </div>
                </form>
            )}

            {/* ====== SUCCESS MESSAGE ====== */}
            {successMsg && (
                <div style={{
                    marginTop: '15px',
                    padding: '12px',
                    backgroundColor: '#d4edda',
                    border: '1px solid #c3e6cb',
                    borderRadius: '5px',
                    color: '#155724',
                    fontSize: '13px',
                    whiteSpace: 'pre-line'
                }}>
                    {successMsg}
                </div>
            )}

            {/* ====== ERROR MESSAGE ====== */}
            {error && (
                <p className="error-message" style={{
                    marginTop: '15px',
                    padding: '12px',
                    backgroundColor: '#f8d7da',
                    border: '1px solid #f5c6cb',
                    borderRadius: '5px',
                    color: '#721c24',
                    fontSize: '13px'
                }}>
                    ❌ {error}
                </p>
            )}

            {/* ====== GUIDANCE ====== */}
            <div style={{
                marginTop: '20px',
                padding: '10px',
                backgroundColor: '#e3f2fd',
                borderRadius: '5px',
                fontSize: '12px'
            }}>
                <strong>Hướng dẫn:</strong>
                <ul style={{ marginTop: '5px', paddingLeft: '20px' }}>
                    <li>1. Chạy <strong>Ganache</strong> trên cổng <strong>7545</strong></li>
                    <li>2. Deploy contract: <code>node scripts/deploy.js</code></li>
                    <li>3. Chạy Backend: <code>npm start</code> (trong folder backend)</li>
                    <li>4. Chọn tài khoản từ Ganache hoặc MetaMask</li>
                    <li>5. Đăng nhập hoặc đăng ký vai trò mới</li>
                    <li style={{ color: '#d32f2f' }}>⚠️ Tài khoản mới cần <strong>đăng ký vai trò</strong> trên blockchain</li>
                </ul>
            </div>
        </div>
    );
}

export default Login;
