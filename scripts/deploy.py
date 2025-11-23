"""
Deploy script for Asset Management contracts using Ape framework
"""
from ape import accounts, project, networks
import json
from datetime import datetime


def main():
    print("=" * 50)
    print("🚀 Bắt đầu triển khai Smart Contracts...")
    print("=" * 50)
    print()
    
    # Kiểm tra mạng hiện tại
    current_network = networks.active_provider.network.name
    print(f"🌐 Network: {current_network}")
    print()
    
    # Load deployer account
    if current_network == "local":
        # Option 1: Use test account (for local network)
        deployer = accounts.test_accounts[0]
        print(f"📍 Sử dụng test account: {deployer.address}")
    else:
        # Option 2: Use account from keyfile (for testnet/mainnet)
        deployer = accounts.load("deployer")
        print(f"📍 Deploying với tài khoản: {deployer.address}")
    
    print(f"💰 Số dư tài khoản: {deployer.balance / 1e18:.4f} ETH")
    print()
    
    # Deploy AssetManagement
    print("📦 Đang deploy AssetManagement contract...")
    asset_management = deployer.deploy(project.AssetManagement)
    print(f"✅ AssetManagement deployed to: {asset_management.address}")
    print()
    
    # Deploy AssetNFT
    print("📦 Đang deploy AssetNFT contract...")
    asset_nft = deployer.deploy(project.AssetNFT)
    print(f"✅ AssetNFT deployed to: {asset_nft.address}")
    print()
    
    # Get network info
    network_name = networks.active_provider.network.name
    
    # Save deployment addresses
    addresses = {
        "network": network_name,
        "assetManagement": asset_management.address,
        "assetNFT": asset_nft.address,
        "deployer": deployer.address,
        "deployedAt": datetime.now().isoformat(),
    }
    
    filename = f"deployed-addresses-{network_name}.json"
    with open(filename, 'w') as f:
        json.dump(addresses, f, indent=2)
    
    print("=" * 50)
    print("✨ Deployment hoàn tất!")
    print("=" * 50)
    print()
    print(f"📄 Thông tin đã được lưu vào: {filename}")
    print()
    print("📋 Summary:")
    print(f"  - Network: {network_name}")
    print(f"  - AssetManagement: {asset_management.address}")
    print(f"  - AssetNFT: {asset_nft.address}")
    print()
    
    if network_name == "sepolia":
        print("🔗 Xem trên Etherscan:")
        print(f"  - AssetManagement: https://sepolia.etherscan.io/address/{asset_management.address}")
        print(f"  - AssetNFT: https://sepolia.etherscan.io/address/{asset_nft.address}")
        print()
    
    print("🎯 Tiếp theo:")
    print("  1. Cập nhật contract addresses trong Streamlit app")
    print("  2. Test các chức năng trên DApp")
    print("  3. Đảm bảo có đủ test ETH trong ví")
    print()
    print("=" * 50)
    
    return asset_management, asset_nft

