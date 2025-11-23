// Cấu hình cho DApp
const CONFIG = {
    // Network configuration
    NETWORK: {
        SEPOLIA: {
            chainId: '0xaa36a7', // 11155111 in hex
            chainName: 'Sepolia Testnet',
            rpcUrls: ['https://eth-sepolia.g.alchemy.com/v2/sv1reck02UlfOBtN2uvRC'],
            blockExplorerUrls: ['https://sepolia.etherscan.io'],
            nativeCurrency: {
                name: 'Sepolia ETH',
                symbol: 'ETH',
                decimals: 18
            }
        },
        LOCALHOST: {
            chainId: '0x7a69', // 31337 in hex
            chainName: 'Hardhat Local',
            rpcUrls: ['http://127.0.0.1:8545'],
            blockExplorerUrls: []
        }
    },
    
    // Contract addresses (cập nhật sau khi deploy)
    CONTRACTS: {
        ASSET_MANAGEMENT: '0x8Bf7565e5dEf30048F540757e596f4fa3cf303a0',
        ASSET_NFT: '0x2786c09e0654881765f159ca651a4938B49840FB'
    },
    
    // IPFS configuration (Pinata)
    IPFS: {
        PINATA_API_KEY: '80ab083d252ba33dc77e',
        PINATA_SECRET_KEY: '3163d412ed51045b206eea6b537b807b225bef14ae3b09af95411a1e0b29ae58',
        PINATA_API_URL: 'https://api.pinata.cloud',
        GATEWAY_URL: 'https://gateway.pinata.cloud/ipfs/'
    },
    
    // Mạng đang sử dụng (thay đổi theo môi trường)
    CURRENT_NETWORK: 'SEPOLIA' // hoặc 'LOCALHOST'
};

// Export config
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
}

