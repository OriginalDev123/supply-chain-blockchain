import React, {
    createContext,
    useState,
    useEffect,
    useCallback
} from 'react';
import Web3 from 'web3';
import contractABI from './config/SupplyChainABI';
import contractAddr from './config/ContractAddress';
import IPConnectGanache from './config/IPConnectGanache';
import {
    ROLE_NAMES,
    ROLE_NUM_TO_STRING
} from './config/roles';

// Tạo Context
export const AccountContext = createContext();

const contractAddress = contractAddr;

function AccountProvider({
    children
}) {
    // Lưu toàn bộ danh sách account
    const [accountList, setAccountList] = useState([]);
    // Lưu tài khoản đang đăng nhập
    const [currentAccount, setCurrentAccount] = useState(null);
    // Trạng thái sản phẩm
    const [productStatus, setProductStatus] = useState(null);
    // Web3 instance
    const [web3, setWeb3] = useState(null);
    // Contract instance
    const [contract, setContract] = useState(null);
    // Role từ blockchain
    const [userRole, setUserRole] = useState(null);
    // Đã verify role trên blockchain
    const [isRoleVerified, setIsRoleVerified] = useState(false);
    // Loading state khi verify
    const [verifying, setVerifying] = useState(false);

    // ============================================================
    // KHỞI TẠO WEB3 VÀ CONTRACT
    // ============================================================
    const initWeb3 = useCallback(async () => {
        let web3Instance;

        if (window.ethereum) {
            try {
                const accounts = await window.ethereum.request({
                    method: 'eth_requestAccounts'
                });
                web3Instance = new Web3(window.ethereum);
                console.log('AccountContext: Connected via MetaMask');
            } catch (mmErr) {
                console.log('MetaMask failed, using Ganache:', mmErr.message);
                web3Instance = new Web3(IPConnectGanache);
            }
        } else {
            web3Instance = new Web3(IPConnectGanache);
            console.log('AccountContext: Using Ganache');
        }

        setWeb3(web3Instance);

        if (contractAddress && contractAddress !== '0x0000000000000000000000000000000000000000') {
            try {
                const contractInstance = new web3Instance.eth.Contract(contractABI, contractAddress);
                setContract(contractInstance);
            } catch (err) {
                console.error('Contract init error:', err);
            }
        }
    }, []);

    useEffect(() => {
        initWeb3();
    }, [initWeb3]);

    // ============================================================
    // XÁC MINH VAI TRÒ TRÊN BLOCKCHAIN
    // ============================================================
    const verifyBlockchainRole = useCallback(async (address) => {
        if (!address) {
            setIsRoleVerified(false);
            return null;
        }

        setVerifying(true);
        try {
            // Tạo fresh contract instance để đảm bảo đọc dữ liệu mới nhất
            let contractToUse = contract;
            if (!contractToUse && web3 && contractAddress) {
                contractToUse = new web3.eth.Contract(contractABI, contractAddress);
            }

            if (!contractToUse) {
                console.warn('verifyBlockchainRole: Contract chưa sẵn sàng');
                setIsRoleVerified(false);
                return null;
            }

            const participant = await contractToUse.methods.participants(address).call();

            const roleNum = parseInt(participant.role);
            const isActive = participant.isActive;

            if (isActive && roleNum >= 0 && roleNum <= 3 && participant.name && participant.name !== '') {
                const roleName = ROLE_NUM_TO_STRING[roleNum] || 'UNKNOWN';
                const displayName = ROLE_NAMES[roleNum] || 'Chưa xác định';

                setUserRole({
                    roleNum,
                    roleName,
                    displayName,
                    isActive,
                    walletAddress: address
                });
                setIsRoleVerified(true);

                console.log(`✅ Role verified: ${roleName} (${address})`);
                return {
                    roleNum,
                    roleName,
                    displayName,
                    isActive
                };
            } else {
                // Chưa đăng ký trên blockchain
                setUserRole({
                    roleNum: -1,
                    roleName: 'NOT_REGISTERED',
                    displayName: 'Chưa đăng ký',
                    isActive: false,
                    walletAddress: address
                });
                setIsRoleVerified(false);
                console.log(`⚠️ Account not registered on blockchain: ${address}`);
                console.log(`   Raw data - isActive: ${isActive}, roleNum: ${roleNum}, name: "${participant.name}"`);
                return null;
            }
        } catch (err) {
            console.error('Error verifying blockchain role:', err);
            setIsRoleVerified(false);
            return null;
        } finally {
            setVerifying(false);
        }
    }, [contract, web3, contractAddress]);

    // ============================================================
    // TỰ ĐỘNG VERIFY KHI currentAccount THAY ĐỔI
    // ============================================================
    useEffect(() => {
        if (currentAccount?.address && (contract || web3)) {
            // Đợi một chút để contract sẵn sàng
            const timer = setTimeout(() => {
                verifyBlockchainRole(currentAccount.address);
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [currentAccount?.address, contract, web3, verifyBlockchainRole]);

    // ============================================================
    // ĐĂNG KÝ VAI TRÒ TRÊN BLOCKCHAIN
    // ============================================================
    const registerOnBlockchain = async (address, name, location, phone, roleNum, fromAddress) => {
        if (!contract) {
            throw new Error('Contract chua duoc khoi tao');
        }

        try {
            const gas = await contract.methods.registerParticipant(
                address, name, location, phone, roleNum, true
            ).estimateGas({
                from: fromAddress
            });

            const gasWithBuffer = Math.floor(gas * 1.3);

            const result = await contract.methods.registerParticipant(
                address, name, location, phone, roleNum, true
            ).send({
                from: fromAddress,
                gas: gasWithBuffer
            });

            // Verify lại sau khi đăng ký
            await verifyBlockchainRole(address);

            return result;
        } catch (err) {
            console.error('Register on blockchain error:', err);
            throw err;
        }
    };

    // ============================================================
    // HÀM ĐĂNG XUẤT
    // ============================================================
    const logout = () => {
        setCurrentAccount(null);
        setAccountList([]);
        setProductStatus(null);
        setUserRole(null);
        setIsRoleVerified(false);
    };

    // ============================================================
    // SET CURRENT ACCOUNT VỚI VERIFICATION
    // ============================================================
    const setCurrentAccountWithVerification = async (account) => {
        setCurrentAccount(account);

        if (account?.address && contract) {
            const roleInfo = await verifyBlockchainRole(account.address);

            // Cap nhat account voi thong tin role tu blockchain
            if (roleInfo) {
                setCurrentAccount(prev => ({
                    ...prev,
                    roleNum: roleInfo.roleNum,
                    roleName: roleInfo.roleName,
                    role: roleInfo.roleName,
                    name: prev?.name || roleInfo.displayName
                }));
            }
        }
    };

    return (
        <AccountContext.Provider value={{
            // Account state
            accountList,
            setAccountList,
            currentAccount,
            setCurrentAccount: setCurrentAccountWithVerification,
            logout,

            // Product status
            productStatus: productStatus || {
                0: "Tạo mới",
                1: "Đang canh tác",
                2: "Đã thu hoạch",
                3: "Đang vận chuyển",
                4: "Trong kho",
                5: "Tại nhà bán lẻ",
                6: "Đã bán"
            },
            setProductStatus,

            // Web3 & Contract
            web3,
            contract,
            setWeb3,
            setContract,
            initWeb3,

            // Role verification
            userRole,
            setUserRole,
            isRoleVerified,
            verifying,
            verifyBlockchainRole,
            registerOnBlockchain
        }}>
            {children}
        </AccountContext.Provider>
    );
}

export {
    AccountProvider
};