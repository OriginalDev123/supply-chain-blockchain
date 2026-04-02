/**
 * Blockchain error messages - chuyển đổi lỗi từ blockchain sang tiếng Việt thân thiện
 */
export const BLOCKCHAIN_ERRORS = {
    'Not PRODUCER': 'Tài khoản của bạn không có vai trò Nông dân. Vui lòng đăng nhập với tài khoản Producer.',
    'Not INTERMEDIARY': 'Tài khoản của bạn không có vai trò Vận chuyển/Kiểm định. Vui lòng đăng nhập với tài khoản Intermediary.',
    'Not RETAILER': 'Tài khoản của bạn không có vai trò Nhà bán lẻ. Vui lòng đăng nhập với tài khoản Retailer.',
    'Not active': 'Tài khoản của bạn chưa được kích hoạt trên blockchain.',
    'Not exist': 'Sản phẩm không tồn tại trên blockchain.',
    'Not owner': 'Bạn không phải là chủ sở hữu sản phẩm này.',
    'Not at retailer': 'Sản phẩm chưa được chuyển đến cửa hàng bán lẻ.',
    'Invalid status': 'Trạng thái cập nhật không hợp lệ.',
    'Cannot update': 'Không thể cập nhật trạng thái sản phẩm từ bước hiện tại.',
    'execution reverted': 'Hành động không được phép. Kiểm tra quyền truy cập và trạng thái sản phẩm.'
};

/**
 * Parse blockchain error và trả về message thân thiện tiếng Việt
 */
export function parseBlockchainError(error) {
    const message = error.message || String(error);

    for (const [key, value] of Object.entries(BLOCKCHAIN_ERRORS)) {
        if (message.includes(key)) {
            return value;
        }
    }

    if (message.includes('execution reverted')) {
        return 'Hành động bị từ chối bởi blockchain. Kiểm tra quyền truy cập.';
    }
    if (message.includes('nonce')) {
        return 'Lỗi nonce. Thử đợi vài giây rồi thử lại.';
    }
    if (message.includes('gas')) {
        return 'Lỗi gas. Vui lòng thử lại.';
    }
    if (message.includes('User denied') || message.includes('Rejected')) {
        return 'Bạn đã từ chối giao dịch trên ví.';
    }
    if (message.includes('contract') && message.includes('not')) {
        return 'Không tìm thấy contract. Vui lòng kiểm tra Ganache và deploy lại.';
    }

    // Cắt ngắn message nếu quá dài
    if (message.length > 150) {
        return `Lỗi: ${message.substring(0, 150)}...`;
    }

    return `Lỗi: ${message}`;
}
