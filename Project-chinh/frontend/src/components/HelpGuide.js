import React, { useState } from 'react';

function HelpGuide() {
  const [activeSection, setActiveSection] = useState('getting-started');

  const sections = [
    { id: 'getting-started', label: '🚀 Bắt đầu', icon: '🚀' },
    { id: 'login', label: '🔐 Đăng nhập', icon: '🔐' },
    { id: 'farmer', label: '👨‍🌾 Nông dân', icon: '👨‍🌾' },
    { id: 'transport', label: '🚚 Vận chuyển', icon: '🚚' },
    { id: 'retailer', label: '🏪 Nhà bán lẻ', icon: '🏪' },
    { id: 'payment', label: '💳 Thanh toán', icon: '💳' },
    { id: 'trace', label: '🔍 Truy xuất', icon: '🔍' },
    { id: 'troubleshooting', label: '⚠️ Xử lý lỗi', icon: '⚠️' }
  ];

  return (
    <div className="dashboard-container">
      <h2>📖 Hướng dẫn sử dụng</h2>

      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        {/* Sidebar Navigation */}
        <div style={{
          width: '250px',
          backgroundColor: 'white',
          borderRadius: '12px',
          padding: '15px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          height: 'fit-content',
          flexShrink: 0
        }}>
          <h4 style={{ margin: '0 0 15px', color: '#2e7d32' }}>Mục lục</h4>
          {sections.map(section => (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '10px 15px',
                marginBottom: '5px',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                backgroundColor: activeSection === section.id ? '#e8f5e9' : 'transparent',
                color: activeSection === section.id ? '#2e7d32' : '#666',
                fontWeight: activeSection === section.id ? 'bold' : 'normal',
                transition: 'all 0.3s'
              }}
            >
              {section.icon} {section.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1, minWidth: '300px' }}>
          {/* Bắt đầu */}
          {activeSection === 'getting-started' && (
            <div className="form-container">
              <h3>🚀 Bắt đầu với hệ thống</h3>

              <div style={{ marginTop: '20px' }}>
                <h4 style={{ color: '#2e7d32' }}>📋 Yêu cầu hệ thống</h4>
                <ul style={{ paddingLeft: '20px', lineHeight: '1.8' }}>
                  <li><strong>Node.js:</strong> Phiên bản 16.x trở lên</li>
                  <li><strong>Ganache:</strong> Công cụ local blockchain (cổng 7545)</li>
                  <li><strong>Trình duyệt:</strong> Chrome, Firefox, Edge hoặc Brave</li>
                  <li><strong>Kết nối mạng:</strong> Cần thiết để tải dependencies</li>
                </ul>

                <h4 style={{ color: '#2e7d32', marginTop: '25px' }}>⚡ Các bước cài đặt</h4>
                <div style={{
                  backgroundColor: '#f5f5f5',
                  padding: '15px',
                  borderRadius: '8px',
                  fontFamily: 'monospace',
                  fontSize: '13px'
                }}>
                {'// 1. Cài đặt dependencies'}
                  <p style={{ margin: '0 0 10px', color: '#666' }}>npm install && cd frontend && npm install</p>
                  {'// 2. Chạy Ganache'}
                  <p style={{ margin: '0 0 10px', color: '#666' }}>Mở ứng dụng Ganache và tạo workspace mới</p>
                  {'// 3. Deploy Smart Contract'}
                  <p style={{ margin: '0 0 10px', color: '#666' }}>npx truffle migrate --reset</p>
                  {'// 4. Chạy ứng dụng'}
                  <p style={{ margin: '0', color: '#666' }}>npm start</p>
                </div>

                <h4 style={{ color: '#2e7d32', marginTop: '25px' }}>🏗️ Kiến trúc hệ thống</h4>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '15px',
                  marginTop: '15px'
                }}>
                  <div style={{ padding: '15px', backgroundColor: '#e8f5e9', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '24px', marginBottom: '8px' }}>⛓️</div>
                    <strong>Blockchain</strong>
                    <p style={{ fontSize: '12px', color: '#666', margin: '5px 0 0' }}>Smart Contract Solidity</p>
                  </div>
                  <div style={{ padding: '15px', backgroundColor: '#e3f2fd', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '24px', marginBottom: '8px' }}>🖥️</div>
                    <strong>Ganache</strong>
                    <p style={{ fontSize: '12px', color: '#666', margin: '5px 0 0' }}>Local Blockchain</p>
                  </div>
                  <div style={{ padding: '15px', backgroundColor: '#fff3e0', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '24px', marginBottom: '8px' }}>⚛️</div>
                    <strong>React</strong>
                    <p style={{ fontSize: '12px', color: '#666', margin: '5px 0 0' }}>Frontend DApp</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Đăng nhập */}
          {activeSection === 'login' && (
            <div className="form-container">
              <h3>🔐 Đăng nhập hệ thống</h3>

              <h4 style={{ color: '#2e7d32', marginTop: '20px' }}>📝 Hướng dẫn đăng nhập</h4>
              <ol style={{ paddingLeft: '20px', lineHeight: '2' }}>
                <li>Chạy <strong>Ganache</strong> trên cổng <strong>7545</strong></li>
                <li>Deploy contract: <code>node scripts/deploy.js</code></li>
                <li>Chạy ứng dụng frontend: <code>npm start</code></li>
                <li>Mở trình duyệt: <code>http://localhost:3000</code></li>
                <li>Chọn tài khoản từ danh sách Ganache</li>
                <li>Nhấn nút <strong>"Đăng nhập"</strong></li>
              </ol>

              <h4 style={{ color: '#2e7d32', marginTop: '25px' }}>👥 Các vai trò trong hệ thống</h4>
              <div style={{
                display: 'grid',
                gap: '10px',
                marginTop: '15px'
              }}>
                {[
                  { icon: '👨‍🌾', role: 'PRODUCER', desc: 'Nông dân - Tạo sản phẩm, cập nhật canh tác, xác nhận thu hoạch', color: '#4caf50' },
                  { icon: '🚚', role: 'INTERMEDIARY', desc: 'Vận chuyển/Kiểm định - Cập nhật vận chuyển, điều kiện bảo quản', color: '#2196f3' },
                  { icon: '🏪', role: 'RETAILER', desc: 'Nhà bán lẻ - Xác nhận nhập kho, tạo QR code', color: '#ff9800' }
                ].map((item, index) => (
                  <div key={index} style={{
                    padding: '15px',
                    backgroundColor: '#f5f5f5',
                    borderRadius: '8px',
                    borderLeft: `4px solid ${item.color}`
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '24px' }}>{item.icon}</span>
                      <div>
                        <strong style={{ color: item.color }}>{item.role}</strong>
                        <p style={{ margin: '5px 0 0', fontSize: '13px', color: '#666' }}>{item.desc}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{
                marginTop: '25px',
                padding: '15px',
                backgroundColor: '#fff3e0',
                borderRadius: '8px'
              }}>
                <strong>💡 Lưu ý:</strong>
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#666' }}>
                  Mỗi tài khoản trong Ganache tương ứng với một vai trò khác nhau. Khi đăng nhập, hệ thống sẽ tự động đăng ký vai trò của bạn trên blockchain.
                </p>
              </div>
            </div>
          )}

          {/* Nông dân */}
          {activeSection === 'farmer' && (
            <div className="form-container">
              <h3>👨‍🌾 Hướng dẫn cho Nông dân</h3>

              <h4 style={{ color: '#2e7d32', marginTop: '20px' }}>📋 Luồng hoạt động</h4>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                marginTop: '15px'
              }}>
                {['Tạo lô hàng', 'Cập nhật canh tác', 'Xác nhận thu hoạch'].map((step, i) => (
                  <React.Fragment key={i}>
                    <div style={{
                      padding: '15px',
                      backgroundColor: '#e8f5e9',
                      borderRadius: '8px',
                      textAlign: 'center',
                      minWidth: '120px'
                    }}>
                      <div style={{ fontSize: '20px', marginBottom: '5px' }}>{['🌱', '🌿', '🌾'][i]}</div>
                      <div style={{ fontSize: '12px', fontWeight: 'bold' }}>{step}</div>
                    </div>
                    {i < 2 && <span style={{ fontSize: '24px', color: '#2e7d32' }}>→</span>}
                  </React.Fragment>
                ))}
              </div>

              <h4 style={{ color: '#2e7d32', marginTop: '25px' }}>🔧 Các chức năng chính</h4>

              <div style={{ marginTop: '15px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
                <strong>1. Tạo lô hàng mới</strong>
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#666' }}>
                  Điền thông tin sản phẩm: tên nông sản, loại giống, hình ảnh (upload lên IPFS), nhật ký canh tác ban đầu.
                </p>
              </div>

              <div style={{ marginTop: '15px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
                <strong>2. Cập nhật nhật ký canh tác</strong>
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#666' }}>
                  Chọn sản phẩm và cập nhật các hoạt động: tưới tiêu, bón phân, phun thuốc, làm cỏ.
                </p>
              </div>

              <div style={{ marginTop: '15px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
                <strong>3. Xác nhận thu hoạch</strong>
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#666' }}>
                  Sau khi thu hoạch, xác nhận trên hệ thống để chuyển sản phẩm sang giai đoạn tiếp theo.
                </p>
              </div>

              <div style={{
                marginTop: '25px',
                padding: '15px',
                backgroundColor: '#e3f2fd',
                borderRadius: '8px'
              }}>
                <strong>💡 Mẹo:</strong>
                <ul style={{ margin: '10px 0 0', paddingLeft: '20px', fontSize: '13px', color: '#666' }}>
                  <li>Upload ảnh lên IPFS để lưu trữ vĩnh viễn trên blockchain</li>
                  <li>Cập nhật nhật ký canh tác thường xuyên để tạo hồ sơ minh bạch</li>
                  <li>Xác nhận thu hoạch chính xác để đảm bảo chất lượng sản phẩm</li>
                </ul>
              </div>
            </div>
          )}

          {/* Vận chuyển */}
          {activeSection === 'transport' && (
            <div className="form-container">
              <h3>🚚 Hướng dẫn cho Vận chuyển/Kiểm định</h3>

              <h4 style={{ color: '#2e7d32', marginTop: '20px' }}>📋 Luồng hoạt động</h4>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                marginTop: '15px'
              }}>
                {['Nhận hàng', 'Cập nhật vận chuyển', 'Cập nhật kho'].map((step, i) => (
                  <React.Fragment key={i}>
                    <div style={{
                      padding: '15px',
                      backgroundColor: '#e3f2fd',
                      borderRadius: '8px',
                      textAlign: 'center',
                      minWidth: '120px'
                    }}>
                      <div style={{ fontSize: '20px', marginBottom: '5px' }}>{['📦', '🚚', '🏭'][i]}</div>
                      <div style={{ fontSize: '12px', fontWeight: 'bold' }}>{step}</div>
                    </div>
                    {i < 2 && <span style={{ fontSize: '24px', color: '#2196f3' }}>→</span>}
                  </React.Fragment>
                ))}
              </div>

              <h4 style={{ color: '#2e7d32', marginTop: '25px' }}>🔧 Các chức năng chính</h4>

              <div style={{ marginTop: '15px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
                <strong>1. Cập nhật trạng thái vận chuyển</strong>
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#666' }}>
                  Chọn sản phẩm và cập nhật trạng thái: Đang vận chuyển hoặc Trong kho. Ghi nhận nhiệt độ, độ ẩm, vị trí.
                </p>
              </div>

              <div style={{ marginTop: '15px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
                <strong>2. Cập nhật điều kiện bảo quản</strong>
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#666' }}>
                  Theo dõi và cập nhật nhiệt độ, độ ẩm trong kho bảo quản để đảm bảo chất lượng sản phẩm.
                </p>
              </div>
            </div>
          )}

          {/* Nhà bán lẻ */}
          {activeSection === 'retailer' && (
            <div className="form-container">
              <h3>🏪 Hướng dẫn cho Nhà bán lẻ</h3>

              <h4 style={{ color: '#2e7d32', marginTop: '20px' }}>📋 Luồng hoạt động</h4>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                marginTop: '15px'
              }}>
                {['Nhập kho', 'Tạo QR Code', 'Xác nhận bán'].map((step, i) => (
                  <React.Fragment key={i}>
                    <div style={{
                      padding: '15px',
                      backgroundColor: '#fff3e0',
                      borderRadius: '8px',
                      textAlign: 'center',
                      minWidth: '120px'
                    }}>
                      <div style={{ fontSize: '20px', marginBottom: '5px' }}>{['✅', '📱', '💰'][i]}</div>
                      <div style={{ fontSize: '12px', fontWeight: 'bold' }}>{step}</div>
                    </div>
                    {i < 2 && <span style={{ fontSize: '24px', color: '#ff9800' }}>→</span>}
                  </React.Fragment>
                ))}
              </div>

              <h4 style={{ color: '#2e7d32', marginTop: '25px' }}>🔧 Các chức năng chính</h4>

              <div style={{ marginTop: '15px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
                <strong>1. Xác nhận nhập kho</strong>
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#666' }}>
                  Khi nhận được hàng từ đơn vị vận chuyển, xác nhận nhập kho trên hệ thống.
                </p>
              </div>

              <div style={{ marginTop: '15px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
                <strong>2. Tạo QR Code</strong>
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#666' }}>
                  Tạo mã QR cho sản phẩm để người tiêu dùng có thể quét và truy xuất nguồn gốc.
                </p>
              </div>

              <div style={{ marginTop: '15px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
                <strong>3. Xác nhận đã bán</strong>
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#666' }}>
                  Khi sản phẩm được bán, xác nhận trên hệ thống để hoàn tất chuỗi cung ứng.
                </p>
              </div>

              <div style={{
                marginTop: '25px',
                padding: '15px',
                backgroundColor: '#e8f5e9',
                borderRadius: '8px'
              }}>
                <strong>💡 In QR Code:</strong>
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#666' }}>
                  Sử dụng nút "In QR" để in mã QR với thông tin sản phẩm. Dán lên bao bì sản phẩm để người tiêu dùng quét tra cứu.
                </p>
              </div>
            </div>
          )}

          {/* Thanh toán */}
          {activeSection === 'payment' && (
            <div className="form-container">
              <h3>💳 Hướng dẫn thanh toán</h3>

              <h4 style={{ color: '#2e7d32', marginTop: '20px' }}>📱 Tạo mã QR thanh toán</h4>
              <ol style={{ paddingLeft: '20px', lineHeight: '2', marginTop: '15px' }}>
                <li>Chọn sản phẩm cần thanh toán</li>
                <li>Nhập số tiền thanh toán (VND)</li>
                <li>Nhập thông tin tài khoản ngân hàng</li>
                <li>Chọn ngân hàng từ danh sách</li>
                <li>Nhấn "Tạo mã QR thanh toán"</li>
                <li>Tải về hoặc in mã QR</li>
              </ol>

              <h4 style={{ color: '#2e7d32', marginTop: '25px' }}>✏️ Ghi nhận thanh toán</h4>
              <p style={{ marginTop: '15px', color: '#666' }}>
                Sau khi khách hàng thanh toán thành công qua app ngân hàng:
              </p>
              <ol style={{ paddingLeft: '20px', lineHeight: '2' }}>
                <li>Chọn sản phẩm</li>
                <li>Nhập thông tin người mua</li>
                <li>Nhập số tiền đã thanh toán</li>
                <li>Chọn phương thức thanh toán</li>
                <li>Nhấn "Ghi nhận thanh toán"</li>
              </ol>

              <div style={{
                marginTop: '25px',
                padding: '15px',
                backgroundColor: '#e3f2fd',
                borderRadius: '8px'
              }}>
                <strong>🏦 Hệ thống VietQR</strong>
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#666' }}>
                  Mã QR thanh toán tuân theo chuẩn VietQR, tương thích với hầu hết các ứng dụng ngân hàng tại Việt Nam.
                </p>
              </div>
            </div>
          )}

          {/* Truy xuất */}
          {activeSection === 'trace' && (
            <div className="form-container">
              <h3>🔍 Truy xuất nguồn gốc</h3>

              <h4 style={{ color: '#2e7d32', marginTop: '20px' }}>📋 Cách truy xuất</h4>
              <ol style={{ paddingLeft: '20px', lineHeight: '2', marginTop: '15px' }}>
                <li>Nhập mã sản phẩm (Product ID) vào ô tìm kiếm</li>
                <li>Nhấn "Tra cứu" để xem thông tin</li>
                <li>Xem chi tiết hành trình sản phẩm</li>
                <li>Chuyển tab để xem thông tin chi tiết hoặc blockchain</li>
              </ol>

              <h4 style={{ color: '#2e7d32', marginTop: '25px' }}>🔍 Thông tin hiển thị</h4>
              <div style={{
                display: 'grid',
                gap: '10px',
                marginTop: '15px'
              }}>
                {[
                  { icon: '📍', title: 'Hành trình', desc: 'Timeline chi tiết từ trang trại đến cửa hàng' },
                  { icon: '📋', title: 'Chi tiết', desc: 'Thông tin sản phẩm, điều kiện bảo quản, nhật ký canh tác' },
                  { icon: '⛓️', title: 'Blockchain', desc: 'Contract address, producer address, timestamp' }
                ].map((item, i) => (
                  <div key={i} style={{
                    padding: '15px',
                    backgroundColor: '#f5f5f5',
                    borderRadius: '8px',
                    display: 'flex',
                    gap: '15px',
                    alignItems: 'center'
                  }}>
                    <span style={{ fontSize: '24px' }}>{item.icon}</span>
                    <div>
                      <strong>{item.title}</strong>
                      <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#666' }}>{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{
                marginTop: '25px',
                padding: '15px',
                backgroundColor: '#e8f5e9',
                borderRadius: '8px'
              }}>
                <strong>💡 Quét QR:</strong>
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#666' }}>
                  Người tiêu dùng có thể quét mã QR trên sản phẩm bằng điện thoại để tự động mở trang truy xuất nguồn gốc.
                </p>
              </div>
            </div>
          )}

          {/* Xử lý lỗi */}
          {activeSection === 'troubleshooting' && (
            <div className="form-container">
              <h3>⚠️ Xử lý sự cố thường gặp</h3>

              <div style={{ marginTop: '20px' }}>
                {[
                  {
                    problem: 'Ganache không kết nối được',
                    solution: 'Kiểm tra Ganache đang chạy trên cổng 7545. Khởi động lại Ganache nếu cần.'
                  },
                  {
                    problem: 'Contract not deployed',
                    solution: 'Chạy lệnh "node scripts/deploy.js" để deploy contract mới.'
                  },
                  {
                    problem: 'Số dư ETH = 0',
                    solution: 'Restart Ganache sẽ reset số dư. Cần restart lại và deploy lại contract.'
                  },
                  {
                    problem: 'Không tạo được sản phẩm',
                    solution: 'Kiểm tra vai trò đã được đăng ký chưa. Đăng nhập lại để đăng ký vai trò.'
                  },
                  {
                    problem: 'QR Code không hiển thị',
                    solution: 'Kiểm tra kết nối internet. Thử refresh trang.'
                  },
                  {
                    problem: 'Lỗi CORS',
                    solution: 'Kiểm tra MetaMask extension đã được cài đặt và cho phép trên trang này.'
                  }
                ].map((item, i) => (
                  <div key={i} style={{
                    marginTop: i === 0 ? 0 : '15px',
                    padding: '15px',
                    backgroundColor: '#ffebee',
                    borderRadius: '8px',
                    borderLeft: '4px solid #d32f2f'
                  }}>
                    <strong style={{ color: '#d32f2f' }}>❌ {item.problem}</strong>
                    <p style={{ margin: '8px 0 0', fontSize: '13px', color: '#666' }}>
                      <strong>✅ Giải pháp:</strong> {item.solution}
                    </p>
                  </div>
                ))}
              </div>

              <div style={{
                marginTop: '25px',
                padding: '15px',
                backgroundColor: '#fff3e0',
                borderRadius: '8px'
              }}>
                <strong>📞 Hỗ trợ thêm:</strong>
                <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#666' }}>
                  Nếu gặp sự cố khác, vui lòng kiểm tra console (F12) để xem chi tiết lỗi hoặc liên hệ đội ngũ phát triển.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default HelpGuide;
