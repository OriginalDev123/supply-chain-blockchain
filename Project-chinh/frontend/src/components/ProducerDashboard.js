import React, {
    useState,
    useEffect,
    useContext
} from 'react';
import Web3 from 'web3';
import contractABI from '../config/SupplyChainABI';
import contractAddr from '../config/ContractAddress';
import IPConnectGanache from '../config/IPConnectGanache';
import {
    AccountContext
} from '../AccountContext';
import {
    api
} from '../services/api';
import {
    parseBlockchainError
} from '../utils/blockchainErrors';
import {
    formatDateVietnam,
    isValidDateFormat
} from '../utils/dateUtils';
import {
    estimateGasWithRetry
} from '../utils/web3Helpers';

const contractAddress = contractAddr;

function ProducerDashboard() {
    // eslint-disable-next-line no-unused-vars
    const [web3, setWeb3] = useState(null);
    const [contract, setContract] = useState(null);
    const [products, setProducts] = useState([]);

    // Form states
    const [productName, setProductName] = useState('');
    const [seedType, setSeedType] = useState('');
    const [imageHash, setImageHash] = useState('');
    const [farmingLog, setFarmingLog] = useState('');

    // Update farming log states
    const [selectedProduct, setSelectedProduct] = useState('');
    const [newFarmingLog, setNewFarmingLog] = useState('');
    const [harvestDate, setHarvestDate] = useState('');

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const {
        currentAccount,
        productStatus
    } = useContext(AccountContext);
    const [accountAddress, setAccountAddress] = useState('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {
        initWeb3();
    }, [currentAccount]);

    // Effect riêng để load sản phẩm khi contract hoặc account thay đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (contract) {
            loadProducts(contract);
        }
    }, [contract, accountAddress]);

    async function initWeb3() {

        let web3Instance;
        let accounts = [];

        // Ưu tiên 1: Dùng MetaMask nếu đã cài đặt
        if (window.ethereum) {
            try {
                const mmAccounts = await window.ethereum.request({
                    method: 'eth_requestAccounts'
                });
                if (mmAccounts.length > 0) {
                    web3Instance = new Web3(window.ethereum);
                    accounts = mmAccounts;
                    console.log("ProducerDashboard: Connected via MetaMask");
                }
            } catch (mmErr) {
                console.log("MetaMask failed, trying Ganache:", mmErr.message);
                web3Instance = new Web3(IPConnectGanache);
                accounts = await web3Instance.eth.getAccounts();
            }
        } else {
            web3Instance = new Web3(IPConnectGanache);
            accounts = await web3Instance.eth.getAccounts();
            console.log("ProducerDashboard: Using Ganache (MetaMask not detected)");
        }

        setWeb3(web3Instance);

        // Lấy account từ provider
        if (accounts.length === 0) {
            accounts = await web3Instance.eth.getAccounts();
        }
        console.log("ProducerDashboard Accounts:", accounts);

        if (accounts.length > 0) {
            setAccountAddress(accounts[0]);
        }

        if (contractAddress && contractAddress !== '0x0000000000000000000000000000000000000000') {

            try {

                const contractInstance = new web3Instance.eth.Contract(
                    contractABI,
                    contractAddress
                );

                setContract(contractInstance);

            } catch (err) {
                setError('Contract chưa được deploy hoặc không thể kết nối.');
            }

        }

    }

    async function loadProducts(contractInstance) {
        if (!accountAddress) {
            console.log('No account address, skipping product load');
            return;
        }
        try {
            const allProducts = await contractInstance.methods.getAllProducts().call();
            console.log('All products:', allProducts.length);
            // Lọc sản phẩm của producer hiện tại
            const myProducts = allProducts.filter(p => p.producerAddress.toLowerCase() === accountAddress.toLowerCase());
            console.log('My products:', myProducts.length);
            setProducts(myProducts);
        } catch (err) {
            console.error('Error loading products:', err);
        }
    }

    // Hàm helper tự động tính gas
    async function estimateGasAndSend(method, from) {
        try {
            const gas = await method.estimateGas({
                from
            });
            // Thêm 20% buffer để tránh out of gas
            const gasWithBuffer = Math.floor(gas * 1.2);
            return await method.send({
                from,
                gas: gasWithBuffer
            });
        } catch (err) {
            // Nếu estimate thất bại, thử với gas cố định cao
            console.warn('estimateGas failed, using fallback gas:', err.message);
            return await method.send({
                from,
                gas: 2000000
            });
        }
    }

    async function handleCreateProduct(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        if (!contract) {
            setError('Contract chưa được kết nối');
            setLoading(false);
            return;
        }

        try {
            const method = contract.methods.createProduct(
                productName,
                seedType,
                imageHash || 'https://ipfs.io/ipfs/',
                farmingLog || 'Giai đoạn đầu canh tác'
            );
            await estimateGasAndSend(method, accountAddress);

            setMessage('✅ Tạo lô hàng thành công!');
            setProductName('');
            setSeedType('');
            setImageHash('');
            setFarmingLog('');

            // Reload products với một khoảng delay nhỏ để đảm bảo transaction được xác nhận
            setTimeout(() => {
                loadProducts(contract);
            }, 1000);
        } catch (err) {
            setError('❌ ' + parseBlockchainError(err));
            console.error(err);
        }
        setLoading(false);
    }

    async function handleUpdateFarmingLog(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        if (!contract || !selectedProduct) {
            setError('Vui lòng chọn sản phẩm');
            setLoading(false);
            return;
        }

        if (!newFarmingLog.trim()) {
            setError('Vui lòng nhập nội dung nhật ký canh tác.');
            setLoading(false);
            return;
        }

        try {
            const method = contract.methods.updateFarmingLog(
                parseInt(selectedProduct),
                newFarmingLog
            );
            await estimateGasWithRetry(method, accountAddress);

            setMessage('✅ Cập nhật nhật ký canh tác thành công!');
            setNewFarmingLog('');
            await loadProducts(contract);
        } catch (err) {
            setError('❌ ' + parseBlockchainError(err));
        }
        setLoading(false);
    }

    async function handleImageUpload(e) {
        const file = e.target.files[0];

        if (!file) return;

        setLoading(true);
        setError('');

        try {
            // Upload qua backend proxy - API keys được bảo mật trong .env
            const result = await api.uploadToIPFS(file);
            setImageHash(result.pinataURL);
            setMessage("✅ Upload ảnh IPFS thành công!");
        } catch (err) {
            setError("❌ Upload ảnh thất bại: " + err.message);
        }
        setLoading(false);
    }

    async function handleConfirmHarvest(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        if (!contract || !selectedProduct) {
            setError('Vui lòng chọn sản phẩm');
            setLoading(false);
            return;
        }

        // Validate date format
        if (harvestDate && !isValidDateFormat(harvestDate)) {
            setError('Ngày thu hoạch phải có định dạng dd/MM/yyyy (VD: 15/12/2024)');
            setLoading(false);
            return;
        }

        try {
            const method = contract.methods.confirmHarvest(
                parseInt(selectedProduct),
                harvestDate || new Date().toLocaleDateString('vi-VN')
            );
            await estimateGasWithRetry(method, accountAddress);

            setMessage('✅ Xác nhận thu hoạch thành công!');
            setHarvestDate('');
            await loadProducts(contract);
        } catch (err) {
            setError('❌ ' + parseBlockchainError(err));
        }
        setLoading(false);
    }

    const getStatusName = (status) => {
        if (!productStatus) return '';
        return productStatus[status] || 'Unknown';
    };

    const getStatusClass = (status) => {
        const statusMap = {
            0: 'created',
            1: 'farming',
            2: 'harvested',
            3: 'in-transit',
            4: 'at-warehouse',
            5: 'at-retailer',
            6: 'sold'
        };
        return statusMap[status] || '';
    };

    return ( <
            div className = "dashboard-container" >
            <
            h2 > 👨‍🌾Dashboard Nông dân < /h2>

            {
                /* Form tạo sản phẩm mới */
            } <
            div className = "form-container" >
            <
            h3 > Tạo lô hàng mới < /h3> <
            form onSubmit = {
                handleCreateProduct
            } >
            <
            div className = "form-group" >
            <
            label > Tên nông sản: < /label> <
            input type = "text"
            value = {
                productName
            }
            onChange = {
                (e) => setProductName(e.target.value)
            }
            placeholder = "Ví dụ: Rau muống, Cà chua, Lúa..."
            required /
            >
            <
            /div>

            <
            div className = "form-group" >
            <
            label > Loại giống: < /label> <
            input type = "text"
            value = {
                seedType
            }
            onChange = {
                (e) => setSeedType(e.target.value)
            }
            placeholder = "Ví dụ: Giống cao sản, Giống hữu cơ..."
            required /
            >
            <
            /div>

            <
            div className = "form-group" >
            <
            label > Hình ảnh sản phẩm: < /label>

            <
            input type = "file"
            onChange = {
                handleImageUpload
            }
            />

            <
            input type = "text"
            value = {
                imageHash
            }
            readOnly /
            >
            <
            /div>

            <
            div className = "form-group" >
            <
            label > Nhật ký canh tác ban đầu: < /label> <
            textarea value = {
                farmingLog
            }
            onChange = {
                (e) => setFarmingLog(e.target.value)
            }
            placeholder = "Mô tả quá trình gieo trồng, chăm sóc..."
            rows = "3" /
            >
            <
            /div>

            <
            div className = "form-group" >
            <
            button type = "submit"
            disabled = {
                loading
            } > {
                loading ? 'Đang xử lý...' : '➕ Tạo lô hàng'
            } <
            /button> < /
            div >

            {
                message && < p className = "success-message" > {
                    message
                } < /p>} {
                error && < p className = "error-message" > {
                    error
                } < /p>} < /
                form > <
                /div>

                {
                    /* Form cập nhật canh tác và thu hoạch */
                } <
                div className = "form-container"
                style = {
                    {
                        marginTop: '20px'
                    }
                } >
                <
                h3 > Cập nhật canh tác & Thu hoạch < /h3> <
                div className = "form-group" >
                <
                label > Chọn sản phẩm: < /label> <
                select
                value = {
                    selectedProduct
                }
                onChange = {
                    (e) => setSelectedProduct(e.target.value)
                } >
                <
                option value = "" > --Chọn sản phẩm-- < /option> {
                products.map(p => ( <
                    option key = {
                        p.productId
                    }
                    value = {
                        p.productId
                    } >
                    # {
                        p.productId
                    } - {
                        p.productName
                    }({
                        getStatusName(p.status)
                    }) <
                    /option>
                ))
            } <
            /select> < /
            div >

            {
                selectedProduct && ( <
                    >
                    <
                    form onSubmit = {
                        handleUpdateFarmingLog
                    } >
                    <
                    div className = "form-group" >
                    <
                    label > Cập nhật nhật ký canh tác: < /label> <
                    textarea value = {
                        newFarmingLog
                    }
                    onChange = {
                        (e) => setNewFarmingLog(e.target.value)
                    }
                    placeholder = "Cập nhật tình trạng canh tác..."
                    rows = "3" /
                    >
                    <
                    /div> <
                    div className = "form-group" >
                    <
                    button type = "submit"
                    disabled = {
                        loading
                    } > {
                        loading ? 'Đang xử lý...' : '📝 Cập nhật canh tác'
                    } <
                    /button> < /
                    div > <
                    /form>

                    <
                    hr style = {
                        {
                            margin: '20px 0'
                        }
                    }
                    />

                    <
                    form onSubmit = {
                        handleConfirmHarvest
                    } >
                    <
                    div className = "form-group" >
                    <
                    label > Ngày thu hoạch: < /label> <
                    input type = "text"
                    value = {
                        harvestDate
                    }
                    onChange = {
                        (e) => setHarvestDate(e.target.value)
                    }
                    placeholder = "dd/mm/yyyy" /
                    >
                    <
                    /div> <
                    div className = "form-group" >
                    <
                    button type = "submit"
                    disabled = {
                        loading
                    }
                    style = {
                        {
                            backgroundColor: '#f57c00'
                        }
                    } > {
                        loading ? 'Đang xử lý...' : '🌾 Xác nhận thu hoạch'
                    } <
                    /button> < /
                    div > <
                    /form> < / >
                )
            } <
            /div>

            {
                /* Danh sách sản phẩm */
            } <
            div className = "table-container"
            style = {
                {
                    marginTop: '20px'
                }
            } >
            <
            h3 > Danh sách sản phẩm của bạn < /h3> {
            products.length > 0 ? ( <
                table >
                <
                thead >
                <
                tr >
                <
                th > ID < /th> <
                th > Tên sản phẩm < /th> <
                th > Loại giống < /th> <
                th > Hình ảnh < /th> <
                th > Ngày tạo < /th> <
                th > Trạng thái < /th> <
                th > Vị trí < /th> < /
                tr > <
                /thead> <
                tbody > {
                    products.map(product => ( <
                        tr key = {
                            product.productId
                        } >
                        <
                        td > # {
                            product.productId
                        } < /td> <
                        td > {
                            product.productName
                        } < /td> <
                        td > {
                            product.seedType
                        } < /td>

                        <
                        td >
                        <
                        img src = {
                            product.imageHash
                        }
                        alt = "product"
                        width = "80" /
                        >
                        <
                        /td>

                        <
                        td > {
                            formatDateVietnam(product.createdAt)
                        } < /td> <
                        td >
                        <
                        span className = {
                            `status-badge ${getStatusClass(product.status)}`
                        } > {
                            getStatusName(product.status)
                        } <
                        /span> < /
                        td > <
                        td > {
                            product.currentLocation
                        } < /td> < /
                        tr >
                    ))
                } <
                /tbody> < /
                table >
            ) : ( <
                p style = {
                    {
                        padding: '20px',
                        textAlign: 'center',
                        color: '#666'
                    }
                } >
                Bạn chưa có sản phẩm nào.Hãy tạo sản phẩm đầu tiên!
                <
                /p>
            )
        } <
        /div> < /
    div >
);
}

export default ProducerDashboard;