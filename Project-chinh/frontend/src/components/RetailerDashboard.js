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
import {
    parseBlockchainError
} from '../utils/blockchainErrors';
import {
    estimateGasWithRetry
} from '../utils/web3Helpers';

const contractAddress = contractAddr;

function RetailerDashboard() {
    // eslint-disable-next-line no-unused-vars
    const [web3, setWeb3] = useState(null);
    // eslint-disable-next-line no-unused-vars
    const [contract, setContract] = useState(null);
    const [products, setProducts] = useState([]);
    const [qrCodeUrl, setQrCodeUrl] = useState('');

    // Form states
    const [selectedProduct, setSelectedProduct] = useState('');
    const [retailerLocation, setRetailerLocation] = useState('');
    const [qrData, setQrData] = useState(null);

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const {
        currentAccount,
        productStatus
    } = useContext(AccountContext);
    const accountAddress = currentAccount ? currentAccount.address : '';

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {
        initWeb3();
    }, []);

    // Effect để load sản phẩm khi contract hoặc account thay đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (contract) {
            loadProducts(contract);
        }
    }, [contract, accountAddress]);

    async function initWeb3() {
        let web3Instance;

        if (window.ethereum) {
            try {
                web3Instance = new Web3(window.ethereum);
                console.log('RetailerDashboard: Connected via MetaMask');
            } catch (mmErr) {
                console.log('MetaMask failed, using Ganache:', mmErr.message);
                web3Instance = new Web3(IPConnectGanache);
            }
        } else {
            web3Instance = new Web3(IPConnectGanache);
            console.log('RetailerDashboard: Using Ganache (MetaMask not detected)');
        }

        setWeb3(web3Instance);

        if (contractAddress && contractAddress !== '0x0000000000000000000000000000000000000000') {
            try {
                const contractInstance = new web3Instance.eth.Contract(contractABI, contractAddress);
                setContract(contractInstance);
                await loadProducts(contractInstance);
            } catch (err) {
                setError('Contract chua duoc deploy. Vui long chay deploy truoc.');
            }
        }
    }

    async function loadProducts(contractInstance) {
        try {
            const allProducts = await contractInstance.methods.getAllProducts().call();
            console.log('All products loaded:', allProducts.length);
            // Lọc sản phẩm đang vận chuyển hoặc trong kho hoặc tại retailer
            // Hiển thị tất cả trạng thái từ 3 trở lên để Retailer có thể xử lý
            const availableProducts = allProducts.filter(p =>
                parseInt(p.status) >= 3 && parseInt(p.status) <= 5
            );
            console.log('Available products for Retailer:', availableProducts.length);
            setProducts(availableProducts);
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

    async function handleConfirmReceived(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        if (!contract || !selectedProduct) {
            setError('Vui lòng chọn sản phẩm');
            setLoading(false);
            return;
        }

        try {
            const method = contract.methods.confirmReceivedAtRetailer(
                parseInt(selectedProduct),
                retailerLocation || 'Cửa hàng bán lẻ'
            );
            await estimateGasWithRetry(method, accountAddress);

            setMessage('✅ Xác nhận nhập kho thành công!');
            await loadProducts(contract);

            // Tự động tạo QR sau khi xác nhận
            await generateQR(selectedProduct);
        } catch (err) {
            setError('❌ ' + parseBlockchainError(err));
        }
        setLoading(false);
    }

    async function handleConfirmSold(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        if (!contract || !selectedProduct) {
            setError('Vui lòng chọn sản phẩm');
            setLoading(false);
            return;
        }

        try {
            const method = contract.methods.confirmSold(
                parseInt(selectedProduct)
            );
            await estimateGasWithRetry(method, accountAddress);

            setMessage('✅ Xác nhận đã bán thành công!');
            await loadProducts(contract);
        } catch (err) {
            setError('❌ ' + parseBlockchainError(err));
        }
        setLoading(false);
    }

    async function generateQR(productId) {
        if (!productId) {
            setError('Vui lòng chọn sản phẩm để tạo QR.');
            return;
        }
        try {
            const contractInstance = contract;
            const productDetails = await contractInstance.methods.getProductDetails(parseInt(productId)).call();

            // URL truy xuất - khi quét QR sẽ mở link này, trang sẽ nhận productId từ query
            // Sử dụng window.location.origin để lấy URL động, fallback về localhost:3000
            const baseUrl = window.location.origin || 'http://localhost:3000';
            const traceUrl = `${baseUrl}/master/truy-xuat?productId=${productId}`;

            // Dữ liệu để hiển thị bên cạnh QR (tên SP, v.v.)
            const qrDataObj = {
                id: productDetails.productId,
                name: productDetails.productName,
                seedType: productDetails.seedType,
                status: productStatus ? productStatus[productDetails.status] : 'Unknown',
                location: productDetails.currentLocation,
                producer: productDetails.producerAddress,
                harvestDate: productDetails.harvestDate,
                contractAddress: contractAddress,
                verifyUrl: traceUrl
            };

            setQrData(qrDataObj);

            // QR Code mã hóa CHỈ URL để khi quét = mở trình duyệt đúng trang truy xuất + productId
            const qrUrl = await QRCode.toDataURL(traceUrl, {
                width: 200,
                margin: 2,
                color: {
                    dark: '#2e7d32',
                    light: '#ffffff'
                }
            });

            setQrCodeUrl(qrUrl);
            setMessage('✅ QR Code đã được tạo! Quét mã sẽ mở trang truy xuất nguồn gốc.');
        } catch (err) {
            setError('❌ ' + parseBlockchainError(err));
        }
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

    const downloadQR = () => {
        if (qrCodeUrl) {
            const link = document.createElement('a');
            link.href = qrCodeUrl;
            link.download = `qr-product-${selectedProduct}.png`;
            link.click();
        }
    };

    const printQR = () => {
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
      <html>
        <head>
          <title>In QR Code - Sản phẩm #${selectedProduct}</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 20px; }
            h2 { color: #2e7d32; }
            img { width: 200px; height: 200px; }
            .info { margin-top: 20px; }
          </style>
        </head>
        <body>
          <h2>Sản phẩm #${selectedProduct}</h2>
          <img src="${qrCodeUrl}" alt="QR Code" />
          <div class="info">
            <p><strong>Tên sản phẩm:</strong> ${qrData?.name}</p>
            <p><strong>Quét mã để xem nguồn gốc</strong></p>
          </div>
          <script>window.onload = function() { window.print(); window.close(); }</script>
        </body>
      </html>
    `);
        printWindow.document.close();
    };

    return ( <
            div className = "dashboard-container" >
            <
            h2 > 🏪Dashboard Nhà bán lẻ < /h2>

            {
                /* Form xác nhận nhập kho */
            } <
            div className = "form-container" >
            <
            h3 > Xác nhận nhập kho < /h3> <
            div className = "form-group" >
            <
            label > Chọn sản phẩm: < /label> <
            select value = {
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
                }(Hiện tại: {
                    getStatusName(p.status)
                }) <
                /option>
            ))
        } <
        /select> < /
        div >

        <
        form onSubmit = {
            handleConfirmReceived
        } >
        <
        div className = "form-group" >
        <
        label > Địa điểm cửa hàng / kho: < /label> <
    input type = "text"
    value = {
        retailerLocation
    }
    onChange = {
        (e) => setRetailerLocation(e.target.value)
    }
    placeholder = "Ví dụ: Siêu thị Big C, Quận 1, Tp.HCM"
    required /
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
            loading ? 'Đang xử lý...' : '✅ Xác nhận nhập kho'
        } <
        /button> < /
        div > <
        /form> < /
        div >

        {
            /* Form xác nhận đã bán */
        } <
        div className = "form-container"
    style = {
            {
                marginTop: '20px'
            }
        } >
        <
        h3 > Xác nhận đã bán < /h3> <
    form onSubmit = {
            handleConfirmSold
        } >
        <
        div className = "form-group" >
        <
        label > Chọn sản phẩm đã bán: < /label> <
    select value = {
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
        } <
        /option>
    ))
} <
/select> < /
div >

    <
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
        loading ? 'Đang xử lý...' : '💰 Xác nhận đã bán'
    } <
    /button> < /
    div > <
    /form> < /
    div >

    {
        /* Tạo QR Code */
    } <
    div className = "form-container"
style = {
        {
            marginTop: '20px'
        }
    } >
    <
    h3 > Tạo QR Code cho sản phẩm < /h3> <
div className = "form-group" >
    <
    label > Chọn sản phẩm để tạo QR: < /label> <
select value = {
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
    } <
    /option>
))
} <
/select> < /
div >

    <
    div className = "form-group" >
    <
    button type = "button"
onClick = {
    () => generateQR(selectedProduct)
}
style = {
    {
        backgroundColor: '#7b1fa2'
    }
}
disabled = {
        !selectedProduct
    } > 📱Tạo QR Code <
    /button> < /
    div >

    {
        message && < p className = "success-message" > {
            message
        } < /p>} {
        error && < p className = "error-message" > {
            error
        } < /p>}

        {
            /* Hiển thị QR Code */
        } {
            qrCodeUrl && ( <
                div className = "qr-container"
                style = {
                    {
                        marginTop: '20px'
                    }
                } >
                <
                h3 style = {
                    {
                        color: '#2e7d32'
                    }
                } > QR Code - Sản phẩm # {
                    selectedProduct
                } < /h3> <
                img src = {
                    qrCodeUrl
                }
                alt = "QR Code"
                style = {
                    {
                        maxWidth: '200px',
                        margin: '20px 0'
                    }
                }
                />

                {
                    qrData && ( <
                        div style = {
                            {
                                textAlign: 'left',
                                marginTop: '20px',
                                padding: '15px',
                                backgroundColor: '#f5f5f5',
                                borderRadius: '8px'
                            }
                        } >
                        <
                        p > < strong > Tên sản phẩm: < /strong> {qrData.name}</p >
                        <
                        p > < strong > Loại giống: < /strong> {qrData.seedType}</p >
                        <
                        p > < strong > Trạng thái: < /strong> {qrData.status}</p >
                        <
                        p > < strong > Vị trí hiện tại: < /strong> {qrData.location}</p >
                        <
                        p style = {
                            {
                                fontSize: '12px',
                                color: '#666',
                                marginTop: '10px'
                            }
                        } >
                        <
                        em > Người tiêu dùng có thể quét mã QR để xem hành trình sản phẩm từ trang trại đến cửa hàng. < /em> < /
                        p > <
                        /div>
                    )
                }

                <
                div style = {
                    {
                        marginTop: '20px'
                    }
                } >
                <
                button onClick = {
                    downloadQR
                }
                style = {
                    {
                        marginRight: '10px',
                        backgroundColor: '#1976d2'
                    }
                } > 💾Tải QR <
                /button> <
                button onClick = {
                    printQR
                }
                style = {
                    {
                        backgroundColor: '#388e3c'
                    }
                } > 🖨️In QR <
                /button> < /
                div > <
                /div>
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
        h3 > Sản phẩm có sẵn < /h3> {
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
            Không có sản phẩm nào sẵn sàng. <
            /p>
        )
    } <
    /div> < /
    div >
);
}

export default RetailerDashboard;