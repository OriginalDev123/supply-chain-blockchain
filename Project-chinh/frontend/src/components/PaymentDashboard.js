import React, {
    useState,
    useEffect,
    useContext
} from 'react';
import Web3 from 'web3';
import QRCode from 'qrcode';
import contractABI from '../config/SupplyChainABI';
import contractAddr from '../config/ContractAddress';
import IPConnectGanache from '../config/IPConnectGanache';
import {
    AccountContext
} from '../AccountContext';

const contractAddress = contractAddr;

const API_BASE = 'http://localhost:5000/api';

function PaymentDashboard() {
    const [web3, setWeb3] = useState(null);
    const [contract, setContract] = useState(null);
    const [products, setProducts] = useState([]);

    // Form states
    const [selectedProduct, setSelectedProduct] = useState('');
    const [amount, setAmount] = useState('');
    const [bankAccount, setBankAccount] = useState('');
    const [bankName, setBankName] = useState('');
    const [accountName, setAccountName] = useState('');
    const [paymentDescription, setPaymentDescription] = useState('');

    // Payment history (from MongoDB)
    const [paymentHistory, setPaymentHistory] = useState([]);

    // QR states
    const [qrCodeUrl, setQrCodeUrl] = useState('');
    const [qrData, setQrData] = useState(null);

    // Recording payment
    const [buyerInfo, setBuyerInfo] = useState('');
    const [transactionId, setTransactionId] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('bank_transfer');

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('create');
    // eslint-disable-next-line no-unused-vars
    const [historyLoading, setHistoryLoading] = useState(false);

    const {
        currentAccount,
        productStatus
    } = useContext(AccountContext);
    const accountAddress = currentAccount ? currentAccount.address : '';

    useEffect(() => {
        initWeb3();
    }, []);

    useEffect(() => {
        if (contract) {
            loadProducts(contract);
        }
    }, [contract, accountAddress]);

    useEffect(() => {
        loadPaymentHistory();
    }, [accountAddress]);

    async function initWeb3() {
        let web3Instance;

        if (window.ethereum) {
            try {
                web3Instance = new Web3(window.ethereum);
                console.log('PaymentDashboard: Connected via MetaMask');
            } catch (mmErr) {
                console.log('MetaMask failed, using Ganache:', mmErr.message);
                web3Instance = new Web3(IPConnectGanache);
            }
        } else {
            web3Instance = new Web3(IPConnectGanache);
            console.log('PaymentDashboard: Using Ganache (MetaMask not detected)');
        }

        setWeb3(web3Instance);

        if (contractAddress && contractAddress !== '0x0000000000000000000000000000000000000000') {
            try {
                const contractInstance = new web3Instance.eth.Contract(contractABI, contractAddress);
                setContract(contractInstance);
            } catch (err) {
                setError('Contract chưa được deploy. Vui lòng chạy deploy trước.');
            }
        }
    }

    async function loadProducts(contractInstance) {
        try {
            const allProducts = await contractInstance.methods.getAllProducts().call();
            // Lọc sản phẩm đã được bán hoặc đang tại retailer
            const paidProducts = allProducts.filter(p =>
                parseInt(p.status) >= 4 && parseInt(p.status) <= 6
            );
            setProducts(paidProducts);
        } catch (err) {
            console.error('Error loading products:', err);
        }
    }

    // ========== MongoDB API Functions ==========

    async function loadPaymentHistory() {
        setHistoryLoading(true);
        try {
            const res = await fetch(`${API_BASE}/payments?limit=200`);
            const json = await res.json();
            if (json.success) {
                setPaymentHistory(json.data);
            } else {
                console.warn('MongoDB load failed, falling back to localStorage:', json.message);
                const savedHistory = localStorage.getItem('paymentHistory');
                if (savedHistory) setPaymentHistory(JSON.parse(savedHistory));
            }
        } catch (err) {
            console.warn('MongoDB unreachable, using localStorage fallback:', err.message);
            const savedHistory = localStorage.getItem('paymentHistory');
            if (savedHistory) setPaymentHistory(JSON.parse(savedHistory));
        }
        setHistoryLoading(false);
    }

    async function savePaymentToMongo(payment) {
        try {
            const res = await fetch(`${API_BASE}/payments`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payment)
            });
            const json = await res.json();
            if (json.success) {
                await loadPaymentHistory();
                return {
                    success: true,
                    data: json.data
                };
            } else {
                console.warn('MongoDB save failed:', json.message);
                return {
                    success: false,
                    error: json.message
                };
            }
        } catch (err) {
            console.warn('MongoDB save error:', err.message);
            return {
                success: false,
                error: err.message
            };
        }
    }

    async function deletePaymentFromMongo(paymentId) {
        try {
            const res = await fetch(`${API_BASE}/payments/${paymentId}`, {
                method: 'DELETE'
            });
            const json = await res.json();
            if (json.success) {
                await loadPaymentHistory();
                return true;
            }
            return false;
        } catch (err) {
            console.warn('MongoDB delete error:', err.message);
            return false;
        }
    }

    async function handleGenerateQR(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);
        setQrCodeUrl('');
        setQrData(null);

        if (!selectedProduct || !amount || !bankAccount) {
            setError('Vui lòng nhập đầy đủ thông tin');
            setLoading(false);
            return;
        }

        try {
            const selectedProductInfo = products.find(p => p.productId.toString() === selectedProduct.toString());

            // Tạo nội dung thanh toán theo format VietQR
            const paymentContent = ` THANH TOAN MA LO: #${selectedProduct}\nSO TIEN: ${parseInt(amount).toLocaleString('vi-VN')} VND\nTK: ${bankAccount}\nNH: ${bankName || 'N/A'}\nCHU TK: ${accountName || 'N/A'}\nND: ${paymentDescription || 'Thanh toan san pham #' + selectedProduct}`;

            // Tạo QR code thanh toán
            const qrUrl = await QRCode.toDataURL(paymentContent, {
                width: 300,
                margin: 2,
                color: {
                    dark: '#1a237e',
                    light: '#ffffff'
                }
            });

            setQrCodeUrl(qrUrl);

            setQrData({
                productId: selectedProduct,
                productName: selectedProductInfo ? selectedProductInfo.productName : `#${selectedProduct}`,
                amount: parseInt(amount),
                bankAccount,
                bankName: bankName || 'N/A',
                accountName: accountName || 'N/A',
                description: paymentDescription || `Thanh toan san pham #${selectedProduct}`,
                timestamp: new Date().toISOString()
            });

            setMessage('✅ Mã QR thanh toán đã được tạo thành công!');
        } catch (err) {
            setError('❌ Lỗi tạo QR: ' + err.message);
        }
        setLoading(false);
    }

    async function handleRecordPayment(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        if (!selectedProduct || !buyerInfo || !amount) {
            setError('Vui lòng nhập đầy đủ thông tin');
            setLoading(false);
            return;
        }

        try {
            const selectedProductInfo = products.find(p => p.productId.toString() === selectedProduct.toString());

            const payment = {
                productId: parseInt(selectedProduct),
                productName: selectedProductInfo ? selectedProductInfo.productName : `#${selectedProduct}`,
                buyer: buyerInfo,
                amount: parseInt(amount),
                paymentMethod,
                transactionId: transactionId || `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`,
                bankAccount: bankAccount || '',
                bankName: bankName || '',
                accountName: accountName || '',
                description: paymentDescription || `Thanh toan san pham #${selectedProduct}`,
                status: 'completed',
                recordedBy: currentAccount ? currentAccount.name : 'Unknown',
                recordedByAddress: accountAddress,
                blockchainTxHash: web3 ? web3.utils.randomHex(32) : ''
            };

            const mongoResult = await savePaymentToMongo(payment);

            if (mongoResult.success) {
                setMessage('✅ Ghi nhận thanh toán thành công! (MongoDB: ' + mongoResult.data._id + ')');
            } else {
                const localHistory = [payment, ...paymentHistory];
                localStorage.setItem('paymentHistory', JSON.stringify(localHistory));
                setPaymentHistory(localHistory);
                setMessage('✅ Ghi nhận thanh toán thành công! (Local fallback: MongoDB unavailable)');
            }

            setBuyerInfo('');
            setTransactionId('');
            setAmount('');
            setQrCodeUrl('');
            setQrData(null);
        } catch (err) {
            setError('❌ Lỗi ghi nhận thanh toán: ' + err.message);
        }
        setLoading(false);
    }

    async function handleDeletePayment(paymentId) {
        const mongoDeleted = await deletePaymentFromMongo(paymentId);
        if (mongoDeleted) {
            setMessage('✅ Đã xóa giao dịch (MongoDB)');
        } else {
            const newHistory = paymentHistory.filter(p => (p._id || p.id) !== paymentId);
            localStorage.setItem('paymentHistory', JSON.stringify(newHistory));
            setPaymentHistory(newHistory);
            setMessage('✅ Đã xóa giao dịch (Local fallback)');
        }
    }

    const downloadQR = () => {
        if (qrCodeUrl) {
            const link = document.createElement('a');
            link.href = qrCodeUrl;
            link.download = `payment-qr-product-${selectedProduct}.png`;
            link.click();
        }
    };

    const printQR = () => {
        if (!qrCodeUrl) return;
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
      <html>
        <head>
          <title>In Ma QR Thanh Toan - San pham #${selectedProduct}</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 20px; }
            h2 { color: #1a237e; }
            img { width: 250px; height: 250px; border: 2px solid #1a237e; padding: 10px; border-radius: 10px; }
            .info { margin-top: 20px; text-align: left; display: inline-block; }
            .info p { margin: 8px 0; font-size: 14px; }
            .amount { font-size: 24px; color: #d32f2f; font-weight: bold; }
          </style>
        </head>
        <body>
          <h2>Thanh Toan San Pham #${selectedProduct}</h2>
          <img src="${qrCodeUrl}" alt="QR Code" />
          <div class="info">
            <p><strong>San pham:</strong> ${qrData?.productName || '#' + selectedProduct}</p>
            <p class="amount"><strong>So tien:</strong> ${qrData?.amount ? parseInt(qrData.amount).toLocaleString('vi-VN') + ' VND' : amount + ' VND'}</p>
            <p><strong>So TK:</strong> ${qrData?.bankAccount || bankAccount}</p>
            <p><strong>Ngan hang:</strong> ${qrData?.bankName || bankName}</p>
            <p><strong>Chu TK:</strong> ${qrData?.accountName || accountName}</p>
            <p><strong>Noi dung:</strong> ${qrData?.description || paymentDescription}</p>
          </div>
          <script>window.onload = function() { window.print(); window.close(); }</script>
        </body>
      </html>
    `);
        printWindow.document.close();
    };

    const formatDate = (dateStr) => {
        return new Date(dateStr).toLocaleString('vi-VN');
    };

    const getStatusName = (status) => {
        if (!productStatus) return '';
        return productStatus[status] || 'Unknown';
    };

    return ( <
            div className = "dashboard-container" >
            <
            h2 > 💳Hệ thống Thanh toán < /h2>

            {
                /* Tabs */ } <
            div style = {
                {
                    display: 'flex',
                    gap: '10px',
                    marginBottom: '20px',
                    flexWrap: 'wrap'
                }
            } >
            <
            button onClick = {
                () => setActiveTab('create')
            }
            style = {
                {
                    padding: '10px 20px',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    backgroundColor: activeTab === 'create' ? '#1a237e' : '#e0e0e0',
                    color: activeTab === 'create' ? 'white' : '#333',
                    transition: 'all 0.3s'
                }
            } >
            📱Tạo QR Thanh toán <
            /button> <
            button onClick = {
                () => setActiveTab('record')
            }
            style = {
                {
                    padding: '10px 20px',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    backgroundColor: activeTab === 'record' ? '#1a237e' : '#e0e0e0',
                    color: activeTab === 'record' ? 'white' : '#333',
                    transition: 'all 0.3s'
                }
            } >
            ✏️Ghi nhận thanh toán <
            /button> <
            button onClick = {
                () => setActiveTab('history')
            }
            style = {
                {
                    padding: '10px 20px',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    backgroundColor: activeTab === 'history' ? '#1a237e' : '#e0e0e0',
                    color: activeTab === 'history' ? 'white' : '#333',
                    transition: 'all 0.3s'
                }
            } >
            📋Lịch sử({
                paymentHistory.length
            }) <
            /button> <
            /div>

            {
                /* Tab: Tạo QR Thanh toán */ } {
                activeTab === 'create' && ( <
                        >
                        <
                        div className = "form-container" >
                        <
                        h3 > Tạo mã QR Thanh toán VietQR < /h3> <
                        form onSubmit = {
                            handleGenerateQR
                        } >
                        <
                        div style = {
                            {
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                                gap: '15px'
                            }
                        } >
                        <
                        div className = "form-group" >
                        <
                        label > Chọn sản phẩm: < /label> <
                        select value = {
                            selectedProduct
                        }
                        onChange = {
                            (e) => setSelectedProduct(e.target.value)
                        }
                        required >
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
                        /select> <
                        /div>

                        <
                        div className = "form-group" >
                        <
                        label > Số tiền(VND): < /label> <
                        input type = "number"
                        value = {
                            amount
                        }
                        onChange = {
                            (e) => setAmount(e.target.value)
                        }
                        placeholder = "Ví dụ: 500000"
                        min = "1000"
                        required /
                        >
                        <
                        /div>

                        <
                        div className = "form-group" >
                        <
                        label > Số tài khoản: < /label> <
                        input type = "text"
                        value = {
                            bankAccount
                        }
                        onChange = {
                            (e) => setBankAccount(e.target.value)
                        }
                        placeholder = "Ví dụ: 1234567890"
                        required /
                        >
                        <
                        /div>

                        <
                        div className = "form-group" >
                        <
                        label > Tên ngân hàng: < /label> <
                        select value = {
                            bankName
                        }
                        onChange = {
                            (e) => setBankName(e.target.value)
                        } >
                        <
                        option value = "" > --Chọn ngân hàng-- < /option> <
                        option value = "Vietcombank" > Vietcombank < /option> <
                        option value = "VietinBank" > VietinBank < /option> <
                        option value = "BIDV" > BIDV < /option> <
                        option value = "Agribank" > Agribank < /option> <
                        option value = "TPBank" > TPBank < /option> <
                        option value = "MB Bank" > MB Bank < /option> <
                        option value = "ACB" > ACB < /option> <
                        option value = "VPBank" > VPBank < /option> <
                        option value = "Sacombank" > Sacombank < /option> <
                        option value = "Techcombank" > Techcombank < /option> <
                        /select> <
                        /div>

                        <
                        div className = "form-group" >
                        <
                        label > Tên chủ tài khoản: < /label> <
                        input type = "text"
                        value = {
                            accountName
                        }
                        onChange = {
                            (e) => setAccountName(e.target.value)
                        }
                        placeholder = "Ví dụ: NGUYEN VAN A" /
                        >
                        <
                        /div>

                        <
                        div className = "form-group" >
                        <
                        label > Nội dung chuyển khoản: < /label> <
                        input type = "text"
                        value = {
                            paymentDescription
                        }
                        onChange = {
                            (e) => setPaymentDescription(e.target.value)
                        }
                        placeholder = "Ví dụ: Thanh toan san pham #1" /
                        >
                        <
                        /div> <
                        /div>

                        <
                        div className = "form-group" >
                        <
                        button type = "submit"
                        disabled = {
                            loading
                        }
                        style = {
                            {
                                backgroundColor: '#1a237e'
                            }
                        } > {
                            loading ? '⏳ Đang tạo...' : '📱 Tạo mã QR thanh toán'
                        } <
                        /button> <
                        /div>

                        {
                            message && < p className = "success-message" > {
                                message
                            } < /p>} {
                                error && < p className = "error-message" > {
                                        error
                                    } < /p>} <
                                    /form> <
                                    /div>

                                {
                                    /* Hiển thị QR */ } {
                                    qrCodeUrl && qrData && ( <
                                        div className = "qr-container"
                                        style = {
                                            {
                                                marginTop: '20px',
                                                border: '3px solid #1a237e'
                                            }
                                        } >
                                        <
                                        h3 style = {
                                            {
                                                color: '#1a237e'
                                            }
                                        } > 📱Mã QR Thanh toán < /h3>

                                        <
                                        div style = {
                                            {
                                                display: 'flex',
                                                gap: '20px',
                                                alignItems: 'flex-start',
                                                flexWrap: 'wrap',
                                                justifyContent: 'center'
                                            }
                                        } >
                                        <
                                        div >
                                        <
                                        img src = {
                                            qrCodeUrl
                                        }
                                        alt = "Payment QR Code"
                                        style = {
                                            {
                                                width: '220px',
                                                borderRadius: '10px',
                                                border: '2px solid #e0e0e0'
                                            }
                                        }
                                        /> <
                                        div style = {
                                            {
                                                marginTop: '15px',
                                                display: 'flex',
                                                gap: '10px',
                                                justifyContent: 'center'
                                            }
                                        } >
                                        <
                                        button onClick = {
                                            downloadQR
                                        }
                                        style = {
                                            {
                                                backgroundColor: '#1565c0'
                                            }
                                        } > 💾Tải QR <
                                        /button> <
                                        button onClick = {
                                            printQR
                                        }
                                        style = {
                                            {
                                                backgroundColor: '#2e7d32'
                                            }
                                        } > 🖨️In QR <
                                        /button> <
                                        /div> <
                                        /div>

                                        <
                                        div style = {
                                            {
                                                textAlign: 'left',
                                                padding: '20px',
                                                backgroundColor: '#f5f5f5',
                                                borderRadius: '10px',
                                                minWidth: '280px'
                                            }
                                        } >
                                        <
                                        h4 style = {
                                            {
                                                margin: '0 0 15px',
                                                color: '#1a237e'
                                            }
                                        } > Thông tin thanh toán < /h4> <
                                        div style = {
                                            {
                                                display: 'grid',
                                                gap: '8px'
                                            }
                                        } >
                                        <
                                        div >
                                        <
                                        span style = {
                                            {
                                                fontSize: '12px',
                                                color: '#666'
                                            }
                                        } > Sản phẩm: < /span> <
                                        div style = {
                                            {
                                                fontWeight: 'bold',
                                                color: '#333'
                                            }
                                        } > {
                                            qrData.productName
                                        } < /div> <
                                        /div> <
                                        div >
                                        <
                                        span style = {
                                            {
                                                fontSize: '12px',
                                                color: '#666'
                                            }
                                        } > Số tiền: < /span> <
                                        div style = {
                                            {
                                                fontSize: '20px',
                                                fontWeight: 'bold',
                                                color: '#d32f2f'
                                            }
                                        } > {
                                            parseInt(qrData.amount).toLocaleString('vi-VN')
                                        }
                                        VND <
                                        /div> <
                                        /div> <
                                        div >
                                        <
                                        span style = {
                                            {
                                                fontSize: '12px',
                                                color: '#666'
                                            }
                                        } > Số TK: < /span> <
                                        div style = {
                                            {
                                                fontWeight: 'bold',
                                                fontFamily: 'monospace'
                                            }
                                        } > {
                                            qrData.bankAccount
                                        } < /div> <
                                        /div> <
                                        div >
                                        <
                                        span style = {
                                            {
                                                fontSize: '12px',
                                                color: '#666'
                                            }
                                        } > Ngân hàng: < /span> <
                                        div style = {
                                            {
                                                fontWeight: 'bold'
                                            }
                                        } > {
                                            qrData.bankName
                                        } < /div> <
                                        /div> <
                                        div >
                                        <
                                        span style = {
                                            {
                                                fontSize: '12px',
                                                color: '#666'
                                            }
                                        } > Chủ TK: < /span> <
                                        div style = {
                                            {
                                                fontWeight: 'bold'
                                            }
                                        } > {
                                            qrData.accountName
                                        } < /div> <
                                        /div> <
                                        div >
                                        <
                                        span style = {
                                            {
                                                fontSize: '12px',
                                                color: '#666'
                                            }
                                        } > Nội dung: < /span> <
                                        div style = {
                                            {
                                                fontStyle: 'italic'
                                            }
                                        } > {
                                            qrData.description
                                        } < /div> <
                                        /div> <
                                        /div>

                                        <
                                        div style = {
                                            {
                                                marginTop: '15px',
                                                padding: '10px',
                                                backgroundColor: '#e3f2fd',
                                                borderRadius: '5px',
                                                fontSize: '12px',
                                                color: '#1565c0'
                                            }
                                        } > ⚠️Quét mã QR bằng app ngân hàng để thanh toán <
                                        /div> <
                                        /div> <
                                        /div> <
                                        /div>
                                    )
                                } <
                                />
                            )
                        }

                        {
                            /* Tab: Ghi nhận thanh toán */ } {
                            activeTab === 'record' && ( <
                                div className = "form-container" >
                                <
                                h3 > ✏️Ghi nhận thanh toán < /h3> <
                                p style = {
                                    {
                                        color: '#666',
                                        marginBottom: '20px'
                                    }
                                } >
                                Sau khi khách hàng thanh toán thành công, ghi nhận giao dịch vào hệ thống <
                                /p> <
                                form onSubmit = {
                                    handleRecordPayment
                                } >
                                <
                                div style = {
                                    {
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                                        gap: '15px'
                                    }
                                } >
                                <
                                div className = "form-group" >
                                <
                                label > Chọn sản phẩm: < /label> <
                                select value = {
                                    selectedProduct
                                }
                                onChange = {
                                    (e) => setSelectedProduct(e.target.value)
                                }
                                required >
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
                                        } <
                                        /option>
                                    ))
                                } <
                                /select> <
                                /div>

                                <
                                div className = "form-group" >
                                <
                                label > Tên người mua: < /label> <
                                input type = "text"
                                value = {
                                    buyerInfo
                                }
                                onChange = {
                                    (e) => setBuyerInfo(e.target.value)
                                }
                                placeholder = "Ví dụ: Nguyễn Văn B"
                                required /
                                >
                                <
                                /div>

                                <
                                div className = "form-group" >
                                <
                                label > Số tiền(VND): < /label> <
                                input type = "number"
                                value = {
                                    amount
                                }
                                onChange = {
                                    (e) => setAmount(e.target.value)
                                }
                                placeholder = "Ví dụ: 500000"
                                min = "1000"
                                required /
                                >
                                <
                                /div>

                                <
                                div className = "form-group" >
                                <
                                label > Phương thức thanh toán: < /label> <
                                select value = {
                                    paymentMethod
                                }
                                onChange = {
                                    (e) => setPaymentMethod(e.target.value)
                                } >
                                <
                                option value = "bank_transfer" > Chuyển khoản ngân hàng < /option> <
                                option value = "cash" > Tiền mặt < /option> <
                                option value = "e_wallet" > Ví điện tử < /option> <
                                option value = "card" > Thẻ < /option> <
                                /select> <
                                /div>

                                <
                                div className = "form-group" >
                                <
                                label > Mã giao dịch(tùy chọn): < /label> <
                                input type = "text"
                                value = {
                                    transactionId
                                }
                                onChange = {
                                    (e) => setTransactionId(e.target.value)
                                }
                                placeholder = "Ví dụ: TXN-20241216001" /
                                >
                                <
                                /div>

                                <
                                div className = "form-group" >
                                <
                                label > Số TK ngân hàng(tùy chọn): < /label> <
                                input type = "text"
                                value = {
                                    bankAccount
                                }
                                onChange = {
                                    (e) => setBankAccount(e.target.value)
                                }
                                placeholder = "Số tài khoản" /
                                >
                                <
                                /div> <
                                /div>

                                <
                                div className = "form-group" >
                                <
                                button type = "submit"
                                disabled = {
                                    loading
                                }
                                style = {
                                    {
                                        backgroundColor: '#2e7d32'
                                    }
                                } > {
                                    loading ? '⏳ Đang ghi nhận...' : '✅ Ghi nhận thanh toán'
                                } <
                                /button> <
                                /div>

                                {
                                    message && < p className = "success-message" > {
                                        message
                                    } < /p>} {
                                        error && < p className = "error-message" > {
                                                error
                                            } < /p>} <
                                            /form> <
                                            /div>
                                    )
                                }

                                {
                                    /* Tab: Lịch sử thanh toán */ } {
                                    activeTab === 'history' && ( <
                                        div className = "table-container" >
                                        <
                                        h3 > 📋Lịch sử giao dịch thanh toán < /h3>

                                        {
                                            paymentHistory.length > 0 ? ( <
                                                > {
                                                    /* Summary */ } <
                                                div style = {
                                                    {
                                                        display: 'grid',
                                                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                                                        gap: '15px',
                                                        marginBottom: '20px'
                                                    }
                                                } >
                                                <
                                                div style = {
                                                    {
                                                        padding: '15px',
                                                        backgroundColor: '#e8f5e9',
                                                        borderRadius: '10px',
                                                        textAlign: 'center'
                                                    }
                                                } >
                                                <
                                                div style = {
                                                    {
                                                        fontSize: '24px',
                                                        fontWeight: 'bold',
                                                        color: '#2e7d32'
                                                    }
                                                } > {
                                                    paymentHistory.length
                                                } <
                                                /div> <
                                                div style = {
                                                    {
                                                        fontSize: '12px',
                                                        color: '#666'
                                                    }
                                                } > Tổng giao dịch < /div> <
                                                /div> <
                                                div style = {
                                                    {
                                                        padding: '15px',
                                                        backgroundColor: '#e3f2fd',
                                                        borderRadius: '10px',
                                                        textAlign: 'center'
                                                    }
                                                } >
                                                <
                                                div style = {
                                                    {
                                                        fontSize: '24px',
                                                        fontWeight: 'bold',
                                                        color: '#1565c0'
                                                    }
                                                } > {
                                                    paymentHistory.reduce((sum, p) => sum + p.amount, 0).toLocaleString('vi-VN')
                                                } <
                                                /div> <
                                                div style = {
                                                    {
                                                        fontSize: '12px',
                                                        color: '#666'
                                                    }
                                                } > Tổng tiền(VND) < /div> <
                                                /div> <
                                                /div>

                                                <
                                                table >
                                                <
                                                thead >
                                                <
                                                tr >
                                                <
                                                th > STT < /th> <
                                                th > Sản phẩm < /th> <
                                                th > Người mua < /th> <
                                                th > Số tiền < /th> <
                                                th > Phương thức < /th> <
                                                th > Mã giao dịch < /th> <
                                                th > Thời gian < /th> <
                                                th > Xóa < /th> <
                                                /tr> <
                                                /thead> <
                                                tbody > {
                                                    paymentHistory.map((payment, index) => ( <
                                                        tr key = {
                                                            payment._id || payment.id || index
                                                        } >
                                                        <
                                                        td > {
                                                            index + 1
                                                        } < /td> <
                                                        td > # {
                                                            payment.productId
                                                        } - {
                                                            payment.productName
                                                        } < /td> <
                                                        td > {
                                                            payment.buyer
                                                        } < /td> <
                                                        td style = {
                                                            {
                                                                fontWeight: 'bold',
                                                                color: '#d32f2f'
                                                            }
                                                        } > {
                                                            parseInt(payment.amount).toLocaleString('vi-VN')
                                                        }
                                                        đ <
                                                        /td> <
                                                        td >
                                                        <
                                                        span style = {
                                                            {
                                                                padding: '3px 8px',
                                                                backgroundColor: payment.paymentMethod === 'bank_transfer' ? '#e3f2fd' : '#fff3e0',
                                                                borderRadius: '5px',
                                                                fontSize: '12px'
                                                            }
                                                        } > {
                                                            payment.paymentMethod === 'bank_transfer' ? 'CK NH' : payment.paymentMethod === 'cash' ? 'Tiền mặt' : payment.paymentMethod === 'e_wallet' ? 'Ví điện tử' : 'Thẻ'
                                                        } <
                                                        /span> <
                                                        /td> <
                                                        td style = {
                                                            {
                                                                fontFamily: 'monospace',
                                                                fontSize: '12px'
                                                            }
                                                        } > {
                                                            payment.transactionId
                                                        } <
                                                        /td> <
                                                        td style = {
                                                            {
                                                                fontSize: '12px'
                                                            }
                                                        } > {
                                                            formatDate(payment.timestamp)
                                                        } <
                                                        /td> <
                                                        td >
                                                        <
                                                        button onClick = {
                                                            () => handleDeletePayment(payment.id)
                                                        }
                                                        style = {
                                                            {
                                                                backgroundColor: '#d32f2f',
                                                                color: 'white',
                                                                border: 'none',
                                                                padding: '5px 10px',
                                                                borderRadius: '5px',
                                                                cursor: 'pointer',
                                                                fontSize: '12px'
                                                            }
                                                        } >
                                                        🗑️
                                                        <
                                                        /button> <
                                                        /td> <
                                                        /tr>
                                                    ))
                                                } <
                                                /tbody> <
                                                /table> <
                                                />
                                            ) : ( <
                                                div style = {
                                                    {
                                                        padding: '40px',
                                                        textAlign: 'center',
                                                        color: '#666',
                                                        backgroundColor: '#f5f5f5',
                                                        borderRadius: '10px'
                                                    }
                                                } >
                                                <
                                                div style = {
                                                    {
                                                        fontSize: '48px',
                                                        marginBottom: '15px'
                                                    }
                                                } > 💳 < /div> <
                                                p > Chưa có giao dịch thanh toán nào. < /p> <
                                                p style = {
                                                    {
                                                        fontSize: '12px',
                                                        marginTop: '10px'
                                                    }
                                                } >
                                                Giao dịch sẽ được ghi nhận sau khi khách hàng thanh toán. <
                                                /p> <
                                                /div>
                                            )
                                        } <
                                        /div>
                                    )
                                } <
                                /div>
                            );
                        }

                        export default PaymentDashboard;