# @version ^0.3.10
"""
@title AssetManagement
@author Blockchain Asset Management Team
@notice Contract quản lý tài sản cá nhân trên blockchain
@dev Cho phép đăng ký, xác minh và chuyển nhượng tài sản
"""

# Structs
struct Asset:
    asset_id: uint256           # ID tài sản duy nhất
    owner: address              # Địa chỉ chủ sở hữu hiện tại
    name: String[100]           # Tên tài sản
    asset_type: String[50]      # Loại tài sản (xe, đất, NFT art, ...)
    ipfs_hash: String[100]      # Hash IPFS chứa tài liệu/hình ảnh
    created_at: uint256         # Thời điểm đăng ký
    last_transferred_at: uint256 # Thời điểm chuyển nhượng gần nhất
    is_active: bool             # Trạng thái tài sản (active/inactive)

struct TransferHistory:
    asset_id: uint256
    from_addr: address
    to_addr: address
    timestamp: uint256
    note: String[200]           # Ghi chú cho giao dịch

# State variables
owner: public(address)
paused: public(bool)
total_assets: public(uint256)

# Mappings
assets: public(HashMap[uint256, Asset])
asset_exists: public(HashMap[uint256, bool])
owner_assets: public(HashMap[address, DynArray[uint256, 1000]])
transfer_history: public(HashMap[uint256, DynArray[TransferHistory, 1000]])

# Events
event AssetRegistered:
    asset_id: indexed(uint256)
    owner: indexed(address)
    name: String[100]
    asset_type: String[50]
    timestamp: uint256

event AssetTransferred:
    asset_id: indexed(uint256)
    from_addr: indexed(address)
    to_addr: indexed(address)
    timestamp: uint256

event AssetUpdated:
    asset_id: indexed(uint256)
    ipfs_hash: String[100]
    timestamp: uint256

event AssetDeactivated:
    asset_id: indexed(uint256)
    timestamp: uint256

event OwnershipTransferred:
    previous_owner: indexed(address)
    new_owner: indexed(address)

event Paused:
    account: address

event Unpaused:
    account: address

@external
def __init__():
    """
    @notice Constructor - khởi tạo contract
    """
    self.owner = msg.sender
    self.paused = False
    self.total_assets = 0

@internal
def _only_owner():
    """
    @notice Modifier để kiểm tra chỉ owner mới được gọi
    """
    assert msg.sender == self.owner, "Not contract owner"

@internal
def _when_not_paused():
    """
    @notice Modifier để kiểm tra contract không bị pause
    """
    assert not self.paused, "Contract is paused"

@internal
@view
def _asset_exists(asset_id: uint256):
    """
    @notice Kiểm tra tài sản có tồn tại không
    """
    assert self.asset_exists[asset_id], "Asset does not exist"

@internal
def _only_asset_owner(asset_id: uint256):
    """
    @notice Kiểm tra msg.sender có phải chủ sở hữu tài sản không
    """
    assert self.assets[asset_id].owner == msg.sender, "Not asset owner"

@internal
def _is_asset_active(asset_id: uint256):
    """
    @notice Kiểm tra tài sản có active không
    """
    assert self.assets[asset_id].is_active, "Asset is not active"

@external
def register_asset(
    asset_id: uint256,
    name: String[100],
    asset_type: String[50],
    ipfs_hash: String[100]
) -> bool:
    """
    @notice Đăng ký tài sản mới
    @param asset_id ID tài sản duy nhất
    @param name Tên tài sản
    @param asset_type Loại tài sản
    @param ipfs_hash Hash IPFS chứa metadata
    @return Success status
    """
    self._when_not_paused()
    
    assert not self.asset_exists[asset_id], "Asset ID already exists"
    assert len(name) > 0, "Name cannot be empty"
    assert len(ipfs_hash) > 0, "IPFS hash cannot be empty"
    
    new_asset: Asset = Asset({
        asset_id: asset_id,
        owner: msg.sender,
        name: name,
        asset_type: asset_type,
        ipfs_hash: ipfs_hash,
        created_at: block.timestamp,
        last_transferred_at: 0,
        is_active: True
    })
    
    self.assets[asset_id] = new_asset
    self.asset_exists[asset_id] = True
    self.owner_assets[msg.sender].append(asset_id)
    self.total_assets += 1
    
    log AssetRegistered(asset_id, msg.sender, name, asset_type, block.timestamp)
    
    return True

@external
@view
def verify_ownership(asset_id: uint256) -> (address, String[100], String[50], uint256, bool):
    """
    @notice Xác minh quyền sở hữu tài sản
    @param asset_id ID tài sản cần xác minh
    @return Tuple of (owner, name, asset_type, created_at, is_active)
    """
    assert self.asset_exists[asset_id], "Asset does not exist"
    
    asset: Asset = self.assets[asset_id]
    return (asset.owner, asset.name, asset.asset_type, asset.created_at, asset.is_active)

@external
@view
def get_asset_details(asset_id: uint256) -> Asset:
    """
    @notice Lấy thông tin chi tiết tài sản
    @param asset_id ID tài sản
    @return Asset struct
    """
    assert self.asset_exists[asset_id], "Asset does not exist"
    return self.assets[asset_id]

@external
@view
def get_assets_by_owner(owner_addr: address) -> DynArray[uint256, 1000]:
    """
    @notice Lấy danh sách tài sản của một owner
    @param owner_addr Địa chỉ owner
    @return Array of asset IDs
    """
    return self.owner_assets[owner_addr]

@external
def transfer_asset(
    asset_id: uint256,
    new_owner: address,
    note: String[200]
) -> bool:
    """
    @notice Chuyển nhượng tài sản cho người khác
    @param asset_id ID tài sản
    @param new_owner Địa chỉ người nhận
    @param note Ghi chú
    @return Success status
    """
    self._when_not_paused()
    self._only_asset_owner(asset_id)
    self._is_asset_active(asset_id)
    
    assert new_owner != empty(address), "Invalid new owner address"
    assert new_owner != msg.sender, "Cannot transfer to yourself"
    
    previous_owner: address = self.assets[asset_id].owner
    
    # Cập nhật owner
    self.assets[asset_id].owner = new_owner
    self.assets[asset_id].last_transferred_at = block.timestamp
    
    # Thêm vào danh sách của owner mới
    self.owner_assets[new_owner].append(asset_id)
    
    # Xóa khỏi danh sách của owner cũ
    self._remove_asset_from_owner(previous_owner, asset_id)
    
    # Lưu lịch sử
    transfer_record: TransferHistory = TransferHistory({
        asset_id: asset_id,
        from_addr: previous_owner,
        to_addr: new_owner,
        timestamp: block.timestamp,
        note: note
    })
    self.transfer_history[asset_id].append(transfer_record)
    
    log AssetTransferred(asset_id, previous_owner, new_owner, block.timestamp)
    
    return True

@external
def update_asset_ipfs(asset_id: uint256, new_ipfs_hash: String[100]) -> bool:
    """
    @notice Cập nhật IPFS hash của tài sản
    @param asset_id ID tài sản
    @param new_ipfs_hash IPFS hash mới
    @return Success status
    """
    self._when_not_paused()
    self._only_asset_owner(asset_id)
    
    assert len(new_ipfs_hash) > 0, "IPFS hash cannot be empty"
    
    self.assets[asset_id].ipfs_hash = new_ipfs_hash
    
    log AssetUpdated(asset_id, new_ipfs_hash, block.timestamp)
    
    return True

@external
@view
def get_transfer_history(asset_id: uint256) -> DynArray[TransferHistory, 1000]:
    """
    @notice Lấy lịch sử chuyển nhượng của tài sản
    @param asset_id ID tài sản
    @return Array of transfer records
    """
    assert self.asset_exists[asset_id], "Asset does not exist"
    return self.transfer_history[asset_id]

@external
def deactivate_asset(asset_id: uint256) -> bool:
    """
    @notice Vô hiệu hóa tài sản
    @param asset_id ID tài sản
    @return Success status
    """
    self._only_asset_owner(asset_id)
    
    self.assets[asset_id].is_active = False
    log AssetDeactivated(asset_id, block.timestamp)
    
    return True

@external
def pause():
    """
    @notice Tạm dừng contract (emergency)
    """
    self._only_owner()
    assert not self.paused, "Already paused"
    
    self.paused = True
    log Paused(msg.sender)

@external
def unpause():
    """
    @notice Kích hoạt lại contract
    """
    self._only_owner()
    assert self.paused, "Not paused"
    
    self.paused = False
    log Unpaused(msg.sender)

@external
def transfer_ownership(new_owner: address):
    """
    @notice Chuyển quyền sở hữu contract cho địa chỉ mới
    @param new_owner Địa chỉ owner mới
    """
    self._only_owner()
    assert new_owner != empty(address), "Invalid new owner"
    
    old_owner: address = self.owner
    self.owner = new_owner
    log OwnershipTransferred(old_owner, new_owner)

@internal
def _remove_asset_from_owner(owner_addr: address, asset_id: uint256):
    """
    @notice Hàm nội bộ xóa asset khỏi danh sách của owner
    @param owner_addr Địa chỉ owner
    @param asset_id ID tài sản cần xóa
    """
    assets_list: DynArray[uint256, 1000] = self.owner_assets[owner_addr]
    
    for i in range(1000):
        if i >= len(assets_list):
            break
        if assets_list[i] == asset_id:
            # Swap với phần tử cuối và pop
            if i < len(assets_list) - 1:
                assets_list[i] = assets_list[len(assets_list) - 1]
            assets_list.pop()
            self.owner_assets[owner_addr] = assets_list
            break
