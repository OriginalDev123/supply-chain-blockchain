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

function AccountProfile() {
    // eslint-disable-next-line no-unused-vars
    const [web3, setWeb3] = useState(null);
    const [contract, setContract] = useState(null);
    const [balance, setBalance] = useState('0');
    const [myProducts, setMyProducts] = useState([]);

    // Form states
    const [editMode, setEditMode] = useState(false);
    const [editName, setEditName] = useState('');
    const [editLocation, setEditLocation] = useState('');
    const [editPhone, setEditPhone] = useState('');

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const {
        currentAccount,
        productStatus
    } = useContext(AccountContext);
    const accountAddress = currentAccount ? currentAccount.address : '';

    useEffect(() => {
        initWeb3();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (contract && accountAddress) {
            loadMyProducts();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [contract, accountAddress]);

    async function initWeb3() {
        let web3Instance;

        if (window.ethereum) {
            try {
                web3Instance = new Web3(window.ethereum);
                console.log('AccountProfile: Connected via MetaMask');
            } catch (mmErr) {
                console.log('MetaMask failed, using Ganache:', mmErr.message);
                web3Instance = new Web3(IPConnectGanache);
            }
        } else {
            web3Instance = new Web3(IPConnectGanache);
            console.log('AccountProfile: Using Ganache (MetaMask not detected)');
        }

        setWeb3(web3Instance);

        if (contractAddress && contractAddress !== '0x0000000000000000000000000000000000000000') {
            try {
                const contractInstance = new web3Instance.eth.Contract(contractABI, contractAddress);
                setContract(contractInstance);

                // Lấy số dư ETH
                const balanceWei = await web3Instance.eth.getBalance(accountAddress);
                const balanceEth = web3Instance.utils.fromWei(balanceWei, 'ether');
                setBalance(parseFloat(balanceEth).toFixed(4));
            } catch (err) {
                console.error('Contract error:', err);
            }
        }
    }

    async function loadMyProducts() {
        try {
            const allProducts = await contract.methods.getAllProducts().call();
            // Lọc sản phẩm của tài khoản hiện tại
            const my = allProducts.filter(p =>
                p.producerAddress && p.producerAddress.toLowerCase() === accountAddress.toLowerCase()
            );
            setMyProducts(my);
        } catch (err) {
            console.error('Error loading products:', err);
        }
    }

    async function handleUpdateProfile(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        if (!contract || !accountAddress) {
            setError('Vui lòng đăng nhập trước');
            setLoading(false);
            return;
        }

        if (!editName.trim()) {
            setError('Tên không được để trống');
            setLoading(false);
            return;
        }

        try {
            const roleValues = {
                'PRODUCER': 0,
                'INTERMEDIARY': 1,
                'RETAILER': 2
            };
            const roleNum = roleValues[currentAccount.role] || 0;

            const method = contract.methods.registerParticipant(
                accountAddress,
                editName.trim(),
                editLocation.trim(),
                editPhone.trim(),
                roleNum,
                true
            );

            const gas = await method.estimateGas({
                from: accountAddress
            });
            const gasWithBuffer = Math.floor(gas * 1.2);
            await method.send({
                from: accountAddress,
                gas: gasWithBuffer
            });

            // Cập nhật lại context
            currentAccount.name = editName.trim();
            setMessage('✅ Cập nhật thông tin thành công!');
            setEditMode(false);
        } catch (err) {
            setError('❌ Lỗi cập nhật: ' + err.message);
            console.error(err);
        }
        setLoading(false);
    }

    function handleEdit() {
        setEditName(currentAccount?.name || '');
        setEditLocation('Location');
        setEditPhone('Phone');
        setEditMode(true);
        setMessage('');
        setError('');
    }

    function handleCancelEdit() {
        setEditMode(false);
        setError('');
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

    const getRoleName = (role) => {
        const roles = {
            'PRODUCER': 'Nông dân',
            'INTERMEDIARY': 'Vận chuyển/Kiểm định',
            'RETAILER': 'Nhà bán lẻ',
            'UNKNOWN': 'Không xác định'
        };
        return roles[role] || role;
    };

    const getRoleColor = (role) => {
        const colors = {
            'PRODUCER': '#4caf50',
            'INTERMEDIARY': '#2196f3',
            'RETAILER': '#ff9800',
            'UNKNOWN': '#666'
        };
        return colors[role] || '#666';
    };

    const getRoleIcon = (role) => {
        const icons = {
            'PRODUCER': '👨‍🌾',
            'INTERMEDIARY': '🚚',
            'RETAILER': '🏪',
            'UNKNOWN': '👤'
        };
        return icons[role] || '👤';
    };

    return ( <
            div className = "dashboard-container" >
            <
            h2 > 👤Hồ sơ tài khoản < /h2>

            {
                /* Profile Card */ } <
            div style = {
                {
                    backgroundColor: 'white',
                    borderRadius: '12px',
                    boxShadow: '0 2px 15px rgba(0,0,0,0.1)',
                    overflow: 'hidden',
                    marginBottom: '20px'
                }
            } > {
                /* Header Banner */ } <
            div style = {
                {
                    background: `linear-gradient(135deg, ${getRoleColor(currentAccount?.role)} 0%, ${getRoleColor(currentAccount?.role)}cc 100%)`,
                    padding: '30px',
                    color: 'white',
                    textAlign: 'center'
                }
            } >
            <
            div style = {
                {
                    width: '80px',
                    height: '80px',
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '36px',
                    margin: '0 auto 15px'
                }
            } > {
                getRoleIcon(currentAccount?.role)
            } <
            /div> <
            h3 style = {
                {
                    margin: '0 0 5px',
                    fontSize: '24px'
                }
            } > {
                currentAccount?.name || 'Chưa có tên'
            } <
            /h3> <
            span style = {
                {
                    display: 'inline-block',
                    padding: '5px 15px',
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    borderRadius: '20px',
                    fontSize: '14px'
                }
            } > {
                getRoleName(currentAccount?.role)
            } <
            /span> <
            /div>

            {
                /* Profile Info */ } <
            div style = {
                {
                    padding: '25px'
                }
            } > {
                !editMode ? ( <
                    >
                    <
                    div style = {
                        {
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                            gap: '20px',
                            marginBottom: '20px'
                        }
                    } >
                    <
                    div style = {
                        {
                            padding: '15px',
                            backgroundColor: '#f5f5f5',
                            borderRadius: '8px',
                            borderLeft: '3px solid #2e7d32'
                        }
                    } >
                    <
                    div style = {
                        {
                            fontSize: '12px',
                            color: '#666',
                            marginBottom: '5px'
                        }
                    } > Địa chỉ Blockchain < /div> <
                    div style = {
                        {
                            fontSize: '13px',
                            fontFamily: 'monospace',
                            wordBreak: 'break-all',
                            color: '#333'
                        }
                    } > {
                        currentAccount?.address || '—'
                    } <
                    /div> <
                    /div>

                    <
                    div style = {
                        {
                            padding: '15px',
                            backgroundColor: '#f5f5f5',
                            borderRadius: '8px',
                            borderLeft: '3px solid #1565c0'
                        }
                    } >
                    <
                    div style = {
                        {
                            fontSize: '12px',
                            color: '#666',
                            marginBottom: '5px'
                        }
                    } > Số dư ETH < /div> <
                    div style = {
                        {
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: '#1565c0'
                        }
                    } > {
                        balance
                    }
                    ETH <
                    /div> <
                    /div>

                    <
                    div style = {
                        {
                            padding: '15px',
                            backgroundColor: '#f5f5f5',
                            borderRadius: '8px',
                            borderLeft: '3px solid #7b1fa2'
                        }
                    } >
                    <
                    div style = {
                        {
                            fontSize: '12px',
                            color: '#666',
                            marginBottom: '5px'
                        }
                    } > Sản phẩm đã tạo < /div> <
                    div style = {
                        {
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: '#7b1fa2'
                        }
                    } > {
                        myProducts.length
                    } <
                    /div> <
                    /div> <
                    /div>

                    <
                    div style = {
                        {
                            display: 'flex',
                            gap: '10px',
                            flexWrap: 'wrap'
                        }
                    } >
                    <
                    button onClick = {
                        handleEdit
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
                    ✏️Chỉnh sửa thông tin <
                    /button> <
                    /div> <
                    />
                ) : ( <
                        form onSubmit = {
                            handleUpdateProfile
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
                        label > Tên hiển thị: < /label> <
                        input type = "text"
                        value = {
                            editName
                        }
                        onChange = {
                            (e) => setEditName(e.target.value)
                        }
                        placeholder = "Nhập tên của bạn"
                        required /
                        >
                        <
                        /div>

                        <
                        div className = "form-group" >
                        <
                        label > Vị trí: < /label> <
                        input type = "text"
                        value = {
                            editLocation
                        }
                        onChange = {
                            (e) => setEditLocation(e.target.value)
                        }
                        placeholder = "Ví dụ: Đồng Tháp, Việt Nam" /
                        >
                        <
                        /div>

                        <
                        div className = "form-group" >
                        <
                        label > Số điện thoại: < /label> <
                        input type = "text"
                        value = {
                            editPhone
                        }
                        onChange = {
                            (e) => setEditPhone(e.target.value)
                        }
                        placeholder = "Ví dụ: 0123456789" /
                        >
                        <
                        /div> <
                        /div>

                        <
                        div style = {
                            {
                                display: 'flex',
                                gap: '10px',
                                marginTop: '10px',
                                flexWrap: 'wrap'
                            }
                        } >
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
                            loading ? '⏳ Đang lưu...' : '💾 Lưu thay đổi'
                        } <
                        /button> <
                        button type = "button"
                        onClick = {
                            handleCancelEdit
                        }
                        style = {
                            {
                                backgroundColor: '#757575',
                                padding: '10px 20px',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontWeight: 'bold'
                            }
                        } >
                        ❌Hủy <
                        /button> <
                        /div>

                        {
                            message && < p className = "success-message" > {
                                message
                            } < /p>} {
                                error && < p className = "error-message" > {
                                        error
                                    } < /p>} <
                                    /form>
                            )
                        }

                        {
                            !editMode && message && < p className = "success-message" > {
                                message
                            } < /p>} {
                                !editMode && error && < p className = "error-message" > {
                                        error
                                    } < /p>} <
                                    /div> <
                                    /div>

                                {
                                    /* My Products */ } <
                                div className = "table-container" >
                                    <
                                    h3 > 📦Sản phẩm của bạn({
                                        myProducts.length
                                    }) < /h3>

                                {
                                    myProducts.length > 0 ? ( <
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
                                            myProducts.map(product => ( <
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
                                                span className = {
                                                    `status-badge ${getStatusClass(product.status)}`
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
                                                    new Date(product.createdAt * 1000).toLocaleDateString('vi-VN')
                                                } <
                                                /td> <
                                                /tr>
                                            ))
                                        } <
                                        /tbody> <
                                        /table>
                                    ) : ( <
                                        div style = {
                                            {
                                                padding: '30px',
                                                textAlign: 'center',
                                                color: '#666'
                                            }
                                        } >
                                        <
                                        div style = {
                                            {
                                                fontSize: '40px',
                                                marginBottom: '10px'
                                            }
                                        } > 📦 < /div> <
                                        p > Bạn chưa tạo sản phẩm nào. < /p> <
                                        /div>
                                    )
                                } <
                                /div>

                                {
                                    /* Security Info */ } <
                                div style = {
                                        {
                                            marginTop: '20px',
                                            padding: '20px',
                                            backgroundColor: '#fff3e0',
                                            borderRadius: '10px',
                                            borderLeft: '4px solid #e65100'
                                        }
                                    } >
                                    <
                                    h4 style = {
                                        {
                                            margin: '0 0 10px',
                                            color: '#e65100',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px'
                                        }
                                    } > 🔐Thông tin bảo mật <
                                    /h4> <
                                    p style = {
                                        {
                                            margin: 0,
                                            color: '#666',
                                            fontSize: '13px',
                                            lineHeight: '1.6'
                                        }
                                    } >
                                    Địa chỉ ví của bạn được mã hóa và lưu trữ an toàn trên Blockchain.Mọi thay đổi thông tin đều được ghi nhận vĩnh viễn và không thể sửa đổi sau khi xác nhận. <
                                    /p> <
                                    /div> <
                                    /div>
                            );
                        }

                        export default AccountProfile;