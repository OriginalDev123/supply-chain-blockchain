import React, {
    useContext,
    useEffect
} from 'react';
import {
    Outlet,
    Link,
    useNavigate
} from 'react-router-dom';
import {
    AccountContext
} from '../AccountContext';
import {
    ROLE_ROUTES,
    ROLE_NUM_TO_STRING
} from '../config/roles';

function Master() {
    const {
        currentAccount,
        logout,
        userRole,
        isRoleVerified,
        verifying
    } = useContext(AccountContext);
    const navigate = useNavigate();

    const role = currentAccount ? currentAccount.role : 'Chưa đăng nhập';
    const roleNum = currentAccount ? currentAccount.roleNum : null;
    const name = currentAccount ? currentAccount.name : '';
    const address = currentAccount ? currentAccount.address : '';

    // Redirect về login nếu chưa đăng nhập
    useEffect(() => {
        if (!currentAccount) {
            navigate('/');
        }
    }, [currentAccount, navigate]);

    // Redirect về trang dashboard phù hợp với vai trò nếu user truy cập sai
    useEffect(() => {
        if (currentAccount && roleNum !== null && roleNum >= 0) {
            const currentPath = window.location.pathname;
            const expectedRoute = ROLE_ROUTES[roleNum];

            // Nếu user ở dashboard không đúng vai trò -> redirect
            const dashboardPaths = Object.values(ROLE_ROUTES);
            const isOnWrongDashboard = dashboardPaths.some(path =>
                currentPath.startsWith(path) && path !== expectedRoute
            );

            if (isOnWrongDashboard) {
                navigate(expectedRoute);
            }
        }
    }, [currentAccount, roleNum, navigate]);

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    // Xác định dashboard nào nên hiển thị dựa trên role
    const showProducerMenu = roleNum === 0 || roleNum === null;
    const showIntermediaryMenu = roleNum === 1 || roleNum === null;
    const showRetailerMenu = roleNum === 2 || roleNum === null;

    return ( <
        div style = {
            {
                fontFamily: 'sans-serif'
            }
        } > {
            /* Header */ } <
        div style = {
            {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1rem',
                backgroundColor: '#2e7d32',
                color: 'white'
            }
        } >
        <
        div style = {
            {
                display: 'flex',
                alignItems: 'center',
                gap: '15px'
            }
        } >
        <
        div style = {
            {
                width: '50px',
                height: '50px',
                backgroundColor: '#4caf50',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px'
            }
        } > 🌱
        <
        /div> <
        div >
        <
        h1 style = {
            {
                margin: 0,
                fontSize: '18px'
            }
        } >
        Hệ thống Truy xuất Nguồn gốc Nông sản Blockchain <
        /h1> {
            /* Hiển thị trạng thái xác minh role */ } {
            verifying && ( <
                span style = {
                    {
                        fontSize: '11px',
                        color: '#ffcc00'
                    }
                } > ⏳Đang xác minh vai trò...
                <
                /span>
            )
        }         {
            !verifying && currentAccount && (currentAccount.roleNum === undefined || currentAccount.roleNum === null) && (
                <span style={{
                    fontSize: '11px',
                    color: '#ff6b6b'
                }}> ⚠️ Chưa đăng ký vai trò trên blockchain
                </span>
            )
        } {
            !verifying && isRoleVerified && ( <
                span style = {
                    {
                        fontSize: '11px',
                        color: '#90ee90'
                    }
                } > ✅Vai trò đã xác minh <
                /span>
            )
        } <
        /div> <
        /div> <
        div style = {
            {
                display: 'flex',
                alignItems: 'center',
                gap: '20px'
            }
        } >
        <
        div style = {
            {
                textAlign: 'right'
            }
        } >
        <
        div style = {
            {
                fontWeight: 'bold'
            }
        } > {
            name
        } < /div> <
        div style = {
            {
                fontSize: '12px',
                opacity: 0.8
            }
        } > {
            role
        } < /div> <
        div style = {
            {
                fontSize: '10px',
                opacity: 0.7
            }
        } > {
            address ? address.substring(0, 10) + '...' : ''
        } <
        /div> <
        /div> <
        button onClick = {
            handleLogout
        }
        style = {
            {
                padding: '8px 16px',
                backgroundColor: '#f44336',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 'bold'
            }
        } >
        Đăng xuất <
        /button> <
        /div> <
        /div>

        {
            /* Nội dung chính (Sidebar + Content) */ } <
        div style = {
            {
                display: 'flex',
                minHeight: '80vh'
            }
        } > {
            /* Sidebar bên trái */ } <
        div style = {
            {
                width: '220px',
                backgroundColor: '#f5f5f5',
                borderRight: '1px solid #ddd',
                padding: '1rem'
            }
        } >
        <
        ul style = {
            {
                listStyle: 'none',
                padding: 0
            }
        } >
        <
        li style = {
            {
                marginBottom: '0.5rem'
            }
        } >
        <
        Link to = "/master/trang-chu"
        style = {
            navLinkStyle
        } > 🏠Trang chủ <
        /Link> <
        /li>

        {
            /* Menu cho Producer (Nông dân) */ } {
            showProducerMenu && ( <
                >
                <
                li style = {
                    {
                        marginBottom: '0.5rem',
                        marginTop: '1rem',
                        color: '#666',
                        fontSize: '12px',
                        fontWeight: 'bold'
                    }
                } >
                NÔNG DÂN <
                /li> <
                li style = {
                    {
                        marginBottom: '0.5rem'
                    }
                } >
                <
                Link to = "/master/nong-dan"
                style = {
                    {
                        ...navLinkStyle,
                        backgroundColor: roleNum === 0 ? '#c8e6c9' : 'transparent'
                    }
                } > ➕Tạo lô hàng mới <
                /Link> <
                /li> <
                li style = {
                    {
                        marginBottom: '0.5rem'
                    }
                } >
                <
                Link to = "/master/san-pham"
                style = {
                    navLinkStyle
                } > 📦Danh sách sản phẩm <
                /Link> <
                /li> <
                />
            )
        }

        {
            /* Menu cho Intermediary (Vận chuyển/Kiểm định) */ } {
            showIntermediaryMenu && ( <
                >
                <
                li style = {
                    {
                        marginBottom: '0.5rem',
                        marginTop: '1rem',
                        color: '#666',
                        fontSize: '12px',
                        fontWeight: 'bold'
                    }
                } >
                VẬN CHUYỂN / KIỂM ĐỊNH <
                /li> <
                li style = {
                    {
                        marginBottom: '0.5rem'
                    }
                } >
                <
                Link to = "/master/van-chuyen"
                style = {
                    {
                        ...navLinkStyle,
                        backgroundColor: roleNum === 1 ? '#c8e6c9' : 'transparent'
                    }
                } > 🚚Cập nhật vận chuyển <
                /Link> <
                /li> <
                li style = {
                    {
                        marginBottom: '0.5rem'
                    }
                } >
                <
                Link to = "/master/san-pham"
                style = {
                    navLinkStyle
                } > 📦Danh sách sản phẩm <
                /Link> <
                /li> <
                />
            )
        }

        {
            /* Menu cho Retailer (Nhà bán lẻ) */ } {
            showRetailerMenu && ( <
                >
                <
                li style = {
                    {
                        marginBottom: '0.5rem',
                        marginTop: '1rem',
                        color: '#666',
                        fontSize: '12px',
                        fontWeight: 'bold'
                    }
                } >
                NHÀ BÁN LẺ <
                /li> <
                li style = {
                    {
                        marginBottom: '0.5rem'
                    }
                } >
                <
                Link to = "/master/ban-le"
                style = {
                    {
                        ...navLinkStyle,
                        backgroundColor: roleNum === 2 ? '#c8e6c9' : 'transparent'
                    }
                } > 🏪Xác nhận & Tạo QR <
                /Link> <
                /li> <
                li style = {
                    {
                        marginBottom: '0.5rem'
                    }
                } >
                <
                Link to = "/master/san-pham"
                style = {
                    navLinkStyle
                } > 📦Danh sách sản phẩm <
                /Link> <
                /li> <
                />
            )
        }

        {
            /* Menu chung */ } <
        li style = {
            {
                marginBottom: '0.5rem',
                marginTop: '1rem',
                color: '#666',
                fontSize: '12px',
                fontWeight: 'bold'
            }
        } >
        TRA CỨU <
        /li> <
        li style = {
            {
                marginBottom: '0.5rem'
            }
        } >
        <
        Link to = "/master/truy-xuat"
        style = {
            navLinkStyle
        } > 🔍Truy xuất nguồn gốc <
        /Link> <
        /li> <
        li style = {
            {
                marginBottom: '0.5rem'
            }
        } >
        <
        Link to = "/master/san-pham"
        style = {
            navLinkStyle
        } > 📋Tất cả sản phẩm <
        /Link> <
        /li>

        {
            /* Menu quản lý */ } <
        li style = {
            {
                marginBottom: '0.5rem',
                marginTop: '1rem',
                color: '#666',
                fontSize: '12px',
                fontWeight: 'bold'
            }
        } >
        QUẢN LÝ <
        /li> <
        li style = {
            {
                marginBottom: '0.5rem'
            }
        } >
        <
        Link to = "/master/quan-ly"
        style = {
            navLinkStyle
        } > 📊Dashboard Quản trị <
        /Link> <
        /li> <
        li style = {
            {
                marginBottom: '0.5rem'
            }
        } >
        <
        Link to = "/master/thanh-toan"
        style = {
            navLinkStyle
        } > 💳Thanh toán <
        /Link> <
        /li> <
        li style = {
            {
                marginBottom: '0.5rem'
            }
        } >
        <
        Link to = "/master/ho-so"
        style = {
            navLinkStyle
        } > 👤Tài khoản <
        /Link> <
        /li> <
        li style = {
            {
                marginBottom: '0.5rem'
            }
        } >
        <
        Link to = "/master/huong-dan"
        style = {
            navLinkStyle
        } > 📖Hướng dẫn <
        /Link> <
        /li> <
        /ul> <
        /div>

        {
            /* Khu vực hiển thị trang con */ } <
        div style = {
            {
                flex: 1,
                padding: '1rem',
                backgroundColor: '#fff'
            }
        } >
        <
        Outlet / >
        <
        /div> <
        /div>

        {
            /* Footer */ } <
        div style = {
            {
                textAlign: 'center',
                padding: '0.5rem',
                backgroundColor: '#2e7d32',
                color: 'white',
                fontWeight: 'bold',
                fontSize: '12px'
            }
        } > ©Hệ thống theo dõi nguồn gốc nông sản trên Blockchain <
        /div> <
        /div>
    );
}

const navLinkStyle = {
    display: 'block',
    padding: '10px 15px',
    textDecoration: 'none',
    color: '#333',
    borderRadius: '5px',
    transition: 'background-color 0.3s',
    fontSize: '14px'
};

export default Master;