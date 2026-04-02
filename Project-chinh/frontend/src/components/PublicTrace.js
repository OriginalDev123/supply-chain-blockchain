import React, {
    useState,
    useEffect,
    useContext
} from 'react';
import {
    useSearchParams
} from 'react-router-dom';
import Web3 from 'web3';
import contractABI from '../config/SupplyChainABI';
import contractAddr from '../config/ContractAddress';
import IPConnectGanache from '../config/IPConnectGanache';
import {
    AccountContext
} from '../AccountContext';

const contractAddress = contractAddr;

function PublicTrace() {
    // eslint-disable-next-line no-unused-vars
    const [web3, setWeb3] = useState(null);
    // eslint-disable-next-line no-unused-vars
    const [contract, setContract] = useState(null);
    const [searchParams] = useSearchParams();

    const [productId, setProductId] = useState('');
    const [product, setProduct] = useState(null);
    const [journey, setJourney] = useState([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('journey');

    const {
        productStatus
    } = useContext(AccountContext);

    useEffect(() => {
        initWeb3();
    }, []);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {
        const urlProductId = searchParams.get('productId');
        if (contract && urlProductId) {
            setProductId(urlProductId);
            handleTrace(null, urlProductId);
        }
    }, [contract, searchParams]);

    async function initWeb3() {
        let web3Instance;

        if (window.ethereum) {
            try {
                web3Instance = new Web3(window.ethereum);
                console.log('PublicTrace: Connected via MetaMask');
            } catch (mmErr) {
                console.log('MetaMask failed, using Ganache:', mmErr.message);
                web3Instance = new Web3(IPConnectGanache);
            }
        } else {
            web3Instance = new Web3(IPConnectGanache);
            console.log('PublicTrace: Using Ganache (MetaMask not detected)');
        }

        setWeb3(web3Instance);

        if (contractAddress && contractAddress !== '0x0000000000000000000000000000000000000000') {
            try {
                const contractInstance = new web3Instance.eth.Contract(contractABI, contractAddress);
                setContract(contractInstance);
            } catch (err) {
                console.error('Contract error:', err);
            }
        }
    }

    async function handleTrace(e, overrideProductId = null) {
        if (e) e.preventDefault();
        setError('');
        setLoading(true);

        const idToTrace = (overrideProductId != null ? String(overrideProductId) : productId).trim();
        const idNum = parseInt(idToTrace, 10);

        if (!idToTrace || isNaN(idNum) || idNum < 1) {
            setError('Vui lòng nhập mã sản phẩm hợp lệ (số nguyên dương).');
            setLoading(false);
            return;
        }

        if (!contract) {
            setError('Đang kết nối blockchain, vui lòng đợi vài giây rồi thử lại.');
            setLoading(false);
            return;
        }

        try {
            const productDetails = await contract.methods.getProductDetails(idNum).call();
            setProduct(productDetails);

            const count = await contract.methods.getJourneyCount(idNum).call();
            const journeySteps = [];
            for (let i = 0; i < parseInt(count, 10); i++) {
                const step = await contract.methods.getJourneyStep(idNum, i).call();
                journeySteps.push({
                    productId: step.productId,
                    status: step.status,
                    location: step.location,
                    description: step.description,
                    timestamp: step.timestamp,
                    operator: step.operator
                });
            }
            setJourney(journeySteps);

        } catch (err) {
            setError('Không tìm thấy sản phẩm với ID: ' + idToTrace);
            setProduct(null);
            setJourney([]);
        }
        setLoading(false);
    }

    const getStatusName = (status) => {
        if (!productStatus) return '';
        return productStatus[status] || 'Unknown';
    };

    // eslint-disable-next-line no-unused-vars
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

    const getStatusColor = (status) => {
        const colorMap = {
            0: '#1565c0',
            1: '#e65100',
            2: '#7b1fa2',
            3: '#00838f',
            4: '#2e7d32',
            5: '#ff8f00',
            6: '#1b5e20'
        };
        return colorMap[status] || '#666';
    };

    const formatDate = (timestamp) => {
        return new Date(timestamp * 1000).toLocaleString('vi-VN');
    };

    const formatDateShort = (timestamp) => {
        return new Date(timestamp * 1000).toLocaleDateString('vi-VN');
    };

    const getJourneyTitle = (status) => {
        const statusMap = {
            0: 'Tạo lô hàng',
            1: 'Đang canh tác',
            2: 'Thu hoạch',
            3: 'Vận chuyển',
            4: 'Lưu trữ kho',
            5: 'Tại cửa hàng',
            6: 'Đã bán'
        };
        return statusMap[status] || 'Cập nhật';
    };

    const getJourneyIcon = (status) => {
        const iconMap = {
            0: '🌱',
            1: '🌿',
            2: '🌾',
            3: '🚚',
            4: '🏭',
            5: '🏪',
            6: '✅'
        };
        return iconMap[status] || '📌';
    };

    const getStatusProgress = (status) => {
        const progressMap = {
            0: 15,
            1: 30,
            2: 45,
            3: 60,
            4: 75,
            5: 90,
            6: 100
        };
        return progressMap[status] || 0;
    };

    const isTemperatureSafe = (temp) => {
        if (!temp || temp === '0') return null;
        const t = parseInt(temp);
        if (t >= 2 && t <= 8) return 'safe';
        if (t >= 0 && t <= 15) return 'warning';
        return 'danger';
    };

    return ( <
            div className = "dashboard-container" >
            <
            h2 > 🔍Truy xuất nguồn gốc sản phẩm < /h2> <
            p style = {
                {
                    color: '#666',
                    marginBottom: '20px'
                }
            } >
            Nhập mã sản phẩm để xem hành trình từ trang trại đến bàn ăn <
            /p>

            {
                /* Form tìm kiếm */
            } <
            div className = "form-container" >
            <
            form onSubmit = {
                handleTrace
            } >
            <
            div className = "form-group" >
            <
            label > Nhập mã sản phẩm(Product ID): < /label> <
            div style = {
                {
                    display: 'flex',
                    gap: '10px'
                }
            } >
            <
            input type = "number"
            value = {
                productId
            }
            onChange = {
                (e) => setProductId(e.target.value)
            }
            placeholder = "Ví dụ: 1, 2, 3..."
            style = {
                {
                    flex: 1
                }
            }
            required /
            >
            <
            button type = "submit"
            disabled = {
                loading || !contract
            } > {
                loading ? '⏳ Đang tìm...' : !contract ? '⏳ Đang kết nối...' : '🔍 Tra cứu'
            } <
            /button> < /
            div > <
            /div> < /
            form >

            {
                error && < p className = "error-message" > {
                    error
                } < /p>} < /
                div >

                {
                    /* Kết quả truy xuất */
                } {
                    product && ( <
                        >
                        {
                            /* Thông tin sản phẩm - Banner */
                        } <
                        div style = {
                            {
                                background: `linear-gradient(135deg, ${getStatusColor(product.status)} 0%, ${getStatusColor(product.status)}cc 100%)`,
                                color: 'white',
                                padding: '25px',
                                borderRadius: '12px',
                                marginBottom: '20px',
                                boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
                            }
                        } >
                        <
                        div style = {
                            {
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'flex-start',
                                flexWrap: 'wrap',
                                gap: '15px'
                            }
                        } >
                        <
                        div >
                        <
                        div style = {
                            {
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                marginBottom: '8px'
                            }
                        } >
                        <
                        span style = {
                            {
                                fontSize: '32px'
                            }
                        } > {
                            getJourneyIcon(product.status)
                        } < /span> <
                        div >
                        <
                        h3 style = {
                            {
                                margin: 0,
                                fontSize: '24px'
                            }
                        } > {
                            product.productName
                        } < /h3> <
                        p style = {
                            {
                                margin: '5px 0 0',
                                opacity: 0.9,
                                fontSize: '14px'
                            }
                        } >
                        Mã sản phẩm: # {
                            product.productId
                        } <
                        /p> < /
                        div > <
                        /div> <
                        div style = {
                            {
                                marginTop: '15px'
                            }
                        } >
                        <
                        span style = {
                            {
                                display: 'inline-block',
                                padding: '5px 15px',
                                backgroundColor: 'rgba(255,255,255,0.2)',
                                borderRadius: '20px',
                                fontSize: '13px',
                                fontWeight: 'bold'
                            }
                        } > {
                            getStatusName(product.status)
                        } <
                        /span> < /
                        div > <
                        /div>

                        {
                            /* Progress bar */
                        } <
                        div style = {
                            {
                                minWidth: '200px'
                            }
                        } >
                        <
                        p style = {
                            {
                                margin: '0 0 8px',
                                fontSize: '12px',
                                opacity: 0.9
                            }
                        } > Tiến trình: < /p> <
                        div style = {
                            {
                                backgroundColor: 'rgba(255,255,255,0.3)',
                                borderRadius: '10px',
                                height: '10px',
                                overflow: 'hidden'
                            }
                        } >
                        <
                        div style = {
                            {
                                width: `${getStatusProgress(product.status)}%`,
                                height: '100%',
                                backgroundColor: 'white',
                                borderRadius: '10px',
                                transition: 'width 0.5s ease'
                            }
                        }
                        /> < /
                        div > <
                        p style = {
                            {
                                margin: '5px 0 0',
                                fontSize: '11px',
                                textAlign: 'right',
                                opacity: 0.8
                            }
                        } > {
                            getStatusProgress(product.status)
                        } % hoàn thành <
                        /p> < /
                        div > <
                        /div> < /
                        div >

                        {
                            /* Tabs */
                        } <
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
                            () => setActiveTab('journey')
                        }
                        style = {
                            {
                                padding: '10px 20px',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontWeight: 'bold',
                                backgroundColor: activeTab === 'journey' ? '#2e7d32' : '#e0e0e0',
                                color: activeTab === 'journey' ? 'white' : '#333',
                                transition: 'all 0.3s'
                            }
                        } > 📍Hành trình <
                        /button> <
                        button onClick = {
                            () => setActiveTab('details')
                        }
                        style = {
                            {
                                padding: '10px 20px',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontWeight: 'bold',
                                backgroundColor: activeTab === 'details' ? '#2e7d32' : '#e0e0e0',
                                color: activeTab === 'details' ? 'white' : '#333',
                                transition: 'all 0.3s'
                            }
                        } > 📋Chi tiết <
                        /button> <
                        button onClick = {
                            () => setActiveTab('blockchain')
                        }
                        style = {
                            {
                                padding: '10px 20px',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontWeight: 'bold',
                                backgroundColor: activeTab === 'blockchain' ? '#2e7d32' : '#e0e0e0',
                                color: activeTab === 'blockchain' ? 'white' : '#333',
                                transition: 'all 0.3s'
                            }
                        } > ⛓️Blockchain <
                        /button> < /
                        div >

                        {
                            /* Tab: Hành trình */
                        } {
                            activeTab === 'journey' && ( <
                                div className = "form-container" >
                                <
                                h3 > 📍Hành trình sản phẩm < /h3> <
                                p style = {
                                    {
                                        color: '#666',
                                        marginBottom: '20px'
                                    }
                                } >
                                Xem toàn bộ quá trình từ trang trại đến cửa hàng <
                                /p>

                                <
                                div className = "timeline" > {
                                    journey && journey.length > 0 ? (
                                        journey.map((item, index) => ( <
                                            div key = {
                                                index
                                            }
                                            className = "timeline-item"
                                            style = {
                                                {
                                                    borderLeft: `4px solid ${getStatusColor(item.status)}`
                                                }
                                            } >
                                            <
                                            div style = {
                                                {
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'flex-start',
                                                    flexWrap: 'wrap',
                                                    gap: '10px'
                                                }
                                            } >
                                            <
                                            div >
                                            <
                                            div style = {
                                                {
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '8px',
                                                    backgroundColor: getStatusColor(item.status),
                                                    color: 'white',
                                                    padding: '5px 12px',
                                                    borderRadius: '20px',
                                                    fontSize: '13px',
                                                    fontWeight: 'bold',
                                                    marginBottom: '8px'
                                                }
                                            } >
                                            <
                                            span > {
                                                getJourneyIcon(item.status)
                                            } < /span> <
                                            span > {
                                                getJourneyTitle(item.status)
                                            } < /span> < /
                                            div > <
                                            div style = {
                                                {
                                                    fontWeight: 'bold',
                                                    color: '#333',
                                                    fontSize: '15px',
                                                    marginTop: '5px'
                                                }
                                            } > {
                                                item.description
                                            } <
                                            /div> < /
                                            div > <
                                            div style = {
                                                {
                                                    textAlign: 'right'
                                                }
                                            } >
                                            <
                                            div style = {
                                                {
                                                    fontSize: '12px',
                                                    color: '#757575'
                                                }
                                            } > {
                                                formatDate(item.timestamp)
                                            } <
                                            /div> < /
                                            div > <
                                            /div>

                                            <
                                            div style = {
                                                {
                                                    display: 'grid',
                                                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                                                    gap: '10px',
                                                    marginTop: '12px',
                                                    padding: '12px',
                                                    backgroundColor: '#f5f5f5',
                                                    borderRadius: '8px'
                                                }
                                            } >
                                            <
                                            div >
                                            <
                                            div style = {
                                                {
                                                    fontSize: '11px',
                                                    color: '#999',
                                                    marginBottom: '3px'
                                                }
                                            } > 📍Vị trí < /div> <
                                            div style = {
                                                {
                                                    fontSize: '13px',
                                                    fontWeight: 'bold',
                                                    color: '#333'
                                                }
                                            } > {
                                                item.location
                                            } < /div> < /
                                            div > <
                                            div >
                                            <
                                            div style = {
                                                {
                                                    fontSize: '11px',
                                                    color: '#999',
                                                    marginBottom: '3px'
                                                }
                                            } > 🌡️Nhiệt độ < /div> <
                                            div style = {
                                                {
                                                    fontSize: '13px',
                                                    fontWeight: 'bold'
                                                }
                                            } > {
                                                product.temperature && product.temperature !== '0' ?
                                                <
                                                span className = {
                                                    `temp-indicator ${isTemperatureSafe(product.temperature)}`
                                                } > {
                                                    product.temperature
                                                }°
                                                C <
                                                /span> : <
                                                span style = {
                                                    {
                                                        color: '#999'
                                                    }
                                                } > — < /span>
                                            } <
                                            /div> < /
                                            div > <
                                            div >
                                            <
                                            div style = {
                                                {
                                                    fontSize: '11px',
                                                    color: '#999',
                                                    marginBottom: '3px'
                                                }
                                            } > 💧Độ ẩm < /div> <
                                            div style = {
                                                {
                                                    fontSize: '13px',
                                                    fontWeight: 'bold',
                                                    color: '#333'
                                                }
                                            } > {
                                                product.humidity && product.humidity !== '0' ? `${product.humidity}%` : < span style = {
                                                        {
                                                            color: '#999'
                                                        }
                                                    } > — < /span>} < /
                                                    div > <
                                                    /div> <
                                                div >
                                                <
                                                div style = {
                                                    {
                                                        fontSize: '11px',
                                                        color: '#999',
                                                        marginBottom: '3px'
                                                    }
                                                } > 👤Người thực hiện < /div> <
                                                div style = {
                                                    {
                                                        fontSize: '12px',
                                                        color: '#666',
                                                        wordBreak: 'break-all'
                                                    }
                                                } > {
                                                    item.operator.substring(0, 10)
                                                }...{
                                                    item.operator.substring(38)
                                                } <
                                                /div> < /
                                                div > <
                                                /div>

                                                {
                                                    index < journey.length - 1 && ( <
                                                        div style = {
                                                            {
                                                                position: 'absolute',
                                                                left: '-17px',
                                                                top: '50%',
                                                                transform: 'translateY(-50%)',
                                                                width: '0',
                                                                height: '0',
                                                                borderTop: '8px solid transparent',
                                                                borderBottom: '8px solid transparent',
                                                                borderLeft: `8px solid ${getStatusColor(journey[index + 1]?.status || item.status)}`
                                                            }
                                                        }
                                                        />
                                                    )
                                                } <
                                                /div>
                                            ))): ( <
                                            p style = {
                                                {
                                                    color: '#666',
                                                    textAlign: 'center',
                                                    padding: '30px'
                                                }
                                            } >
                                            Chưa có dữ liệu hành trình <
                                            /p>
                                        )
                                    } <
                                    /div> < /
                                    div >
                                )
                            }

                            {
                                /* Tab: Chi tiết */
                            } {
                                activeTab === 'details' && ( <
                                    div className = "form-container" >
                                    <
                                    h3 > 📋Thông tin chi tiết sản phẩm < /h3>

                                    <
                                    div style = {
                                        {
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                                            gap: '20px',
                                            marginTop: '20px'
                                        }
                                    } >
                                    <
                                    div style = {
                                        {
                                            padding: '20px',
                                            backgroundColor: '#f5f5f5',
                                            borderRadius: '10px',
                                            borderLeft: '4px solid #2e7d32'
                                        }
                                    } >
                                    <
                                    h4 style = {
                                        {
                                            margin: '0 0 15px',
                                            color: '#2e7d32',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px'
                                        }
                                    } > 🌱Thông tin sản xuất <
                                    /h4> <
                                    div style = {
                                        {
                                            display: 'grid',
                                            gap: '10px'
                                        }
                                    } >
                                    <
                                    InfoRow label = "Tên sản phẩm"
                                    value = {
                                        product.productName
                                    }
                                    /> <
                                    InfoRow label = "Loại giống"
                                    value = {
                                        product.seedType
                                    }
                                    /> <
                                    InfoRow label = "Ngày thu hoạch"
                                    value = {
                                        product.harvestDate || 'Chưa xác định'
                                    }
                                    /> <
                                    InfoRow label = "Vị trí hiện tại"
                                    value = {
                                        product.currentLocation
                                    }
                                    /> < /
                                    div > <
                                    /div>

                                    <
                                    div style = {
                                        {
                                            padding: '20px',
                                            backgroundColor: '#f5f5f5',
                                            borderRadius: '10px',
                                            borderLeft: '4px solid #1565c0'
                                        }
                                    } >
                                    <
                                    h4 style = {
                                        {
                                            margin: '0 0 15px',
                                            color: '#1565c0',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px'
                                        }
                                    } > 🌡️Điều kiện bảo quản <
                                    /h4> <
                                    div style = {
                                        {
                                            display: 'grid',
                                            gap: '10px'
                                        }
                                    } >
                                    <
                                    InfoRow label = "Nhiệt độ"
                                    value = {
                                        product.temperature && product.temperature !== '0' ? `${product.temperature}°C` : '—'
                                    }
                                    highlight = {
                                        isTemperatureSafe(product.temperature)
                                    }
                                    /> <
                                    InfoRow label = "Độ ẩm"
                                    value = {
                                        product.humidity && product.humidity !== '0' ? `${product.humidity}%` : '—'
                                    }
                                    /> <
                                    InfoRow label = "Trạng thái hiện tại"
                                    value = {
                                        getStatusName(product.status)
                                    }
                                    /> <
                                    InfoRow label = "Ngày tạo"
                                    value = {
                                        formatDateShort(product.createdAt)
                                    }
                                    /> < /
                                    div > <
                                    /div>

                                    <
                                    div style = {
                                        {
                                            padding: '20px',
                                            backgroundColor: '#f5f5f5',
                                            borderRadius: '10px',
                                            borderLeft: '4px solid #7b1fa2'
                                        }
                                    } >
                                    <
                                    h4 style = {
                                        {
                                            margin: '0 0 15px',
                                            color: '#7b1fa2',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px'
                                        }
                                    } > 📝Nhật ký canh tác <
                                    /h4> <
                                    div style = {
                                        {
                                            padding: '12px',
                                            backgroundColor: 'white',
                                            borderRadius: '8px',
                                            fontSize: '13px',
                                            lineHeight: '1.6',
                                            color: '#333',
                                            maxHeight: '150px',
                                            overflowY: 'auto'
                                        }
                                    } > {
                                        product.farmingLog || 'Chưa có thông tin nhật ký canh tác'
                                    } <
                                    /div> < /
                                    div >

                                    {
                                        product.imageHash && product.imageHash !== 'https://ipfs.io/ipfs/' && ( <
                                            div style = {
                                                {
                                                    padding: '20px',
                                                    backgroundColor: '#f5f5f5',
                                                    borderRadius: '10px',
                                                    borderLeft: '4px solid #e65100'
                                                }
                                            } >
                                            <
                                            h4 style = {
                                                {
                                                    margin: '0 0 15px',
                                                    color: '#e65100',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '8px'
                                                }
                                            } > 🖼️Hình ảnh sản phẩm <
                                            /h4> <
                                            img src = {
                                                product.imageHash
                                            }
                                            alt = {
                                                product.productName
                                            }
                                            style = {
                                                {
                                                    width: '100%',
                                                    maxWidth: '250px',
                                                    borderRadius: '8px',
                                                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                                                }
                                            }
                                            onError = {
                                                (e) => e.target.style.display = 'none'
                                            }
                                            /> < /
                                            div >
                                        )
                                    } <
                                    /div> < /
                                    div >
                                )
                            }

                            {
                                /* Tab: Blockchain */
                            } {
                                activeTab === 'blockchain' && ( <
                                    div className = "form-container"
                                    style = {
                                        {
                                            backgroundColor: '#fafafa'
                                        }
                                    } >
                                    <
                                    h3 > ⛓️Thông tin Blockchain < /h3> <
                                    div style = {
                                        {
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '10px',
                                            padding: '15px',
                                            backgroundColor: '#e8f5e9',
                                            borderRadius: '8px',
                                            marginBottom: '20px'
                                        }
                                    } >
                                    <
                                    span style = {
                                        {
                                            fontSize: '24px'
                                        }
                                    } > 🔐 < /span> <
                                    div >
                                    <
                                    div style = {
                                        {
                                            fontWeight: 'bold',
                                            color: '#2e7d32'
                                        }
                                    } > Sản phẩm xác thực trên Blockchain < /div> <
                                    div style = {
                                        {
                                            fontSize: '12px',
                                            color: '#666'
                                        }
                                    } >
                                    Thông tin này được lưu trữ vĩnh viễn trên Blockchain, không ai có thể sửa đổi. <
                                    /div> < /
                                    div > <
                                    /div>

                                    <
                                    div style = {
                                        {
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                                            gap: '15px'
                                        }
                                    } >
                                    <
                                    div style = {
                                        {
                                            padding: '15px',
                                            backgroundColor: 'white',
                                            borderRadius: '8px',
                                            border: '1px solid #e0e0e0'
                                        }
                                    } >
                                    <
                                    div style = {
                                        {
                                            fontSize: '11px',
                                            color: '#999',
                                            marginBottom: '5px'
                                        }
                                    } > 📌Contract Address < /div> <
                                    div style = {
                                        {
                                            fontSize: '12px',
                                            wordBreak: 'break-all',
                                            color: '#333',
                                            fontFamily: 'monospace'
                                        }
                                    } > {
                                        contractAddress
                                    } <
                                    /div> < /
                                    div > <
                                    div style = {
                                        {
                                            padding: '15px',
                                            backgroundColor: 'white',
                                            borderRadius: '8px',
                                            border: '1px solid #e0e0e0'
                                        }
                                    } >
                                    <
                                    div style = {
                                        {
                                            fontSize: '11px',
                                            color: '#999',
                                            marginBottom: '5px'
                                        }
                                    } > 👤Producer Address < /div> <
                                    div style = {
                                        {
                                            fontSize: '12px',
                                            wordBreak: 'break-all',
                                            color: '#333',
                                            fontFamily: 'monospace'
                                        }
                                    } > {
                                        product.producerAddress
                                    } <
                                    /div> < /
                                    div > <
                                    div style = {
                                        {
                                            padding: '15px',
                                            backgroundColor: 'white',
                                            borderRadius: '8px',
                                            border: '1px solid #e0e0e0'
                                        }
                                    } >
                                    <
                                    div style = {
                                        {
                                            fontSize: '11px',
                                            color: '#999',
                                            marginBottom: '5px'
                                        }
                                    } > 🕐Ngày tạo < /div> <
                                    div style = {
                                        {
                                            fontSize: '13px',
                                            color: '#333'
                                        }
                                    } > {
                                        formatDate(product.createdAt)
                                    } < /div> < /
                                    div > <
                                    div style = {
                                        {
                                            padding: '15px',
                                            backgroundColor: 'white',
                                            borderRadius: '8px',
                                            border: '1px solid #e0e0e0'
                                        }
                                    } >
                                    <
                                    div style = {
                                        {
                                            fontSize: '11px',
                                            color: '#999',
                                            marginBottom: '5px'
                                        }
                                    } > 🔄Cập nhật lần cuối < /div> <
                                    div style = {
                                        {
                                            fontSize: '13px',
                                            color: '#333'
                                        }
                                    } > {
                                        formatDate(product.updatedAt)
                                    } < /div> < /
                                    div > <
                                    div style = {
                                        {
                                            padding: '15px',
                                            backgroundColor: 'white',
                                            borderRadius: '8px',
                                            border: '1px solid #e0e0e0'
                                        }
                                    } >
                                    <
                                    div style = {
                                        {
                                            fontSize: '11px',
                                            color: '#999',
                                            marginBottom: '5px'
                                        }
                                    } > 📊Số bước hành trình < /div> <
                                    div style = {
                                        {
                                            fontSize: '24px',
                                            fontWeight: 'bold',
                                            color: '#2e7d32'
                                        }
                                    } > {
                                        journey.length
                                    } < /div> < /
                                    div > <
                                    div style = {
                                        {
                                            padding: '15px',
                                            backgroundColor: 'white',
                                            borderRadius: '8px',
                                            border: '1px solid #e0e0e0'
                                        }
                                    } >
                                    <
                                    div style = {
                                        {
                                            fontSize: '11px',
                                            color: '#999',
                                            marginBottom: '5px'
                                        }
                                    } > 🔖Product ID < /div> <
                                    div style = {
                                        {
                                            fontSize: '24px',
                                            fontWeight: 'bold',
                                            color: '#1565c0'
                                        }
                                    } > # {
                                        product.productId
                                    } < /div> < /
                                    div > <
                                    /div> < /
                                    div >
                                )
                            } <
                            />
                        )
                    }

                    {
                        /* Hướng dẫn sử dụng */
                    } {
                        !product && !error && !loading && ( <
                            div className = "form-container"
                            style = {
                                {
                                    marginTop: '20px',
                                    backgroundColor: '#fff3e0'
                                }
                            } >
                            <
                            h3 > 📖Hướng dẫn tra cứu < /h3> <
                            ol style = {
                                {
                                    paddingLeft: '20px',
                                    lineHeight: '2'
                                }
                            } >
                            <
                            li > Nhập mã sản phẩm vào ô tìm kiếm(mã được in trên sản phẩm hoặc QR code) < /li> <
                            li > Nhấn nút "Tra cứu"
                            để xem thông tin < /li> <
                            li > Xem chi tiết hành trình sản phẩm từ trang trại đến cửa hàng < /li> <
                            li > Chuyển tab để xem thông tin chi tiết hoặc dữ liệu blockchain < /li> <
                            li > Kiểm tra thông tin "Sản phẩm xác thực"
                            để đảm bảo tính minh bạch < /li> < /
                            ol > <
                            p style = {
                                {
                                    marginTop: '15px',
                                    color: '#666',
                                    fontSize: '12px',
                                    padding: '12px',
                                    backgroundColor: '#fff8e1',
                                    borderRadius: '8px'
                                }
                            } >
                            <
                            strong > 💡Lưu ý: < /strong> Hệ thống sử dụng Blockchain để lưu trữ thông tin, đảm bảo dữ liệu không thể bị sửa đổi sau khi được ghi nhận. < /
                            p > <
                            /div>
                        )
                    } <
                    /div>
                );
            }

            function InfoRow({
                label,
                value,
                highlight
            }) {
                const getHighlightStyle = () => {
                    if (highlight === 'safe') return {
                        color: '#2e7d32',
                        fontWeight: 'bold'
                    };
                    if (highlight === 'warning') return {
                        color: '#e65100',
                        fontWeight: 'bold'
                    };
                    if (highlight === 'danger') return {
                        color: '#d32f2f',
                        fontWeight: 'bold'
                    };
                    return {
                        color: '#333'
                    };
                };

                return ( <
                    div >
                    <
                    div style = {
                        {
                            fontSize: '11px',
                            color: '#999',
                            marginBottom: '2px'
                        }
                    } > {
                        label
                    } < /div> <
                    div style = {
                        {
                            fontSize: '14px',
                            ...getHighlightStyle()
                        }
                    } > {
                        value || '—'
                    } < /div> < /
                    div >
                );
            }

            export default PublicTrace;