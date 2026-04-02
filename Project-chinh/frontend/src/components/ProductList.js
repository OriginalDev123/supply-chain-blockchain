import React, {
    useState,
    useEffect,
    useContext
} from 'react';
import {
    useNavigate
} from 'react-router-dom';
import Web3 from 'web3';
import contractABI from '../config/SupplyChainABI';
import contractAddr from '../config/ContractAddress';
import IPConnectGanache from '../config/IPConnectGanache';
import {
    AccountContext
} from '../AccountContext';

const contractAddress = contractAddr;

function ProductList() {
    // eslint-disable-next-line no-unused-vars
    const [web3, setWeb3] = useState(null);
    // eslint-disable-next-line no-unused-vars
    const [contract, setContract] = useState(null);
    const [products, setProducts] = useState([]);
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const {
        productStatus
    } = useContext(AccountContext);
    const navigate = useNavigate();

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {
        initWeb3();
    }, []);

    async function initWeb3() {
        let web3Instance;

        if (window.ethereum) {
            try {
                web3Instance = new Web3(window.ethereum);
                console.log('ProductList: Connected via MetaMask');
            } catch (mmErr) {
                console.log('MetaMask failed, using Ganache:', mmErr.message);
                web3Instance = new Web3(IPConnectGanache);
            }
        } else {
            web3Instance = new Web3(IPConnectGanache);
            console.log('ProductList: Using Ganache (MetaMask not detected)');
        }

        setWeb3(web3Instance);

        if (contractAddress && contractAddress !== '0x0000000000000000000000000000000000000000') {
            try {
                const contractInstance = new web3Instance.eth.Contract(contractABI, contractAddress);
                setContract(contractInstance);
                await loadProducts(contractInstance);
            } catch (err) {
                setError('Contract chua duoc deploy.');
            }
        }
        setLoading(false);
    }

    async function loadProducts(contractInstance) {
        try {
            const allProducts = await contractInstance.methods.getAllProducts().call();
            setProducts(allProducts);
        } catch (err) {
            console.error('Error loading products:', err);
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

    const filteredProducts = products.filter(p => {
        if (filter === 'all') return true;
        return p.status.toString() === filter;
    });

    const viewDetails = (productId) => {
        navigate(`/master/truy-xuat?productId=${productId}`);
    };

    if (loading) {
        return <div className = "dashboard-container" > < p > Đang tải... < /p></div > ;
    }

    return ( <
        div className = "dashboard-container" >
        <
        h2 > 📋Danh sách sản phẩm < /h2>

        {
            /* Bộ lọc */
        } <
        div className = "form-container" >
        <
        div className = "form-group" >
        <
        label > Lọc theo trạng thái: < /label> <
        select value = {
            filter
        }
        onChange = {
            (e) => setFilter(e.target.value)
        } >
        <
        option value = "all" > Tất cả < /option> <
        option value = "0" > Tạo mới < /option> <
        option value = "1" > Đang canh tác < /option> <
        option value = "2" > Đã thu hoạch < /option> <
        option value = "3" > Đang vận chuyển < /option> <
        option value = "4" > Trong kho < /option> <
        option value = "5" > Tại nhà bán lẻ < /option> <
        option value = "6" > Đã bán < /option> < /
        select > <
        /div> < /
        div >

        {
            /* Danh sách sản phẩm */
        } <
        div className = "table-container" > {
            filteredProducts.length > 0 ? ( <
                table >
                <
                thead >
                <
                tr >
                <
                th > ID < /th> <
                th > Tên sản phẩm < /th> <
                th > Loại giống < /th> <
                th > Ngày tạo < /th> <
                th > Trạng thái < /th> <
                th > Vị trí < /th> <
                th > Hành động < /th> < /
                tr > <
                /thead> <
                tbody > {
                    filteredProducts.map(product => ( <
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
                        td > {
                            new Date(product.createdAt * 1000).toLocaleDateString('vi-VN')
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
                        } < /td> <
                        td >
                        <
                        button className = "view"
                        onClick = {
                            () => viewDetails(product.productId)
                        } >
                        Xem chi tiết <
                        /button> < /
                        td > <
                        /tr>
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
                } > {
                    error || 'Chưa có sản phẩm nào.'
                } <
                /p>
            )
        } <
        /div> < /
        div >
    );
}

export default ProductList;