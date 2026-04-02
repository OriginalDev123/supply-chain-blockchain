/* eslint-disable */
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
    parseBlockchainError
} from '../utils/blockchainErrors';
import {
    estimateGasWithRetry
} from '../utils/web3Helpers';

const contractAddress = contractAddr;

function IntermediaryDashboard() {
    // eslint-disable-next-line no-unused-vars
    const [web3, setWeb3] = useState(null);
    // eslint-disable-next-line no-unused-vars
    const [contract, setContract] = useState(null);
    const [products, setProducts] = useState([]);

    const [selectedProduct, setSelectedProduct] = useState('');
    const [newStatus, setNewStatus] = useState('3');
    const [location, setLocation] = useState('');
    const [temperature, setTemperature] = useState('');
    const [humidity, setHumidity] = useState('');

    const [selectedProduct2, setSelectedProduct2] = useState('');
    const [newTemp, setNewTemp] = useState('');
    const [newHumidity, setNewHumidity] = useState('');

    const [selectedProduct3, setSelectedProduct3] = useState('');
    const [certificationType, setCertificationType] = useState('1');
    const [testResults, setTestResults] = useState('');
    const [passed, setPassed] = useState(true);
    const [inspector, setInspector] = useState('');
    const [inspectionDate, setInspectionDate] = useState('');

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('transport');

    const {
        currentAccount,
        productStatus
    } = useContext(AccountContext);
    const accountAddress = currentAccount ? currentAccount.address : '';

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {
        initWeb3();
    }, []);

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
                console.log('IntermediaryDashboard: Connected via MetaMask');
            } catch (mmErr) {
                console.log('MetaMask failed, using Ganache:', mmErr.message);
                web3Instance = new Web3(IPConnectGanache);
            }
        } else {
            web3Instance = new Web3(IPConnectGanache);
            console.log('IntermediaryDashboard: Using Ganache (MetaMask not detected)');
        }

        setWeb3(web3Instance);

        if (contractAddress && contractAddress !== '0x0000000000000000000000000000000000000000') {
            try {
                const contractInstance = new web3Instance.eth.Contract(contractABI, contractAddress);
                setContract(contractInstance);
                await loadProducts(contractInstance);
            } catch (err) {
                setError('Khong the ket noi contract. Vui long kiem tra Ganache va deploy.');
            }
        }
    }

    async function loadProducts(contractInstance) {
        try {
            const allProducts = await contractInstance.methods.getAllProducts().call();
            const availableProducts = allProducts.filter(p =>
                parseInt(p.status) >= 2 && parseInt(p.status) <= 4
            );
            setProducts(availableProducts);
        } catch (err) {
            console.error('Error loading products:', err);
        }
    }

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

    async function handleUpdateStatus(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        if (!contract || !selectedProduct) {
            setError('Vui long chon san pham');
            setLoading(false);
            return;
        }

        try {
            const statusNum = parseInt(newStatus);
            const tempNum = temperature ? parseInt(temperature) : 0;
            const humNum = humidity ? parseInt(humidity) : 0;

            const method = contract.methods.updateProductStatus(
                parseInt(selectedProduct),
                statusNum,
                location,
                tempNum,
                humNum
            );
            await estimateGasWithRetry(method, accountAddress);

            setMessage('Cap nhat trang thai van chuyen thanh cong!');
            setLocation('');
            setTemperature('');
            setHumidity('');
            await loadProducts(contract);
        } catch (err) {
            setError('Loi cap nhat: ' + parseBlockchainError(err));
        }
        setLoading(false);
    }

    async function handleUpdateConditions(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        if (!contract || !selectedProduct2) {
            setError('Vui long chon san pham');
            setLoading(false);
            return;
        }

        try {
            const tempNum = parseInt(newTemp);
            const humNum = parseInt(newHumidity);

            const method = contract.methods.updateStorageConditions(
                parseInt(selectedProduct2),
                tempNum,
                humNum
            );
            await estimateGasWithRetry(method, accountAddress);

            setMessage('Cap nhat dieu kien bao quan thanh cong!');
            setNewTemp('');
            setNewHumidity('');
        } catch (err) {
            setError('Loi cap nhat: ' + parseBlockchainError(err));
        }
        setLoading(false);
    }

    async function handleAddQualityCertification(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        if (!contract || !selectedProduct3) {
            setError('Vui long chon san pham');
            setLoading(false);
            return;
        }

        try {
            const method = contract.methods.addQualityCertification(
                parseInt(selectedProduct3),
                parseInt(certificationType),
                testResults,
                passed,
                inspector || 'Trung tam kiem dinh',
                inspectionDate || new Date().toLocaleDateString('vi-VN')
            );
            await estimateGasWithRetry(method, accountAddress);

            setMessage('Ghi nhan kiem dinh chat luong thanh cong!');
            setTestResults('');
            setInspector('');
            setInspectionDate('');
            await loadProducts(contract);
        } catch (err) {
            setError('Loi kiem dinh: ' + parseBlockchainError(err));
            console.error(err);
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

    const selectedProductInfo = products.find(p => p.productId.toString() === selectedProduct);

    return ( <
        div className = "dashboard-container" >
        <
        h2 > Dashboard Van chuyen / Kiem dinh < /h2>

        <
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
            () => setActiveTab('transport')
        }
        style = {
            {
                padding: '10px 20px',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                backgroundColor: activeTab === 'transport' ? '#2196f3' : '#e0e0e0',
                color: activeTab === 'transport' ? 'white' : '#333'
            }
        } >
        Van chuyen <
        /button> <
        button onClick = {
            () => setActiveTab('storage')
        }
        style = {
            {
                padding: '10px 20px',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                backgroundColor: activeTab === 'storage' ? '#2196f3' : '#e0e0e0',
                color: activeTab === 'storage' ? 'white' : '#333'
            }
        } >
        Dieu kien kho <
        /button> <
        button onClick = {
            () => setActiveTab('quality')
        }
        style = {
            {
                padding: '10px 20px',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                backgroundColor: activeTab === 'quality' ? '#2196f3' : '#e0e0e0',
                color: activeTab === 'quality' ? 'white' : '#333'
            }
        } >
        Kiem dinh chat luong <
        /button> < /
        div >

        {
            activeTab === 'transport' && ( <
                div className = "form-container" >
                <
                h3 > Cap nhat trang thai van chuyen < /h3> <
                div className = "form-group" >
                <
                label > Chon san pham: < /label> <
                select value = {
                    selectedProduct
                }
                onChange = {
                    (e) => setSelectedProduct(e.target.value)
                } >
                <
                option value = "" > --Chon san pham-- < /option> {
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
                    }(Hien tai: {
                        getStatusName(p.status)
                    }) <
                    /option>
                ))
            } <
            /select> < /
            div >

            {
                selectedProductInfo && ( <
                    div style = {
                        {
                            padding: '15px',
                            backgroundColor: '#e3f2fd',
                            borderRadius: '5px',
                            marginBottom: '15px'
                        }
                    } >
                    <
                    strong > Thong tin san pham: < /strong> <
                    p > Ten: {
                        selectedProductInfo.productName
                    } < /p> <
                    p > Vi tri hien tai: {
                        selectedProductInfo.currentLocation
                    } < /p> {
                    parseInt(selectedProductInfo.temperature) !== 0 && ( <
                        p > Nhiet do :{
                            selectedProductInfo.temperature
                        }
                        C |
                        Do am: {
                            selectedProductInfo.humidity
                        } % < /p>
                    )
                } <
                /div>
            )
        }

        <
        form onSubmit = {
            handleUpdateStatus
        } >
        <
        div className = "form-group" >
        <
        label > Trang thai moi: < /label> <
        select value = {
            newStatus
        }
        onChange = {
            (e) => setNewStatus(e.target.value)
        } >
        <
        option value = "3" > Dang van chuyen(InTransit) < /option> <
        option value = "4" > Trong kho(AtWarehouse) < /option> < /
        select > <
        /div>

        <
        div className = "form-group" >
        <
        label > Dia diem / Vi tri: < /label> <
        input type = "text"
        value = {
            location
        }
        onChange = {
            (e) => setLocation(e.target.value)
        }
        placeholder = "Vi du: Kho hang Binh Thanh, Tp.HCM"
        required /
        >
        <
        /div>

        <
        div style = {
            {
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '15px'
            }
        } >
        <
        div className = "form-group" >
        <
        label > Nhiet do(C): < /label> <
        input type = "number"
        value = {
            temperature
        }
        onChange = {
            (e) => setTemperature(e.target.value)
        }
        placeholder = "Vi du: 25" /
        >
        <
        /div> <
        div className = "form-group" >
        <
        label > Do am( % ): < /label> <
        input type = "number"
        value = {
            humidity
        }
        onChange = {
            (e) => setHumidity(e.target.value)
        }
        placeholder = "Vi du: 70" /
        >
        <
        /div> < /
        div >

        <
        div className = "form-group" >
        <
        button type = "submit"
        disabled = {
            loading
        } > {
            loading ? 'Dang xu ly...' : 'Cap nhat van chuyen'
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
        )
    }

    {
        activeTab === 'storage' && ( <
            div className = "form-container" >
            <
            h3 > Cap nhat dieu kien bao quan < /h3> <
            div className = "form-group" >
            <
            label > Chon san pham: < /label> <
            select value = {
                selectedProduct2
            }
            onChange = {
                (e) => setSelectedProduct2(e.target.value)
            } >
            <
            option value = "" > --Chon san pham-- < /option> {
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
        form onSubmit = {
            handleUpdateConditions
        } >
        <
        div style = {
            {
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '15px'
            }
        } >
        <
        div className = "form-group" >
        <
        label > Nhiet do moi(C): < /label> <
        input
        type = "number"
        value = {
            newTemp
        }
        onChange = {
            (e) => setNewTemp(e.target.value)
        }
        placeholder = "Vi du: 20"
        required /
        >
        <
        /div> <
        div className = "form-group" >
        <
        label > Do am moi( % ): < /label> <
        input type = "number"
        value = {
            newHumidity
        }
        onChange = {
            (e) => setNewHumidity(e.target.value)
        }
        placeholder = "Vi du: 65"
        required /
        >
        <
        /div> < /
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
                backgroundColor: '#0288d1'
            }
        } > {
            loading ? 'Dang xu ly...' : 'Cap nhat dieu kien kho'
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
        )
    }

    {
        activeTab === 'quality' && ( <
                div className = "form-container" >
                <
                h3 > Kiem dinh chat luong san pham < /h3> <
                p style = {
                    {
                        color: '#666',
                        marginBottom: '20px'
                    }
                } >
                Ghi nhan thong tin kiem dinh chat luong va chung nhan cho san pham <
                /p> <
                div className = "form-group" >
                <
                label > Chon san pham: < /label> <
                select value = {
                    selectedProduct3
                }
                onChange = {
                    (e) => setSelectedProduct3(e.target.value)
                } >
                <
                option value = "" > --Chon san pham-- < /option> {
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
                    }(Hien tai: {
                        getStatusName(p.status)
                    }) <
                    /option>
                ))
            } <
            /select> < /
            div >

            <
            form onSubmit = {
                handleAddQualityCertification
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
            label > Loai chung nhan: < /label> <
        select value = {
            certificationType
        }
        onChange = {
                (e) => setCertificationType(e.target.value)
            } >
            <
            option value = "1" > VietGAP < /option> <
        option value = "2" > GlobalGAP < /option> <
        option value = "3" > Organic(Huu co) < /option> <
        option value = "4" > ISO 22000 < /option> <
        option value = "5" > HACCP < /option> < /
            select > <
            /div>

            <
            div className = "form-group" >
            <
            label > Ngay kiem dinh: < /label> <
        input type = "text"
        value = {
            inspectionDate
        }
        onChange = {
            (e) => setInspectionDate(e.target.value)
        }
        placeholder = "Vi du: 15/12/2024" /
            >
            <
            /div>

            <
            div className = "form-group" >
            <
            label > Nguoi kiem dinh: < /label> <
        input type = "text"
        value = {
            inspector
        }
        onChange = {
            (e) => setInspector(e.target.value)
        }
        placeholder = "Vi du: Trung tam Kiem dinh ABC" /
            >
            <
            /div> < /
            div >

            <
            div className = "form-group" >
            <
            label > Ket qua kiem dinh: < /label> <
        textarea value = {
            testResults
        }
        onChange = {
            (e) => setTestResults(e.target.value)
        }
        placeholder = "Vi du: Dat tieu chuan an toan thuc pham. Khong phat hien ton du thuoc BVTV."
        rows = "3"
        required /
            >
            <
            /div>

            <
            div className = "form-group" >
            <
            label >
            <
            input type = "checkbox"
        checked = {
            passed
        }
        onChange = {
            (e) => setPassed(e.target.checked)
        }
        style = {
            {
                marginRight: '10px'
            }
        }
        />
        San pham dat tieu chuan <
            /label> < /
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
                    backgroundColor: '#2e7d32'
                }
            } > {
                loading ? 'Dang xu ly...' : 'Ghi nhan kiem dinh'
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
            )
    }

    {
        activeTab !== 'quality' && ( <
                div className = "table-container"
                style = {
                    {
                        marginTop: '20px'
                    }
                } >
                <
                h3 > San pham san sang van chuyen < /h3> {
                products.length > 0 ? ( <
                    table >
                    <
                    thead >
                    <
                    tr >
                    <
                    th > ID < /th> <
                    th > Ten san pham < /th> <
                    th > Ngay thu hoach < /th> <
                    th > Trang thai < /th> <
                    th > Nhiet do </th> <
                    th > Do am < /th> <
                    th > Vi tri < /th> < /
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
                                product.harvestDate || 'Chua xac dinh'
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
                                product.temperature || 0
                            }
                            C < /td> <
                            td > {
                                product.humidity || 0
                            } % < /td> <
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
                    Khong co san pham nao san sang van chuyen. <
                    /p>
                )
            } <
            /div>
    )
} <
/div>
);
}

export default IntermediaryDashboard;