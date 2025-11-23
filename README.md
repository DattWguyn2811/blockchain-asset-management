# 🔐 Blockchain Asset Management System (Vyper + Streamlit)

> Personal Asset Management System using Vyper Smart Contracts, NFT (ERC-721), IPFS và Streamlit Frontend

[![Vyper](https://img.shields.io/badge/Vyper-0.3.10-blue.svg)](https://vyper.readthedocs.io/)
[![Ape](https://img.shields.io/badge/Ape-Framework-yellow.svg)](https://apeworx.io/)
[![Streamlit](https://img.shields.io/badge/Streamlit-1.28+-red.svg)](https://streamlit.io/)
[![Ethereum](https://img.shields.io/badge/Ethereum-Sepolia-purple.svg)](https://sepolia.etherscan.io/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## 📋 Tổng quan

Ứng dụng phi tập trung (DApp) để quản lý tài sản cá nhân trên blockchain Ethereum. Người dùng có thể đăng ký, xác minh quyền sở hữu và chuyển nhượng tài sản với tính minh bạch và bất biến hoàn toàn. Mỗi tài sản được đại diện bằng một NFT (ERC-721), và tất cả metadata được lưu trữ trên IPFS.

### 🎯 Tính năng chính

- **📝 Đăng ký Tài sản** - Asset ID tự động tăng, upload tài liệu lên IPFS (max 200MB)
- **✅ Xác minh Quyền sở hữu** - Tìm kiếm theo Asset ID hoặc Địa chỉ Owner
- **🔄 Chuyển nhượng Tài sản** - Chuyển quyền sở hữu với lịch sử blockchain bất biến
- **🎨 Tích hợp NFT** - Mỗi tài sản được mint thành ERC-721 NFT token
- **📂 Lưu trữ IPFS** - Lưu trữ phi tập trung qua Pinata, auto-unpin nếu giao dịch thất bại
- **🔒 Bảo mật** - Vyper contracts, access control, pausable, input validation

---

## 🛠️ Tech Stack

### Blockchain & Smart Contracts
- **Vyper** 0.3.10 - Ngôn ngữ smart contract pythonic
- **Ape Framework** - Development environment & testing
- **Web3.py** - Thư viện tương tác blockchain
- **ERC-721** - NFT standard implementation

### Frontend
- **Streamlit** - Python web framework
- **Web3.py** - Blockchain interaction
- **Responsive Design** - Mobile-friendly UI

### Storage & Network
- **IPFS (Pinata)** - Lưu trữ file phi tập trung
- **Ethereum Sepolia** - Triển khai testnet

---

## 🏗️ Kiến trúc

```
┌─────────────┐     ┌──────────────┐     ┌────────────────┐
│  Streamlit  │────►│   Web3.py    │────►│   Ethereum     │
│    DApp     │     │              │     │   Sepolia      │
└─────────────┘     └──────────────┘     └────────────────┘
       │                                          │
       │                                          │
       ▼                                          ▼
┌─────────────┐                          ┌────────────────┐
│    IPFS     │                          │ Smart Contract │
│  (Pinata)   │◄─────Hash Reference──────│ (Vyper + NFT)  │
└─────────────┘                          └────────────────┘
```

---

## 🚀 Hướng dẫn Cài đặt

### Yêu cầu

- Python >= 3.9
- pip
- Ví Ethereum (MetaMask)
- Sepolia test ETH ([Lấy từ faucet](https://sepoliafaucet.com/))
- Pinata account ([Đăng ký tại pinata.cloud](https://www.pinata.cloud/))

### Cài đặt

```bash
# Clone repository
git clone https://github.com/your-username/blockchain-asset-management.git
cd blockchain-asset-management-1

# Tạo virtual environment
python -m venv .venv
source .venv/bin/activate  # Mac/Linux
# .venv\Scripts\activate  # Windows

# Cài đặt dependencies
pip install -r requirements.txt
```

### Cấu hình

File `frontend/config.json` đã được cấu hình sẵn với:

```json
{
  "network": "sepolia",
  "rpc_url": "https://eth-sepolia.g.alchemy.com/v2/sv1reck02UlfOBtN2uvRC",
  "chain_id": 11155111,
  "contracts": {
    "AssetManagement": {
      "address": "0x8Bf7565e5dEf30048F540757e596f4fa3cf303a0"
    },
    "AssetNFT": {
      "address": "0x2786c09e0654881765f159ca651a4938B49840FB"
    }
  },
  "ipfs": {
    "gateway": "https://gateway.pinata.cloud/ipfs/"
  }
}
```

> **Lưu ý:** Nếu bạn muốn sử dụng RPC URL riêng, thay thế giá trị `rpc_url` bằng Alchemy hoặc Infura key của bạn.

### Chạy Ứng dụng

```bash
# Kích hoạt virtual environment (nếu chưa)
source .venv/bin/activate  # Mac/Linux
# .venv\Scripts\activate  # Windows

# Chạy Streamlit app
cd frontend
streamlit run app.py

# Ứng dụng sẽ tự động mở tại:
# http://localhost:8501
```

> **Ghi chú:** Ứng dụng sử dụng Streamlit dark theme mặc định. Cấu hình theme được lưu trong `.streamlit/config.toml`.

---

## 🔧 Dành cho Developer (Deploy mới)

> **Lưu ý**: Người dùng thông thường KHÔNG cần làm phần này. Contracts đã được deploy sẵn!

### Cài đặt Ape Framework

```bash
# Cài đặt dependencies phát triển
pip install eth-ape

# Cài đặt Ape plugins
ape plugins install vyper alchemy etherscan
```

### Compile Smart Contracts

```bash
# Compile Vyper contracts
ape compile
```

### Deploy Contracts Mới

```bash
# 1. Setup environment variables
cp .env.example .env
# Điền thông tin:
# - PRIVATE_KEY (private key của deployer)
# - SEPOLIA_RPC_URL (Alchemy/Infura)
# - ETHERSCAN_API_KEY
# - PINATA_API_KEY
# - PINATA_SECRET_KEY

# 2. Import deployer account
ape accounts import deployer
# Nhập private key và tạo passphrase

# 3. Deploy lên Sepolia testnet
ape run deploy --network ethereum:sepolia

# 4. Cập nhật ABI files
python << 'EOF'
from ape import project
import json

am_abi = project.AssetManagement.contract_type.model_dump()['abi']
nft_abi = project.AssetNFT.contract_type.model_dump()['abi']

with open('frontend/AssetManagement_abi.json', 'w') as f:
    json.dump(am_abi, f, indent=2)
with open('frontend/AssetNFT_abi.json', 'w') as f:
    json.dump(nft_abi, f, indent=2)
EOF

# 5. Cập nhật contract addresses trong frontend/config.json
```

---

## 📜 Smart Contracts (Vyper)

### Contract Addresses (Sepolia)

| Contract | Address | Etherscan |
|----------|---------|-----------|
| **AssetManagement** | `0x8Bf7565e5dEf30048F540757e596f4fa3cf303a0` | [View](https://sepolia.etherscan.io/address/0x8Bf7565e5dEf30048F540757e596f4fa3cf303a0) |
| **AssetNFT** | `0x2786c09e0654881765f159ca651a4938B49840FB` | [View](https://sepolia.etherscan.io/address/0x2786c09e0654881765f159ca651a4938B49840FB) |

### Main Functions

#### View Functions (Read-only, no gas)

```python
# Xác minh quyền sở hữu
@view
def verify_ownership(asset_id: uint256) -> (address, String[100], String[50], uint256, bool)

# Lấy tất cả tài sản của một owner
@view
def get_assets_by_owner(owner_addr: address) -> DynArray[uint256, 1000]

# Lấy lịch sử chuyển nhượng
@view
def get_transfer_history(asset_id: uint256) -> DynArray[TransferHistory, 1000]

# Lấy tổng số tài sản đã đăng ký
@view
def total_assets() -> uint256
```

#### State-Changing Functions (Requires gas)

```python
# Đăng ký tài sản mới
@external
def register_asset(
    asset_id: uint256,
    name: String[100],
    asset_type: String[50],
    ipfs_hash: String[100]
) -> bool

# Chuyển nhượng tài sản
@external
def transfer_asset(
    asset_id: uint256,
    new_owner: address,
    note: String[200]
) -> bool

# Vô hiệu hóa tài sản
@external
def deactivate_asset(asset_id: uint256) -> bool
```

---

## 📂 Cấu trúc Dự án

```
blockchain-asset-management-1/
│
├── contracts/                  # Smart contracts (Vyper)
│   ├── AssetManagement.vy     # Main contract
│   └── AssetNFT.vy            # ERC-721 NFT contract
│
├── scripts/                    # Deployment scripts
│   └── deploy.py
│
├── frontend/                   # Streamlit DApp
│   ├── app.py                 # Main application
│   ├── config.json            # Contract addresses & config
│   ├── AssetManagement_abi.json
│   └── AssetNFT_abi.json
│
├── ape-config.yaml            # Ape configuration
├── requirements.txt           # Python dependencies
├── .env.example              # Environment template
└── README.md                 # This file
```

---

## 💡 Hướng dẫn Sử dụng

### 1. Kết nối Ví

- Mở Streamlit app trong browser (http://localhost:8501)
- Trong sidebar, nhập địa chỉ ví Ethereum của bạn
- Click "Kết nối" để xác minh ví và kiểm tra số dư
- Đảm bảo ví của bạn có SepoliaETH (lấy từ [faucet](https://sepoliafaucet.com/))

### 2. Đăng ký Tài sản

1. Vào tab **"Đăng ký Tài sản"**
2. Asset ID sẽ **tự động tăng** (lấy từ blockchain), không cần nhập thủ công
3. Điền thông tin tài sản:
   - **Tên tài sản**: VD "iPhone 15 Pro Max"
   - **Loại tài sản**: Chọn từ dropdown (Bất động sản, Điện tử, Phương tiện, Tài liệu, Trang sức, Khác)
   - **Mô tả**: Chi tiết về tài sản
4. **Tải lên tài liệu** (PDF/Image, max 200MB):
   - Chọn file từ máy tính
   - File sẽ được upload lên IPFS thông qua Pinata
5. **Cấu hình IPFS (Pinata)**:
   - Nhập Pinata API Key và Secret Key
   - Lấy miễn phí tại [pinata.cloud](https://www.pinata.cloud/)
6. **Nhập Private Key** để ký giao dịch (không lưu trữ)
7. Click **"Đăng ký Tài sản"**
8. Đợi xác nhận blockchain (10-30s)
9. Thành công! Tài sản đã được đăng ký + NFT đã mint

### 3. Xác minh Tài sản

**Cách A: Tìm kiếm theo Asset ID**
1. Vào tab **"Xác minh Tài sản"**
2. Phần "Tìm kiếm theo Asset ID"
3. Nhập Asset ID vào ô số
4. Click nút **"Tìm kiếm"**
5. Xem thông tin chi tiết:
   - **Thông tin cơ bản**: ID, Tên, Loại, Trạng thái
   - **Thông tin blockchain**: Owner address, Ngày tạo
   - **Tài liệu IPFS**: Link xem trên IPFS Gateway
   - **Lịch sử chuyển nhượng**: Tất cả giao dịch chuyển quyền sở hữu

**Cách B: Tìm kiếm theo Địa chỉ Owner**
1. Phần "Tìm kiếm theo Địa chỉ Owner"
2. Nhập địa chỉ ví Ethereum (0x...)
3. Click nút **"Tra cứu"**
4. Xem danh sách tất cả tài sản của địa chỉ đó
5. Click vào từng tài sản để xem chi tiết

### 4. Chuyển nhượng Tài sản

1. Vào tab **"Chuyển nhượng"**
2. Nhập **Asset ID** cần chuyển nhượng
3. Nhập **Địa chỉ người nhận** (phải là địa chỉ Ethereum hợp lệ)
4. Thêm **Ghi chú** (tùy chọn, max 200 ký tự)
5. Nhập **Private Key** của tài khoản hiện tại (owner) để ký giao dịch
6. Click **"Chuyển nhượng"**
7. Đợi xác nhận blockchain (10-30s)
8. Thành công! Quyền sở hữu tài sản và NFT đã được chuyển cho người nhận

> **Lưu ý:** Chỉ owner hiện tại của tài sản mới có thể chuyển nhượng.

### 5. Xem Lịch sử Chuyển nhượng

1. Từ trang **"Xác minh Tài sản"**, tìm kiếm tài sản theo Asset ID
2. Trong phần "Chi tiết Tài sản", cuộn xuống đến mục **"Lịch sử chuyển nhượng"**
3. Xem tất cả giao dịch chuyển nhượng bao gồm:
   - Địa chỉ người gửi (From)
   - Địa chỉ người nhận (To)
   - Thời gian chuyển nhượng (Timestamp)
   - Ghi chú (nếu có)

> **Ghi chú:** Lịch sử được lưu trữ vĩnh viễn trên blockchain, không thể thay đổi hoặc xóa.

---

## 🔒 Tính năng Bảo mật

### Smart Contract Security (Vyper)
- ✅ **Vyper Language** - Pythonic, secure, auditable
- ✅ **No Reentrancy** - Vyper has built-in reentrancy protection
- ✅ **Access Control** - Owner-only functions
- ✅ **Pausable** - Emergency stop mechanism
- ✅ **Modifiers** - `_only_asset_owner`, `_asset_exists`, `_is_asset_active`
- ✅ **Bounds Checking** - Automatic overflow/underflow protection
- ✅ **Input validation** - Assert statements

### Frontend Security
- ✅ **Input sanitization** - Validation trước khi gửi transaction
- ✅ **Address validation** - `Web3.is_address()`
- ✅ **File validation** - Kiểm tra type & size
- ✅ **Private key safety** - Không lưu trữ, chỉ dùng để ký giao dịch

### IPFS Security
- ✅ **Content addressing** - Immutable hashes
- ✅ **Pinning service** - Reliable availability via Pinata
- ✅ **Hash verification** - On-chain reference

---

## 🧪 Testing (Dành cho Developer)

```bash
# Chạy tests
ape test

# Chạy tests với coverage
ape test --coverage

# Chạy tests với gas report
ape test --gas
```

---

## ⚠️ Lưu ý Quan trọng

### Bảo mật Private Key

- ⚠️ **KHÔNG BAO GIỜ** chia sẻ private key của bạn
- ⚠️ **KHÔNG BAO GIỜ** commit file `.env` lên Git
- ⚠️ Private key chỉ dùng để ký giao dịch, không được lưu trữ
- ✅ Sử dụng `.gitignore` để loại trừ `.env`

### Gas Fees

- Mỗi giao dịch (đăng ký, chuyển nhượng) cần trả gas fee
- Đảm bảo có đủ SepoliaETH trong ví
- Gas fee phụ thuộc vào network congestion (~0.001-0.01 ETH)

### IPFS & Pinata

- File upload lên IPFS qua Pinata API
- Cần Pinata API key (miễn phí cho 1GB storage)
- File được lưu trữ vĩnh viễn (pinned)
- Max file size: **200MB** (cấu hình trong app.py)
- Nếu upload thất bại, file sẽ được tự động unpin để tiết kiệm storage
- Hỗ trợ định dạng: PDF, JPG, JPEG, PNG

### Network

- Hiện tại chỉ support **Sepolia testnet**
- Để deploy lên mainnet, cần:
  - Real ETH (không phải test ETH)
  - Kiểm tra kỹ lưỡng contracts
  - Audit smart contracts trước

---

## 🌟 So sánh với Version Solidity

| Feature | Solidity Version | Vyper Version |
|---------|-----------------|---------------|
| Smart Contract Language | Solidity | Vyper |
| Compiler | solc | vyper |
| Framework | Hardhat | Ape |
| Frontend | HTML/JS/MetaMask | Streamlit/Web3.py |
| Testing | Mocha/Chai | Pytest/Ape |
| Deployment | Hardhat scripts | Ape scripts |

### Ưu điểm của Vyper + Streamlit

✅ **Vyper:**
- Pythonic syntax, dễ đọc dễ hiểu
- Bảo mật cao hơn (no modifiers, no inheritance)
- Bounds checking tự động
- Không có hidden complexity

✅ **Streamlit:**
- Python full-stack (frontend + backend)
- Rapid development
- Dễ dàng tích hợp với Web3.py
- UI components sẵn có

---

## 🐛 Troubleshooting

### Lỗi thường gặp

**1. "web3.py only accepts checksum addresses"**
```
✅ Đã fix: App tự động chuyển địa chỉ sang checksum format
```

**2. "SignedTransaction' object has no attribute 'rawTransaction'"**
```
✅ Đã fix: Sử dụng raw_transaction thay vì rawTransaction (Web3.py v6+)
```

**3. "Contract function call failed"**
```
- Kiểm tra contract addresses trong frontend/config.json
- Đảm bảo RPC URL còn hoạt động (test bằng curl)
- Xác nhận đang kết nối đúng network (Sepolia)
- Kiểm tra ABI files trong frontend/ đã được cập nhật
```

**4. "Insufficient funds for gas"**
```
- Lấy thêm SepoliaETH từ faucet: https://sepoliafaucet.com/
- Kiểm tra balance trong ví
```

**5. "Transaction reverted"**
```
- Kiểm tra Asset ID đã tồn tại chưa
- Xác nhận bạn là owner của asset (cho transfer)
- Đảm bảo asset đang active
```

---

## 📝 TODO / Future Improvements

- [ ] Thêm unit tests cho Vyper contracts
- [ ] Implement multi-signature cho asset transfer
- [ ] Thêm role-based access control
- [ ] Support multiple IPFS gateways
- [ ] Thêm asset search & filtering
- [ ] Mobile app (React Native)
- [ ] Layer 2 deployment (Polygon, Arbitrum)
- [ ] Asset marketplace
- [ ] Batch operations
- [ ] QR code generation cho asset verification

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Blockchain Asset Management Team**

---

## 🙏 Acknowledgments

- [Vyper Documentation](https://vyper.readthedocs.io/)
- [Ape Framework](https://apeworx.io/)
- [Streamlit](https://streamlit.io/)
- [Web3.py](https://web3py.readthedocs.io/)
- [IPFS & Pinata](https://www.pinata.cloud/)

---

## 📞 Support & Contact

Nếu bạn gặp vấn đề hoặc có câu hỏi:
- 🐛 Tạo issue trên GitHub repository
- 📧 Email: support@blockchain-asset.example.com
- 📚 Đọc kỹ phần Troubleshooting trong README
- 🔍 Kiểm tra logs trong terminal khi chạy Streamlit

---

## 🎓 Resources

### Học thêm về Vyper
- [Vyper Documentation](https://vyper.readthedocs.io/)
- [Vyper by Example](https://vyper-by-example.org/)

### Học thêm về Ape Framework
- [Ape Documentation](https://docs.apeworx.io/)
- [Ape Academy](https://academy.apeworx.io/)

### Học thêm về Web3 Development
- [Web3.py Documentation](https://web3py.readthedocs.io/)
- [Ethereum Development Documentation](https://ethereum.org/developers)
- [Streamlit Documentation](https://docs.streamlit.io/)

---

## 📊 Project Stats

- **Smart Contracts**: 2 (AssetManagement, AssetNFT)
- **Lines of Vyper Code**: ~335 lines
- **Frontend Components**: 4 main tabs
- **Deployment Network**: Ethereum Sepolia
- **Gas Optimization**: ⭐⭐⭐⭐☆
- **Security Score**: ⭐⭐⭐⭐⭐

---

**Made with 💜 by Blockchain Asset Management Team**

**Happy Coding! 🚀**

