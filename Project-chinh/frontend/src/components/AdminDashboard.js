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

const contractAddress = contractAddr;

function AdminDashboard() {
    // eslint-disable-next-line no-unused-vars
    const [web3, setWeb3] = useState(null);
    const [contract, setContract] = useState(null);
    const [stats, setStats] = useState({
        totalProducts: 0,
        totalParticipants: 0,
        producers: 0,
        intermediaries: 0,
        retailers: 0,
        byStatus: {}
    });
    const [recentProducts, setRecentProducts] = useState([]);
    const [participants, setParticipants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('overview');
    const [blockchainStatus, setBlockchainStatus] = useState('checking');

    const {
        productStatus
    } = useContext(AccountContext);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {
        // eslint-disable-next-line react-hooks/exhaustive-deps
        initWeb3();
    }, []);

    async function initWeb3() {
        let web3Instance;

        if (window.ethereum) {
            try {
                web3Instance = new Web3(window.ethereum);
                console.log('AdminDashboard: Connected via MetaMask');
            } catch (mmErr) {
                console.log('MetaMask failed, using Ganache:', mmErr.message);
                web3Instance = new Web3(IPConnectGanache);
            }
        } else {
            web3Instance = new Web3(IPConnectGanache);
            console.log('AdminDashboard: Using Ganache (MetaMask not detected)');
        }

        setWeb3(web3Instance);

        if (contractAddress && contractAddress !== '0x0000000000000000000000000000000000000000') {
            try {
                const contractInstance = new web3Instance.eth.Contract(contractABI, contractAddress);
                setContract(contractInstance);
                await loadAllData(contractInstance);
                setBlockchainStatus('valid');
            } catch (err) {
                setError('Contract chưa được deploy.');
                setBlockchainStatus('error');
            }
        }
        setLoading(false);
    }

    async function loadAllData(contractInstance) {
        try {
            const [allProducts, allParticipants] = await Promise.all([
                contractInstance.methods.getAllProducts().call(),
                contractInstance.methods.getAllParticipants().call()
            ]);

            // Calculate stats
            let producers = 0,
                intermediaries = 0,
                retailers = 0;
            const byStatus = {};

            allParticipants.forEach(p => {
                if (p.role === '0') producers++;
                else if (p.role === '1') intermediaries++;
                else if (p.role === '2') retailers++;
            });

            allProducts.forEach(p => {
                const status = p.status.toString();
                byStatus[status] = (byStatus[status] || 0) + 1;
            });

            // Recent products (last 10)
            const recent = allProducts.slice(-10).reverse();

            setStats({
                totalProducts: allProducts.length,
                totalParticipants: allParticipants.length,
                producers,
                intermediaries,
                retailers,
                byStatus
            });
            setRecentProducts(recent);
            setParticipants(allParticipants);
        } catch (err) {
            console.error('Error loading data:', err);
            setError('Lỗi tải dữ liệu: ' + err.message);
        }
    }

    const refreshData = async () => {
        if (!contract) return;
        setLoading(true);
        setError('');
        await loadAllData(contract);
        setLoading(false);
    };

    const getStatusName = (status) => {
        if (!productStatus) return `Trạng thái ${status}`;
        return productStatus[status] || `Trạng thái ${status}`;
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

    const getRoleName = (role) => {
        const roles = {
            '0': 'Nông dân',
            '1': 'Vận chuyển/Kiểm định',
            '2': 'Nhà bán lẻ'
        };
        return roles[role] || 'Không xác định';
    };

    const getRoleColor = (role) => {
        const colors = {
            '0': '#4caf50',
            '1': '#2196f3',
            '2': '#ff9800'
        };
        return colors[role] || '#666';
    };

    const formatDate = (timestamp) => {
        return new Date(timestamp * 1000).toLocaleString('vi-VN');
    };

    if (loading) {
        return ( <
            div className = "dashboard-container" >
            <
            div style = {
                {
                    textAlign: 'center',
                    padding: '50px'
                }
            } >
            <
            div style = {
                {
                    fontSize: '48px',
                    marginBottom: '20px'
                }
            } > ⏳ < /div> <
            p > Đang tải dữ liệu... < /p> <
            /div> <
            /div>
        );
    }

    return ( <
        div className = "dashboard-container" >
        <
        div style = {
            {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
                flexWrap: 'wrap',
                gap: '15px'
            }
        } >
        <
        h2 style = {
            {
                margin: 0
            }
        } > 📊Dashboard Quản trị < /h2> <
        button onClick = {
            refreshData
        }
        style = {
            {
                padding: '10px 20px',
                backgroundColor: '#2e7d32',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold'
            }
        } >
        🔄Làm mới dữ liệu <
        /button> <
        /div>

        {
            error && < p className = "error-message" > {
                error
            } < /p>}

            {
                /* Blockchain Status Banner */ } <
            div style = {
                    {
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '12px 20px',
                        backgroundColor: blockchainStatus === 'valid' ? '#e8f5e9' : blockchainStatus === 'error' ? '#ffebee' : '#fff3e0',
                        borderRadius: '8px',
                        marginBottom: '20px'
                    }
                } >
                <
                span style = {
                    {
                        fontSize: '20px'
                    }
                } > {
                    blockchainStatus === 'valid' ? '🔐' : blockchainStatus === 'error' ? '❌' : '⏳'
                } <
                /span> <
                div >
                <
                div style = {
                    {
                        fontWeight: 'bold',
                        color: blockchainStatus === 'valid' ? '#2e7d32' : blockchainStatus === 'error' ? '#d32f2f' : '#e65100'
                    }
                } > {
                    blockchainStatus === 'valid' ? 'Blockchain hợp lệ' : blockchainStatus === 'error' ? 'Lỗi kết nối Blockchain' : 'Đang kiểm tra...'
                } <
                /div> <
                div style = {
                    {
                        fontSize: '12px',
                        color: '#666'
                    }
                } > {
                    blockchainStatus === 'valid' ?
                    'Tất cả dữ liệu được lưu trữ an toàn trên Blockchain' :
                        blockchainStatus === 'error' ?
                        'Vui lòng kiểm tra kết nối Ganache và contract' :
                        'Đang xác thực tính toàn vẹn...'
                } <
                /div> <
                /div> <
                /div>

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
                button
            onClick = {
                () => setActiveTab('overview')
            }
            style = {
                    {
                        padding: '10px 20px',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        backgroundColor: activeTab === 'overview' ? '#2e7d32' : '#e0e0e0',
                        color: activeTab === 'overview' ? 'white' : '#333',
                        transition: 'all 0.3s'
                    }
                } >
                📈Tổng quan <
                /button> <
                button
            onClick = {
                () => setActiveTab('products')
            }
            style = {
                    {
                        padding: '10px 20px',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        backgroundColor: activeTab === 'products' ? '#2e7d32' : '#e0e0e0',
                        color: activeTab === 'products' ? 'white' : '#333',
                        transition: 'all 0.3s'
                    }
                } >
                📦Sản phẩm gần đây <
                /button> <
                button
            onClick = {
                () => setActiveTab('participants')
            }
            style = {
                    {
                        padding: '10px 20px',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        backgroundColor: activeTab === 'participants' ? '#2e7d32' : '#e0e0e0',
                        color: activeTab === 'participants' ? 'white' : '#333',
                        transition: 'all 0.3s'
                    }
                } >
                👥Người tham gia <
                /button> <
                /div>

            {
                /* Tab: Tổng quan */ } {
                activeTab === 'overview' && ( <
                    > {
                        /* Stats Cards */ } <
                    div style = {
                        {
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                            gap: '20px',
                            marginBottom: '30px'
                        }
                    } >
                    <
                    div style = {
                        {
                            padding: '25px',
                            backgroundColor: 'white',
                            borderRadius: '12px',
                            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                            borderLeft: '5px solid #2e7d32',
                            textAlign: 'center'
                        }
                    } >
                    <
                    div style = {
                        {
                            fontSize: '36px',
                            marginBottom: '10px'
                        }
                    } > 📦 < /div> <
                    div style = {
                        {
                            fontSize: '32px',
                            fontWeight: 'bold',
                            color: '#2e7d32'
                        }
                    } > {
                        stats.totalProducts
                    } < /div> <
                    div style = {
                        {
                            color: '#666',
                            fontSize: '14px'
                        }
                    } > Tổng sản phẩm < /div> <
                    /div>

                    <
                    div style = {
                        {
                            padding: '25px',
                            backgroundColor: 'white',
                            borderRadius: '12px',
                            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                            borderLeft: '5px solid #4caf50',
                            textAlign: 'center'
                        }
                    } >
                    <
                    div style = {
                        {
                            fontSize: '36px',
                            marginBottom: '10px'
                        }
                    } > 👨‍🌾 < /div> <
                    div style = {
                        {
                            fontSize: '32px',
                            fontWeight: 'bold',
                            color: '#4caf50'
                        }
                    } > {
                        stats.producers
                    } < /div> <
                    div style = {
                        {
                            color: '#666',
                            fontSize: '14px'
                        }
                    } > Nông dân < /div> <
                    /div>

                    <
                    div style = {
                        {
                            padding: '25px',
                            backgroundColor: 'white',
                            borderRadius: '12px',
                            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                            borderLeft: '5px solid #2196f3',
                            textAlign: 'center'
                        }
                    } >
                    <
                    div style = {
                        {
                            fontSize: '36px',
                            marginBottom: '10px'
                        }
                    } > 🚚 < /div> <
                    div style = {
                        {
                            fontSize: '32px',
                            fontWeight: 'bold',
                            color: '#2196f3'
                        }
                    } > {
                        stats.intermediaries
                    } < /div> <
                    div style = {
                        {
                            color: '#666',
                            fontSize: '14px'
                        }
                    } > Vận chuyển < /div> <
                    /div>

                    <
                    div style = {
                        {
                            padding: '25px',
                            backgroundColor: 'white',
                            borderRadius: '12px',
                            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                            borderLeft: '5px solid #ff9800',
                            textAlign: 'center'
                        }
                    } >
                    <
                    div style = {
                        {
                            fontSize: '36px',
                            marginBottom: '10px'
                        }
                    } > 🏪 < /div> <
                    div style = {
                        {
                            fontSize: '32px',
                            fontWeight: 'bold',
                            color: '#ff9800'
                        }
                    } > {
                        stats.retailers
                    } < /div> <
                    div style = {
                        {
                            color: '#666',
                            fontSize: '14px'
                        }
                    } > Nhà bán lẻ < /div> <
                    /div> <
                    /div>

                    {
                        /* Status Chart */ } <
                    div className = "form-container" >
                    <
                    h3 > 📊Thống kê sản phẩm theo trạng thái < /h3>

                    <
                    div style = {
                        {
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                            gap: '15px',
                            marginTop: '20px'
                        }
                    } > {
                        [0, 1, 2, 3, 4, 5, 6].map(status => {
                            const count = stats.byStatus[status] || 0;
                            const maxCount = Math.max(...Object.values(stats.byStatus), 1);
                            const percentage = (count / maxCount) * 100;

                            return ( <
                                div key = {
                                    status
                                }
                                style = {
                                    {
                                        padding: '15px',
                                        backgroundColor: '#f5f5f5',
                                        borderRadius: '8px',
                                        borderLeft: `4px solid ${getStatusColor(status)}`
                                    }
                                } >
                                <
                                div style = {
                                    {
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        marginBottom: '8px'
                                    }
                                } >
                                <
                                span style = {
                                    {
                                        fontSize: '12px',
                                        color: '#666'
                                    }
                                } > {
                                    getStatusName(status)
                                } < /span> <
                                span style = {
                                    {
                                        fontWeight: 'bold',
                                        fontSize: '16px',
                                        color: getStatusColor(status)
                                    }
                                } > {
                                    count
                                } < /span> <
                                /div> <
                                div style = {
                                    {
                                        backgroundColor: '#e0e0e0',
                                        borderRadius: '5px',
                                        height: '8px',
                                        overflow: 'hidden'
                                    }
                                } >
                                <
                                div style = {
                                    {
                                        width: `${percentage}%`,
                                        height: '100%',
                                        backgroundColor: getStatusColor(status),
                                        borderRadius: '5px',
                                        transition: 'width 0.5s ease'
                                    }
                                }
                                /> <
                                /div> <
                                /div>
                            );
                        })
                    } <
                    /div> <
                    /div> <
                    />
                )
            }

            {
                /* Tab: Sản phẩm gần đây */ } {
                activeTab === 'products' && ( <
                    div className = "table-container" >
                    <
                    h3 > 📦Sản phẩm gần đây(10 sản phẩm mới nhất) < /h3>

                    {
                        recentProducts.length > 0 ? ( <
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
                            th > Vị trí < /th> <
                            th > Ngày tạo < /th> <
                            /tr> <
                            /thead> <
                            tbody > {
                                recentProducts.map(product => ( <
                                    tr key = {
                                        product.productId
                                    } >
                                    <
                                    td > # {
                                        product.productId
                                    } < /td> <
                                    td style = {
                                        {
                                            fontWeight: 'bold'
                                        }
                                    } > {
                                        product.productName
                                    } < /td> <
                                    td > {
                                        product.seedType
                                    } < /td> <
                                    td >
                                    <
                                    span style = {
                                        {
                                            padding: '4px 10px',
                                            backgroundColor: getStatusColor(product.status) + '20',
                                            color: getStatusColor(product.status),
                                            borderRadius: '12px',
                                            fontSize: '12px',
                                            fontWeight: 'bold'
                                        }
                                    } > {
                                        getStatusName(product.status)
                                    } <
                                    /span> <
                                    /td> <
                                    td > {
                                        product.currentLocation
                                    } < /td> <
                                    td style = {
                                        {
                                            fontSize: '12px'
                                        }
                                    } > {
                                        formatDate(product.createdAt)
                                    } < /td> <
                                    /tr>
                                ))
                            } <
                            /tbody> <
                            /table>
                        ) : ( <
                            div style = {
                                {
                                    padding: '40px',
                                    textAlign: 'center',
                                    color: '#666'
                                }
                            } >
                            <
                            div style = {
                                {
                                    fontSize: '48px',
                                    marginBottom: '15px'
                                }
                            } > 📦 < /div> <
                            p > Chưa có sản phẩm nào trong hệ thống. < /p> <
                            /div>
                        )
                    } <
                    /div>
                )
            }

            {
                /* Tab: Người tham gia */ } {
                activeTab === 'participants' && ( <
                    div className = "table-container" >
                    <
                    h3 > 👥Danh sách người tham gia({
                            stats.totalParticipants
                        }
                        người) < /h3>

                    {
                        participants.length > 0 ? ( <
                            table >
                            <
                            thead >
                            <
                            tr >
                            <
                            th > STT < /th> <
                            th > Tên < /th> <
                            th > Vai trò < /th> <
                            th > Vị trí < /th> <
                            th > Điện thoại < /th> <
                            th > Trạng thái < /th> <
                            /tr> <
                            /thead> <
                            tbody > {
                                participants.map((participant, index) => ( <
                                    tr key = {
                                        index
                                    } >
                                    <
                                    td > {
                                        index + 1
                                    } < /td> <
                                    td style = {
                                        {
                                            fontWeight: 'bold'
                                        }
                                    } > {
                                        participant.name
                                    } < /td> <
                                    td >
                                    <
                                    span style = {
                                        {
                                            padding: '4px 10px',
                                            backgroundColor: getRoleColor(participant.role) + '20',
                                            color: getRoleColor(participant.role),
                                            borderRadius: '12px',
                                            fontSize: '12px',
                                            fontWeight: 'bold'
                                        }
                                    } > {
                                        getRoleName(participant.role)
                                    } <
                                    /span> <
                                    /td> <
                                    td > {
                                        participant.location || '—'
                                    } < /td> <
                                    td > {
                                        participant.phone || '—'
                                    } < /td> <
                                    td >
                                    <
                                    span style = {
                                        {
                                            padding: '4px 10px',
                                            backgroundColor: participant.isActive ? '#e8f5e9' : '#ffebee',
                                            color: participant.isActive ? '#2e7d32' : '#d32f2f',
                                            borderRadius: '12px',
                                            fontSize: '12px'
                                        }
                                    } > {
                                        participant.isActive ? '✅ Hoạt động' : '❌ Không hoạt động'
                                    } <
                                    /span> <
                                    /td> <
                                    /tr>
                                ))
                            } <
                            /tbody> <
                            /table>
                        ) : ( <
                            div style = {
                                {
                                    padding: '40px',
                                    textAlign: 'center',
                                    color: '#666'
                                }
                            } >
                            <
                            div style = {
                                {
                                    fontSize: '48px',
                                    marginBottom: '15px'
                                }
                            } > 👥 < /div> <
                            p > Chưa có người tham gia nào đăng ký. < /p> <
                            /div>
                        )
                    } <
                    /div>
                )
            } <
            /div>
        );
    }

    export default AdminDashboard;