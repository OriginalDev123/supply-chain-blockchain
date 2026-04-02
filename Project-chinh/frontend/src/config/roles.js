/**
 * Định nghĩa các hằng số vai trò trong hệ thống
 * Giá trị phải KHỚP với enum trong Smart Contract SupplyChain.sol
 */

export const ROLES = {
    PRODUCER: 0,
    INTERMEDIARY: 1,
    RETAILER: 2,
    END_USER: 3
};

export const ROLE_NAMES = {
    0: 'Nông dân',
    1: 'Vận chuyển / Kiểm định',
    2: 'Nhà bán lẻ',
    3: 'Người tiêu dùng',
    UNKNOWN: 'Chưa xác định'
};

export const ROLE_ROUTES = {
    0: '/master/nong-dan',       // PRODUCER
    1: '/master/van-chuyen',    // INTERMEDIARY
    2: '/master/ban-le'         // RETAILER
};

export const ROLE_DASHBOARD_NAMES = {
    0: 'Dashboard Nông dân',
    1: 'Dashboard Vận chuyển/Kiểm định',
    2: 'Dashboard Nhà bán lẻ'
};

/**
 * Chuyển role number từ blockchain sang tên hiển thị
 */
export function getRoleDisplayName(roleNum) {
    return ROLE_NAMES[roleNum] || ROLE_NAMES.UNKNOWN || 'Chưa xác định';
}

/**
 * Chuyển role string (PRODUCER, INTERMEDIARY, RETAILER) sang number
 */
export const ROLE_STRING_TO_NUM = {
    'PRODUCER': 0,
    'INTERMEDIARY': 1,
    'RETAILER': 2,
    'END_USER': 3,
    'UNKNOWN': -1
};

/**
 * Chuyển role number sang string
 */
export const ROLE_NUM_TO_STRING = {
    0: 'PRODUCER',
    1: 'INTERMEDIARY',
    2: 'RETAILER',
    3: 'END_USER'
};

/**
 * Kiểm tra user có vai trò Producer hay không
 */
export function isProducer(roleNum) {
    return roleNum === ROLES.PRODUCER;
}

/**
 * Kiểm tra user có vai trò Intermediary hay không
 */
export function isIntermediary(roleNum) {
    return roleNum === ROLES.INTERMEDIARY;
}

/**
 * Kiểm tra user có vai trò Retailer hay không
 */
export function isRetailer(roleNum) {
    return roleNum === ROLES.RETAILER;
}
