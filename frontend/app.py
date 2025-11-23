"""
Blockchain Asset Management - Streamlit Frontend
Giao diện quản lý tài sản trên blockchain sử dụng Vyper smart contracts
"""

import streamlit as st
import json
from web3 import Web3
from datetime import datetime
import requests
from pathlib import Path
import os

# Page configuration
st.set_page_config(
    page_title="Blockchain Asset Management",
    page_icon="📄",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom CSS cho giao diện đẹp
st.markdown("""
<style>
    /* Header styling */
    .main-header {
        background: linear-gradient(135deg, rgb(19,53,73) 0%, rgb(83,181, 215) 100%);
        padding: 2rem;
        border-radius: 10px;
        color: white;
        text-align: center;
        margin-bottom: 2rem;
    }
    
    /* Card styling */
    .info-card {
        padding: 1.5rem;
        border-radius: 8px;
        border: 1px solid #ddd;
        margin: 1rem 0;
        min-height: 200px;
    }
    
    /* Success message */
    .success-box {
        background-color: #10B981;
        color: white;
        padding: 1rem;
        border-radius: 8px;
        margin: 1rem 0;
    }
    
    /* Error message */
    .error-box {
        background-color: #EF4444;
        color: white;
        padding: 1rem;
        border-radius: 8px;
        margin: 1rem 0;
    }
    
    /* Button styling */
    .stButton>button {
        background: linear-gradient(135deg, #2b7a96 0%, #5fc4db 100%);
        color: white;
        border: none;
        padding: 0.5rem 2rem;
        border-radius: 8px;
        font-weight: 600;
    }
    
    .stButton>button:hover {
        opacity: 0.9;
        box-shadow: 0 4px 8px rgba(95, 196, 219, 0.3);
    }
    
    /* Asset card */
    .asset-card {
        padding: 1.5rem;
        border-radius: 10px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        margin: 1rem 0;
        border: 1px solid #ddd;
    }
</style>
""", unsafe_allow_html=True)

# Configuration
CONFIG_FILE = Path(__file__).parent / "config.json"

# Load contract configuration
@st.cache_resource
def load_config():
    """Load contract addresses and ABIs"""
    if CONFIG_FILE.exists():
        with open(CONFIG_FILE, 'r') as f:
            return json.load(f)
    return {
        "network": "sepolia",
        "rpc_url": "https://sepolia.infura.io/v3/YOUR_INFURA_KEY",
        "contracts": {
            "AssetManagement": {
                "address": "0x0000000000000000000000000000000000000000"
            },
            "AssetNFT": {
                "address": "0x0000000000000000000000000000000000000000"
            }
        }
    }

# Initialize Web3
@st.cache_resource
def init_web3():
    """Initialize Web3 connection"""
    config = load_config()
    w3 = Web3(Web3.HTTPProvider(config.get("rpc_url", "")))
    return w3

# Load contract ABIs
@st.cache_resource
def load_contract_abi(contract_name):
    """Load contract ABI from JSON file"""
    abi_file = Path(__file__).parent / f"{contract_name}_abi.json"
    if abi_file.exists():
        with open(abi_file, 'r') as f:
            return json.load(f)
    return []

# Get contract instance
def get_contract(contract_name):
    """Get contract instance"""
    config = load_config()
    w3 = init_web3()
    
    contract_info = config["contracts"].get(contract_name, {})
    address = contract_info.get("address")
    abi = load_contract_abi(contract_name)
    
    if address and abi:
        return w3.eth.contract(address=address, abi=abi)
    return None

# IPFS Upload (using Pinata)
def upload_to_ipfs(file, pinata_api_key, pinata_secret_key):
    """Upload file to IPFS via Pinata"""
    url = "https://api.pinata.cloud/pinning/pinFileToIPFS"
    
    headers = {
        "pinata_api_key": pinata_api_key,
        "pinata_secret_api_key": pinata_secret_key
    }
    
    files = {
        'file': file
    }
    
    try:
        response = requests.post(url, files=files, headers=headers)
        if response.status_code == 200:
            ipfs_hash = response.json()['IpfsHash']
            return ipfs_hash
        else:
            st.error(f"IPFS Upload failed: {response.text}")
            return None
    except Exception as e:
        st.error(f"Error uploading to IPFS: {str(e)}")
        return None

def unpin_from_ipfs(ipfs_hash, pinata_api_key, pinata_secret_key):
    """Remove file from Pinata if transaction fails"""
    try:
        url = f"https://api.pinata.cloud/pinning/unpin/{ipfs_hash}"
        headers = {
            "pinata_api_key": pinata_api_key,
            "pinata_secret_api_key": pinata_secret_key
        }
        response = requests.delete(url, headers=headers)
        return response.status_code == 200
    except Exception as e:
        print(f"Error unpinning from IPFS: {e}")
        return False

# Main App
def main():
    # Header
    st.markdown("""
    <div class="main-header">
        <h1>Blockchain Asset Management</h1>
        <p>Quản lý tài sản cá nhân trên Blockchain với Smart Contract Vyper</p>
    </div>
    """, unsafe_allow_html=True)
    
    # Sidebar - Wallet Connection
    with st.sidebar:
        st.header("Kết nối Ví")
        
        # Account address input
        account_address = st.text_input(
            "Địa chỉ ví của bạn",
            placeholder="0x...",
            help="Nhập địa chỉ ví Ethereum của bạn"
        )
        
        if account_address:
            try:
                w3 = init_web3()
                if w3.is_address(account_address):
                    # Chuyển sang checksum address
                    account_address = w3.to_checksum_address(account_address)
                    balance = w3.eth.get_balance(account_address)
                    st.success(f" Đã kết nối")
                    st.info(f"Số dư: {w3.from_wei(balance, 'ether'):.4f} ETH")
                    st.session_state['account'] = account_address
                else:
                    st.error("Địa chỉ ví không hợp lệ")
            except Exception as e:
                st.error(f"Lỗi kết nối: {str(e)}")
        
        st.divider()
        
        # Network info
        st.subheader("Thông tin mạng")
        config = load_config()
        st.write(f"**Network:** {config.get('network', 'N/A')}")
        
        # Contract addresses
        st.subheader(" Smart Contracts")
        contracts = config.get('contracts', {})
        for name, info in contracts.items():
            with st.expander(f"{name}"):
                st.code(info.get('address', 'N/A'), language='text')
    
    # Main content tabs
    tab1, tab2, tab3, tab4 = st.tabs([
        "Trang chủ",
        "Đăng ký Tài sản",
        "Xác minh Tài sản",
        "Chuyển nhượng"
    ])
    
    # Tab 1: Home
    with tab1:
        show_home_page()
    
    # Tab 2: Register Asset
    with tab2:
        show_register_page()
    
    # Tab 3: Verify Asset
    with tab3:
        show_verify_page()
    
    # Tab 4: Transfer Asset
    with tab4:
        show_transfer_page()

def show_home_page():
    """Display home page"""
    st.header("Trang chủ")
    
    col1, col2, col3 = st.columns(3)
    
    with col1:
        st.markdown("""
        <div class="info-card">
            <h3>Đăng ký Tài sản</h3>
            <p>Đăng ký tài sản của bạn lên blockchain với NFT và IPFS</p>
        </div>
        """, unsafe_allow_html=True)
    
    with col2:
        st.markdown("""
        <div class="info-card">
            <h3>Xác minh</h3>
            <p>Xác minh quyền sở hữu và thông tin tài sản</p>
        </div>
        """, unsafe_allow_html=True)
    
    with col3:
        st.markdown("""
        <div class="info-card">
            <h3>Chuyển nhượng</h3>
            <p>Chuyển nhượng tài sản cho người khác một cách an toàn</p>
        </div>
        """, unsafe_allow_html=True)
    
    st.divider()
    
    # Statistics
    st.subheader(" Thống kê")
    
    try:
        contract = get_contract("AssetManagement")
        if contract and 'account' in st.session_state:
            account = st.session_state['account']
            
            col1, col2, col3 = st.columns(3)
            
            with col1:
                total_assets = contract.functions.total_assets().call()
                st.metric("Tổng số tài sản", total_assets)
            
            with col2:
                my_assets = contract.functions.get_assets_by_owner(account).call()
                st.metric("Tài sản của tôi", len(my_assets))
            
            with col3:
                st.metric("Trạng thái", " Active" if not contract.functions.paused().call() else "⏸️ Paused")
            
            # Display my assets
            if my_assets:
                st.subheader("Tài sản của tôi")
                for asset_id in my_assets:
                    display_asset_card(contract, asset_id)
    except Exception as e:
        st.info("Vui lòng kết nối ví để xem thống kê")

def show_register_page():
    """Display asset registration page"""
    st.header("Đăng ký Tài sản Mới")
    
    if 'account' not in st.session_state:
        st.warning("Vui lòng kết nối ví ở sidebar trước")
        return
    
    # Get next asset ID automatically
    try:
        contract = get_contract("AssetManagement")
        if contract:
            next_asset_id = contract.functions.total_assets().call() + 1
            st.info(f"Asset ID tiếp theo: **{next_asset_id}** (tự động)")
        else:
            next_asset_id = 1
            st.warning(" Không thể kết nối contract, sử dụng ID mặc định: 1")
    except Exception as e:
        next_asset_id = 1
        st.warning(f" Không thể lấy ID tiếp theo: {str(e)}")
    
    with st.form("register_form"):
        col1, col2 = st.columns(2)
        
        with col1:
            # Asset ID is now auto-generated and read-only
            st.text_input(
                "ID Tài sản (Tự động)",
                value=str(next_asset_id),
                disabled=True,
                help="ID tự động tăng dựa trên số tài sản đã đăng ký"
            )
            asset_id = next_asset_id  # Use the auto-generated ID
            
            asset_name = st.text_input(
                "Tên tài sản *",
                placeholder="VD: iPhone 15 Pro",
                max_chars=100
            )
            
            asset_type = st.selectbox(
                "Loại tài sản *",
                ["Điện tử", "Xe cộ", "Bất động sản", "Tài sản khác"]
            )
        
        with col2:
            description = st.text_area(
                "Mô tả",
                placeholder="Mô tả chi tiết về tài sản...",
                height=150
            )
            
            uploaded_file = st.file_uploader(
                "Tải lên tài liệu (PDF/Image)",
                type=['pdf', 'jpg', 'jpeg', 'png'],
                help="Tài liệu sẽ được lưu trên IPFS"
            )
        
        # IPFS credentials
        with st.expander(" Cấu hình IPFS (Pinata)"):
            pinata_api_key = st.text_input("Pinata API Key", type="password")
            pinata_secret_key = st.text_input("Pinata Secret Key", type="password")
        
        # Private key for signing transaction
        private_key = st.text_input(
            "Private Key (để ký giao dịch) *",
            type="password",
            help="Private key của ví để ký giao dịch"
        )
        
        submitted = st.form_submit_button("Đăng ký Tài sản", use_container_width=True)
        
        if submitted:
            if not asset_name or not private_key:
                st.error("Vui lòng điền đầy đủ thông tin bắt buộc")
                return
            
            try:
                w3 = init_web3()
                contract = get_contract("AssetManagement")
                
                if not contract:
                    st.error("Không thể kết nối với contract")
                    return
                
                # Upload to IPFS first
                ipfs_hash = ""
                ipfs_uploaded = False
                
                if uploaded_file and pinata_api_key and pinata_secret_key:
                    with st.spinner("Đang upload lên IPFS..."):
                        ipfs_hash = upload_to_ipfs(uploaded_file, pinata_api_key, pinata_secret_key)
                        if ipfs_hash:
                            st.success(f"Upload IPFS thành công: {ipfs_hash}")
                            ipfs_uploaded = True
                        else:
                            st.warning("Upload IPFS thất bại, tiếp tục không có IPFS hash")
                            ipfs_hash = "no-ipfs-hash"
                else:
                    ipfs_hash = "no-ipfs-hash"
                
                # Register asset on blockchain
                with st.spinner("Đang đăng ký tài sản trên blockchain..."):
                    account = st.session_state['account']
                    
                    # Build transaction
                    txn = contract.functions.register_asset(
                        asset_id,
                        asset_name,
                        asset_type,
                        ipfs_hash
                    ).build_transaction({
                        'from': account,
                        'nonce': w3.eth.get_transaction_count(account),
                        'gas': 500000,
                        'gasPrice': w3.eth.gas_price
                    })
                    
                    # Sign transaction
                    signed_txn = w3.eth.account.sign_transaction(txn, private_key)
                    
                    # Send transaction
                    tx_hash = w3.eth.send_raw_transaction(signed_txn.raw_transaction)
                    
                    st.info(f"Transaction hash: {tx_hash.hex()}")
                    
                    # Wait for receipt
                    receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=180)
                    
                    if receipt.status == 1:
                        st.success("Đăng ký tài sản thành công!")
                        st.balloons()
                        
                        st.markdown(f"""
                        <div class="success-box">
                            <h4>Tài sản đã được đăng ký</h4>
                            <p><strong>Asset ID:</strong> {asset_id}</p>
                            <p><strong>Tên:</strong> {asset_name}</p>
                            <p><strong>Loại:</strong> {asset_type}</p>
                            <p><strong>IPFS Hash:</strong> {ipfs_hash}</p>
                            <p><strong>Transaction:</strong> <a href="https://sepolia.etherscan.io/tx/{tx_hash.hex()}" target="_blank">{tx_hash.hex()[:16]}...</a></p>
                        </div>
                        """, unsafe_allow_html=True)
                        
                        if ipfs_hash != "no-ipfs-hash":
                            ipfs_url = f"https://gateway.pinata.cloud/ipfs/{ipfs_hash}"
                            st.markdown(f" **Xem tài liệu:** [IPFS Gateway]({ipfs_url})")
                    else:
                        st.error("Giao dịch thất bại!")
                        
                        # Unpin IPFS file if blockchain transaction failed
                        if ipfs_uploaded and ipfs_hash != "no-ipfs-hash":
                            with st.spinner("Đang xóa file IPFS do giao dịch thất bại..."):
                                if unpin_from_ipfs(ipfs_hash, pinata_api_key, pinata_secret_key):
                                    st.info("Đã xóa file IPFS")
                                else:
                                    st.warning("Không thể xóa file IPFS, vui lòng xóa thủ công trên Pinata")
                        
            except Exception as e:
                st.error(f"Lỗi: {str(e)}")

def show_verify_page():
    """Display asset verification page"""
    st.header("Xác minh Tài sản")
    
    # Search by Asset ID
    st.subheader("Tìm kiếm theo Asset ID")
    
    col1, col2 = st.columns([3, 1])
    with col1:
        search_asset_id = st.number_input(
            "Nhập Asset ID",
            min_value=0,
            step=1,
            key="search_id"
        )
    with col2:
        st.markdown("<br>", unsafe_allow_html=True)
        search_btn = st.button("Tìm kiếm", use_container_width=True)
    
    if search_btn and search_asset_id > 0:
        try:
            contract = get_contract("AssetManagement")
            if contract:
                # Check if asset exists
                if contract.functions.asset_exists(search_asset_id).call():
                    display_asset_details(contract, search_asset_id)
                else:
                    st.warning(f"Không tìm thấy tài sản với ID: {search_asset_id}")
        except Exception as e:
            st.error(f"Lỗi: {str(e)}")
    
    st.divider()
    
    # Search by Owner Address
    st.subheader("Tìm kiếm theo Địa chỉ Owner")
    
    col1, col2 = st.columns([3, 1])
    with col1:
        owner_address = st.text_input(
            "Nhập địa chỉ ví",
            placeholder="0x...",
            key="search_owner"
        )
    with col2:
        st.markdown("<br>", unsafe_allow_html=True)
        search_owner_btn = st.button("Tra cứu", use_container_width=True)
    
    if search_owner_btn and owner_address:
        try:
            w3 = init_web3()
            if not w3.is_address(owner_address):
                st.error("Địa chỉ ví không hợp lệ")
                return
            
            # Chuyển sang checksum address
            owner_address = w3.to_checksum_address(owner_address)
            
            contract = get_contract("AssetManagement")
            if contract:
                assets = contract.functions.get_assets_by_owner(owner_address).call()
                
                if assets:
                    st.success(f"Tìm thấy {len(assets)} tài sản")
                    for asset_id in assets:
                        display_asset_card(contract, asset_id)
                else:
                    st.info(" Không tìm thấy tài sản nào cho địa chỉ này")
        except Exception as e:
            st.error(f"Lỗi: {str(e)}")

def show_transfer_page():
    """Display asset transfer page"""
    st.header(" Chuyển nhượng Tài sản")
    
    if 'account' not in st.session_state:
        st.warning(" Vui lòng kết nối ví ở sidebar trước")
        return
    
    with st.form("transfer_form"):
        asset_id = st.number_input(
            "Asset ID cần chuyển *",
            min_value=1,
            step=1,
            help="ID của tài sản bạn muốn chuyển"
        )
        
        new_owner = st.text_input(
            "Địa chỉ người nhận *",
            placeholder="0x...",
            help="Địa chỉ ví của người nhận"
        )
        
        note = st.text_area(
            "Ghi chú",
            placeholder="Lý do chuyển nhượng...",
            max_chars=200
        )
        
        private_key = st.text_input(
            "Private Key (để ký giao dịch) *",
            type="password",
            help="Private key của ví để ký giao dịch"
        )
        
        submitted = st.form_submit_button(" Chuyển nhượng", use_container_width=True)
        
        if submitted:
            if not asset_id or not new_owner or not private_key:
                st.error("Vui lòng điền đầy đủ thông tin bắt buộc")
                return
            
            try:
                w3 = init_web3()
                
                if not w3.is_address(new_owner):
                    st.error("Địa chỉ người nhận không hợp lệ")
                    return
                
                # Chuyển sang checksum address
                new_owner = w3.to_checksum_address(new_owner)
                
                contract = get_contract("AssetManagement")
                if not contract:
                    st.error("Không thể kết nối với contract")
                    return
                
                # Verify ownership
                asset = contract.functions.assets(asset_id).call()
                current_owner = asset[1]  # owner field
                
                if current_owner.lower() != st.session_state['account'].lower():
                    st.error("Bạn không phải chủ sở hữu của tài sản này")
                    return
                
                # Transfer asset
                with st.spinner(" Đang chuyển nhượng tài sản..."):
                    account = st.session_state['account']
                    
                    # Build transaction
                    txn = contract.functions.transfer_asset(
                        asset_id,
                        new_owner,
                        note if note else ""
                    ).build_transaction({
                        'from': account,
                        'nonce': w3.eth.get_transaction_count(account),
                        'gas': 500000,
                        'gasPrice': w3.eth.gas_price
                    })
                    
                    # Sign transaction
                    signed_txn = w3.eth.account.sign_transaction(txn, private_key)
                    
                    # Send transaction
                    tx_hash = w3.eth.send_raw_transaction(signed_txn.raw_transaction)
                    
                    st.info(f" Transaction hash: {tx_hash.hex()}")
                    
                    # Wait for receipt
                    receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
                    
                    if receipt.status == 1:
                        st.success(" Chuyển nhượng tài sản thành công!")
                        st.balloons()
                        
                        st.markdown(f"""
                        <div class="success-box">
                            <h4> Tài sản đã được chuyển nhượng</h4>
                            <p><strong>Asset ID:</strong> {asset_id}</p>
                            <p><strong>Từ:</strong> {account}</p>
                            <p><strong>Đến:</strong> {new_owner}</p>
                            <p><strong>Transaction:</strong> {tx_hash.hex()}</p>
                        </div>
                        """, unsafe_allow_html=True)
                    else:
                        st.error("Giao dịch thất bại")
                        
            except Exception as e:
                st.error(f"Lỗi: {str(e)}")

def display_asset_card(contract, asset_id):
    """Display asset in card format"""
    try:
        asset = contract.functions.assets(asset_id).call()
        
        # Parse asset data
        owner = asset[1]
        name = asset[2]
        asset_type = asset[3]
        ipfs_hash = asset[4]
        created_at = asset[5]
        is_active = asset[7]
        
        status_emoji = "" if is_active else ""
        status_text = "Active" if is_active else "Inactive"
        
        with st.container():
            st.markdown(f"""
            <div class="asset-card">
                <h4>{status_emoji} {name}</h4>
                <p><strong>ID:</strong> {asset_id}</p>
                <p><strong>Loại:</strong> {asset_type}</p>
                <p><strong>Owner:</strong> {owner[:10]}...{owner[-8:]}</p>
                <p><strong>Trạng thái:</strong> {status_text}</p>
                <p><strong>Ngày tạo:</strong> {datetime.fromtimestamp(created_at).strftime('%Y-%m-%d %H:%M')}</p>
            </div>
            """, unsafe_allow_html=True)
            
            col1, col2 = st.columns(2)
            with col1:
                # Sử dụng expander thay vì button để tránh key conflict
                with st.expander(" Xem chi tiết"):
                    display_asset_details(contract, asset_id)
            with col2:
                if ipfs_hash and ipfs_hash != "no-ipfs-hash":
                    ipfs_url = f"https://gateway.pinata.cloud/ipfs/{ipfs_hash}"
                    st.markdown(f"[ Xem IPFS]({ipfs_url})")
            
    except Exception as e:
        st.error(f"Lỗi hiển thị asset {asset_id}: {str(e)}")

def display_asset_details(contract, asset_id):
    """Display detailed asset information"""
    try:
        asset = contract.functions.assets(asset_id).call()
        
        # Parse asset data
        owner = asset[1]
        name = asset[2]
        asset_type = asset[3]
        ipfs_hash = asset[4]
        created_at = asset[5]
        last_transferred_at = asset[6]
        is_active = asset[7]
        
        st.subheader(f" Chi tiết Tài sản #{asset_id}")
        
        col1, col2 = st.columns(2)
        
        with col1:
            st.write("**Thông tin cơ bản**")
            st.write(f"- **ID:** {asset_id}")
            st.write(f"- **Tên:** {name}")
            st.write(f"- **Loại:** {asset_type}")
            st.write(f"- **Trạng thái:** {' Active' if is_active else 'Inactive'}")
        
        with col2:
            st.write("**Thông tin blockchain**")
            st.write(f"- **Owner:** `{owner}`")
            st.write(f"- **Ngày tạo:** {datetime.fromtimestamp(created_at).strftime('%Y-%m-%d %H:%M:%S')}")
            if last_transferred_at > 0:
                st.write(f"- **Chuyển nhượng cuối:** {datetime.fromtimestamp(last_transferred_at).strftime('%Y-%m-%d %H:%M:%S')}")
        
        # IPFS Document
        if ipfs_hash and ipfs_hash != "no-ipfs-hash":
            st.write("** Tài liệu IPFS:**")
            st.code(ipfs_hash, language='text')
            ipfs_url = f"https://gateway.pinata.cloud/ipfs/{ipfs_hash}"
            st.markdown(f"[Xem trên IPFS Gateway]({ipfs_url})")
        
        # Transfer History
        st.write("** Lịch sử chuyển nhượng:**")
        try:
            history = contract.functions.get_transfer_history(asset_id).call()
            if history:
                for i, transfer in enumerate(history):
                    from_addr = transfer[1]
                    to_addr = transfer[2]
                    timestamp = transfer[3]
                    note = transfer[4]
                    
                    st.markdown(f"""
                    **Lần {i+1}:** {datetime.fromtimestamp(timestamp).strftime('%Y-%m-%d %H:%M')}
                    - Từ: `{from_addr}`
                    - Đến: `{to_addr}`
                    - Ghi chú: {note if note else 'N/A'}
                    """)
            else:
                st.info("Chưa có lịch sử chuyển nhượng")
        except:
            st.info("Chưa có lịch sử chuyển nhượng")
            
    except Exception as e:
        st.error(f"Lỗi: {str(e)}")

# Run app
if __name__ == "__main__":
    main()

