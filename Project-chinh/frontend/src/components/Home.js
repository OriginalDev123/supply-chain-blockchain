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

function Home() {
    // eslint-disable-next-line no-unused-vars
    const [web3, setWeb3] = useState(null);
    // eslint-disable-next-line no-unused-vars
    const [contract, setContract] = useState(null);
    const [stats, setStats] = useState({
        totalProducts: 0,
        producers: 0,
        intermediaries: 0,
        retailers: 0
    });
    const [recentProducts, setRecentProducts] = useState([]);

    const {
        currentAccount,
        productStatus
    } = useContext(AccountContext);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {
        // eslint-disable-next-line react-hooks/exhaustive-deps
        initWeb3();
    }, []);

    async function initWeb3() {
        let web3Instance;

        // Ưu tiên 1: Dùng MetaMask nếu đã cài đặt
        if (window.ethereum) {
            try {
                web3Instance = new Web3(window.ethereum);
                console.log('Home: Connected via MetaMask');
            } catch (mmErr) {
                console.log('MetaMask failed, using Ganache:', mmErr.message);
                web3Instance = new Web3(IPConnectGanache);
            }
        } else {
            web3Instance = new Web3(IPConnectGanache);
            console.log('Home: Using Ganache (MetaMask not detected)');
        }

        setWeb3(web3Instance);

        if (contractAddress && contractAddress !== '0x0000000000000000000000000000000000000000') {
            try {
                const contractInstance = new web3Instance.eth.Contract(contractABI, contractAddress);
                setContract(contractInstance);
                await loadStats(contractInstance);
            } catch (err) {
                console.error('Contract not deployed or connection error:', err);
            }
        }
    }

    async function loadStats(contractInstance) {
        try {
            const products = await contractInstance.methods.getAllProducts().call();
            const participants = await contractInstance.methods.getAllParticipants().call();

            let producers = 0,
                intermediaries = 0,
                retailers = 0;
            participants.forEach(p => {
                if (p.role === '0') producers++;
                else if (p.role === '1') intermediaries++;
                else if (p.role === '2') retailers++;
            });

            setStats({
                totalProducts: products.length,
                producers,
                intermediaries,
                retailers
            });

            // Lấy 5 sản phẩm gần nhất
            const recent = products.slice(-5).reverse();
            setRecentProducts(recent);
        } catch (err) {
            console.error('Error loading stats:', err);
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

    return ( <
            div className = "dashboard-container" >
            <
            h2 > Trang chủ < /h2>

            <
            div style = {
                {
                    marginBottom: '20px',
                    padding: '15px',
                    backgroundColor: '#e8f5e9',
                    borderRadius: '8px'
                }
            } >
            <
            h3 style = {
                {
                    marginBottom: '10px'
                }
            } > Chào mừng, {
                currentAccount?.name || 'Guest'
            }! < /h3> <
            p style = {
                {
                    color: '#666'
                }
            } >
            Vai trò: < strong > {
                currentAccount?.role || 'Chưa đăng nhập'
            } < /strong> < /
            p > <
            /div>

            {
                /* Thống kê */
            } <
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
                statCardStyle
            } >
            <
            div style = {
                {
                    fontSize: '32px',
                    marginBottom: '10px'
                }
            } > 📦 < /div> <
            div style = {
                {
                    fontSize: '24px',
                    fontWeight: 'bold'
                }
            } > {
                stats.totalProducts
            } < /div> <
            div style = {
                {
                    color: '#666'
                }
            } > Tổng sản phẩm < /div> < /
            div > <
            div style = {
                statCardStyle
            } >
            <
            div style = {
                {
                    fontSize: '32px',
                    marginBottom: '10px'
                }
            } > 👨‍🌾 < /div> <
            div style = {
                {
                    fontSize: '24px',
                    fontWeight: 'bold'
                }
            } > {
                stats.producers
            } < /div> <
            div style = {
                {
                    color: '#666'
                }
            } > Nông dân < /div> < /
            div > <
            div style = {
                statCardStyle
            } >
            <
            div style = {
                {
                    fontSize: '32px',
                    marginBottom: '10px'
                }
            } > 🚚 < /div> <
            div style = {
                {
                    fontSize: '24px',
                    fontWeight: 'bold'
                }
            } > {
                stats.intermediaries
            } < /div> <
            div style = {
                {
                    color: '#666'
                }
            } > Vận chuyển < /div> < /
            div > <
            div style = {
                statCardStyle
            } >
            <
            div style = {
                {
                    fontSize: '32px',
                    marginBottom: '10px'
                }
            } > 🏪 < /div> <
            div style = {
                {
                    fontSize: '24px',
                    fontWeight: 'bold'
                }
            } > {
                stats.retailers
            } < /div> <
            div style = {
                {
                    color: '#666'
                }
            } > Nhà bán lẻ < /div> < /
            div > <
            /div>

            {
                /* Sản phẩm gần đây */
            } <
            div className = "table-container" >
            <
            h3 > Sản phẩm gần đây < /h3> {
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
                th > Vị trí hiện tại < /th> < /
                tr > <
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
                Chưa có sản phẩm nào.Hãy tạo sản phẩm đầu tiên!
                <
                /p>
            )
        } <
        /div>

    {
        /* Hướng dẫn */
    } <
    div style = {
            {
                marginTop: '30px',
                padding: '20px',
                backgroundColor: '#f5f5f5',
                borderRadius: '8px'
            }
        } >
        <
        h3 > Hướng dẫn sử dụng < /h3> <
    div style = {
            {
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '15px',
                marginTop: '15px'
            }
        } >
        <
        div style = {
            guideCardStyle
        } >
        <
        div style = {
            {
                fontSize: '24px',
                marginBottom: '10px'
            }
        } > 👨‍🌾 < /div> <
    strong > Nông dân < /strong> <
    p style = {
            {
                fontSize: '12px',
                color: '#666',
                marginTop: '5px'
            }
        } >
        Tạo lô hàng mới, cập nhật nhật ký canh tác, xác nhận thu hoạch <
        /p> < /
        div > <
        div style = {
            guideCardStyle
        } >
        <
        div style = {
            {
                fontSize: '24px',
                marginBottom: '10px'
            }
        } > 🚚 < /div> <
    strong > Vận chuyển / Kiểm định < /strong> <
    p style = {
            {
                fontSize: '12px',
                color: '#666',
                marginTop: '5px'
            }
        } >
        Cập nhật trạng thái vận chuyển, điều kiện bảo quản <
        /p> < /
        div > <
        div style = {
            guideCardStyle
        } >
        <
        div style = {
            {
                fontSize: '24px',
                marginBottom: '10px'
            }
        } > 🏪 < /div> <
    strong > Nhà bán lẻ < /strong> <
    p style = {
            {
                fontSize: '12px',
                color: '#666',
                marginTop: '5px'
            }
        } >
        Xác nhận nhập kho, tạo mã QR để người dùng tra cứu <
        /p> < /
        div > <
        div style = {
            guideCardStyle
        } >
        <
        div style = {
            {
                fontSize: '24px',
                marginBottom: '10px'
            }
        } > 🔍 < /div> <
    strong > Người tiêu dùng < /strong> <
    p style = {
            {
                fontSize: '12px',
                color: '#666',
                marginTop: '5px'
            }
        } >
        Tra cứu công khai, xem hành trình sản phẩm từ trang trại đến bàn ăn <
        /p> < /
        div > <
        /div> < /
        div > <
        /div>
);
}

const statCardStyle = {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '10px',
    textAlign: 'center',
    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.1)'
};

const guideCardStyle = {
    backgroundColor: 'white',
    padding: '15px',
    borderRadius: '8px',
    textAlign: 'center'
};

export default Home;