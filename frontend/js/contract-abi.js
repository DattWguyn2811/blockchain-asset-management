// Contract ABIs
// Cập nhật ABIs này sau khi compile contracts
// Copy từ artifacts/contracts/ContractName.sol/ContractName.json

const CONTRACT_ABI = {
    // AssetManagement ABI - sẽ được cập nhật sau khi compile
    ASSET_MANAGEMENT: [
        "function registerAsset(uint256 _assetId, string memory _name, string memory _assetType, string memory _ipfsHash) external returns (bool)",
        "function verifyOwnership(uint256 _assetId) external view returns (address owner, string memory name, string memory assetType, uint256 createdAt, bool isActive)",
        "function getAssetsByOwner(address _owner) external view returns (uint256[] memory)",
        "function transferAsset(uint256 _assetId, address _newOwner, string memory _note) external returns (bool)",
        "function updateAssetIPFS(uint256 _assetId, string memory _newIpfsHash) external returns (bool)",
        "function getTransferHistory(uint256 _assetId) external view returns (tuple(uint256 assetId, address from, address to, uint256 timestamp, string note)[] memory)",
        "function deactivateAsset(uint256 _assetId) external returns (bool)",
        "function assets(uint256) external view returns (uint256 assetId, address owner, string memory name, string memory assetType, string memory ipfsHash, uint256 createdAt, uint256 lastTransferredAt, bool isActive)",
        "function totalAssets() external view returns (uint256)",
        "event AssetRegistered(uint256 indexed assetId, address indexed owner, string name, string assetType, uint256 timestamp)",
        "event AssetTransferred(uint256 indexed assetId, address indexed from, address indexed to, uint256 timestamp)",
        "event AssetUpdated(uint256 indexed assetId, string ipfsHash, uint256 timestamp)",
        "event AssetDeactivated(uint256 indexed assetId, uint256 timestamp)"
    ],
    
    // AssetNFT ABI - sẽ được cập nhật sau khi compile
    ASSET_NFT: [
        "function mintAssetNFT(address to, uint256 assetId, string memory tokenURI) external returns (uint256)",
        "function getTokenByAsset(uint256 assetId) external view returns (uint256)",
        "function getAssetByToken(uint256 tokenId) external view returns (uint256)",
        "function totalSupply() external view returns (uint256)",
        "function ownerOf(uint256 tokenId) external view returns (address)",
        "function tokenURI(uint256 tokenId) external view returns (string memory)",
        "event NFTMinted(uint256 indexed tokenId, uint256 indexed assetId, address indexed owner)"
    ]
};

// Export ABIs
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONTRACT_ABI;
}

