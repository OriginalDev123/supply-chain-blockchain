# Agriculture Supply Chain Blockchain

Project Blockchain theo dõi nguồn gốc nông sản từ trang trại đến bàn ăn.

## Cấu trúc Project

```
Project chính/
├── contracts/          # Smart Contract Solidity
│   └── SupplyChain.sol
├── frontend/           # React Frontend
│   ├── src/
│   │   ├── components/ # React components
│   │   ├── App.js
│   │   └── ...
│   └── package.json
└── README.md
```

## Yêu cầu

- Node.js >= 16
- Ganache (local blockchain)
- Metamask extension

## Cách chạy

### 1. Chạy Blockchain Local (Ganache)

1. Tải và chạy Ganache
2. Tạo workspace mới
3. Copy địa chỉ RPC (http://127.0.0.1:7545)

### 2. Deploy Smart Contract

```bash
cd contracts
# Compile và deploy using Truffle hoặc Remix
```

### 3. Chạy Frontend

```bash
cd frontend
npm install
npm start
```

### 4. Kết nối Frontend với Blockchain

1. Mở Metamask
2. Import account từ Ganache (private key)
3. Thêm network:
   - RPC URL: http://127.0.0.1:7545
   - Chain ID: 1337

## Tài khoản Demo

Sau khi deploy contract, đăng nhập với các account từ Ganache:
- Producer (Nông dân): Account 1
- Intermediary (Vận chuyển): Account 2
- Retailer (Bán lẻ): Account 3

## Tính năng

- Tạo và quản lý sản phẩm nông sản
- Cập nhật trạng thái canh tác
- Xác nhận thu hoạch
- Vận chuyển và lưu kho
- Xác nhận bán lẻ
- Tạo QR Code truy xuất nguồn gốc
- Truy xuất nguồn gốc công khai qua QR

## License

MIT
