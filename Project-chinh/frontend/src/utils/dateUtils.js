/**
 * Các hàm tiện ích xử lý ngày tháng
 */

/**
 * Format ngày tháng theo chuẩn Việt Nam: dd/MM/yyyy
 * Input: Date object, Unix timestamp (seconds), ISO string, hoặc string tự do
 */
export function formatDateVietnam(input) {
    if (!input) return '—';

    let date;
    if (typeof input === 'number') {
        // Unix timestamp (có thể là seconds hoặc milliseconds)
        date = input > 1e12 ? new Date(input) : new Date(input * 1000);
    } else if (typeof input === 'string') {
        // Parse various date formats
        const formats = [
            /^(\d{2})\/(\d{2})\/(\d{4})$/,  // dd/MM/yyyy
            /^(\d{4})-(\d{2})-(\d{2})$/,     // yyyy-MM-dd
            /^(\d{2})-(\d{2})-(\d{4})$/,      // dd-MM-yyyy
        ];

        for (const fmt of formats) {
            const match = input.match(fmt);
            if (match) {
                if (fmt === formats[0] || fmt === formats[2]) {
                    date = new Date(match[3], match[2] - 1, match[1]);
                } else {
                    date = new Date(match[1], match[2] - 1, match[3]);
                }
                break;
            }
        }
        date = date || new Date(input);
    } else if (input instanceof Date) {
        date = input;
    }

    if (isNaN(date?.getTime())) return input;

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
}

/**
 * Format ngày giờ đầy đủ: dd/MM/yyyy HH:mm:ss
 */
export function formatDateTimeVietnam(input) {
    if (!input) return '—';

    let date;
    if (typeof input === 'number') {
        date = input > 1e12 ? new Date(input) : new Date(input * 1000);
    } else {
        date = new Date(input);
    }

    if (isNaN(date.getTime())) return input;

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}

/**
 * Validate ngày có format hợp lệ không
 */
export function isValidDateFormat(dateString) {
    const ddMmYyyy = /^\d{2}\/\d{2}\/\d{4}$/;
    return ddMmYyyy.test(dateString);
}
