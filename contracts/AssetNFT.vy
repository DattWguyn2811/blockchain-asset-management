# @version ^0.3.10
"""
@title AssetNFT
@author Blockchain Asset Management Team
@notice NFT contract đại diện cho tài sản (ERC721)
@dev Mỗi tài sản được mint thành một NFT duy nhất
"""

from vyper.interfaces import ERC721

implements: ERC721

# ERC721 Events
event Transfer:
    sender: indexed(address)
    receiver: indexed(address)
    tokenId: indexed(uint256)

event Approval:
    owner: indexed(address)
    approved: indexed(address)
    tokenId: indexed(uint256)

event ApprovalForAll:
    owner: indexed(address)
    operator: indexed(address)
    approved: bool

# Custom Events
event NFTMinted:
    token_id: indexed(uint256)
    asset_id: indexed(uint256)
    owner: indexed(address)

event OwnershipTransferred:
    previous_owner: indexed(address)
    new_owner: indexed(address)

# State variables
owner: public(address)
name: public(String[32])
symbol: public(String[8])
token_id_counter: uint256

# ERC721 Mappings
id_to_owner: public(HashMap[uint256, address])
id_to_approvals: public(HashMap[uint256, address])
owner_to_nft_count: public(HashMap[address, uint256])
owner_to_operators: public(HashMap[address, HashMap[address, bool]])
token_uri: public(HashMap[uint256, String[256]])

# Custom Mappings
asset_to_token: public(HashMap[uint256, uint256])  # assetId -> tokenId
token_to_asset: public(HashMap[uint256, uint256])  # tokenId -> assetId

# ERC165 interface IDs
INTERFACE_ID_ERC165: constant(bytes4) = 0x01ffc9a7
INTERFACE_ID_ERC721: constant(bytes4) = 0x80ac58cd
INTERFACE_ID_ERC721_METADATA: constant(bytes4) = 0x5b5e139f

@external
def __init__():
    """
    @notice Constructor - khởi tạo NFT contract
    """
    self.owner = msg.sender
    self.name = "AssetNFT"
    self.symbol = "ANFT"
    self.token_id_counter = 0

@internal
def _only_owner():
    """
    @notice Modifier để kiểm tra chỉ owner mới được gọi
    """
    assert msg.sender == self.owner, "Not contract owner"

# ERC721 Implementation

@external
@view
def supportsInterface(interface_id: bytes4) -> bool:
    """
    @notice Kiểm tra contract có support interface không (ERC165)
    @param interface_id Interface ID cần kiểm tra
    @return True nếu support
    """
    return interface_id == INTERFACE_ID_ERC165 or \
           interface_id == INTERFACE_ID_ERC721 or \
           interface_id == INTERFACE_ID_ERC721_METADATA

@external
@view
def balanceOf(owner_addr: address) -> uint256:
    """
    @notice Lấy số lượng NFT của một địa chỉ
    @param owner_addr Địa chỉ cần kiểm tra
    @return Số lượng NFT
    """
    assert owner_addr != empty(address), "Invalid address"
    return self.owner_to_nft_count[owner_addr]

@external
@view
def ownerOf(token_id: uint256) -> address:
    """
    @notice Lấy địa chỉ owner của một token
    @param token_id Token ID
    @return Địa chỉ owner
    """
    nft_owner: address = self.id_to_owner[token_id]
    assert nft_owner != empty(address), "Token does not exist"
    return nft_owner

@external
@view
def getApproved(token_id: uint256) -> address:
    """
    @notice Lấy địa chỉ được approve cho token
    @param token_id Token ID
    @return Địa chỉ được approve
    """
    assert self.id_to_owner[token_id] != empty(address), "Token does not exist"
    return self.id_to_approvals[token_id]

@external
@view
def isApprovedForAll(owner_addr: address, operator: address) -> bool:
    """
    @notice Kiểm tra operator có được approve cho tất cả token của owner không
    @param owner_addr Địa chỉ owner
    @param operator Địa chỉ operator
    @return True nếu được approve
    """
    return self.owner_to_operators[owner_addr][operator]

@external
@view
def tokenURI(token_id: uint256) -> String[256]:
    """
    @notice Lấy URI của token (metadata)
    @param token_id Token ID
    @return URI string
    """
    assert self.id_to_owner[token_id] != empty(address), "Token does not exist"
    return self.token_uri[token_id]

@internal
def _is_approved_or_owner(spender: address, token_id: uint256) -> bool:
    """
    @notice Kiểm tra spender có phải owner hoặc được approve không
    @param spender Địa chỉ spender
    @param token_id Token ID
    @return True nếu được phép
    """
    nft_owner: address = self.id_to_owner[token_id]
    return (spender == nft_owner or 
            self.id_to_approvals[token_id] == spender or
            self.owner_to_operators[nft_owner][spender])

@internal
def _transfer(from_addr: address, to_addr: address, token_id: uint256):
    """
    @notice Internal transfer function
    @param from_addr Địa chỉ gửi
    @param to_addr Địa chỉ nhận
    @param token_id Token ID
    """
    assert self.id_to_owner[token_id] == from_addr, "From address is not owner"
    assert to_addr != empty(address), "Invalid receiver address"
    
    # Clear approvals
    self.id_to_approvals[token_id] = empty(address)
    
    # Update balances
    self.owner_to_nft_count[from_addr] -= 1
    self.owner_to_nft_count[to_addr] += 1
    
    # Transfer ownership
    self.id_to_owner[token_id] = to_addr
    
    log Transfer(from_addr, to_addr, token_id)

@external
def transferFrom(from_addr: address, to_addr: address, token_id: uint256):
    """
    @notice Chuyển NFT từ địa chỉ này sang địa chỉ khác
    @param from_addr Địa chỉ gửi
    @param to_addr Địa chỉ nhận
    @param token_id Token ID
    """
    assert self._is_approved_or_owner(msg.sender, token_id), "Not approved or owner"
    self._transfer(from_addr, to_addr, token_id)

@external
def safeTransferFrom(from_addr: address, to_addr: address, token_id: uint256, data: Bytes[1024] = b""):
    """
    @notice Safe transfer NFT (kiểm tra receiver có thể nhận NFT không)
    @param from_addr Địa chỉ gửi
    @param to_addr Địa chỉ nhận
    @param token_id Token ID
    @param data Additional data
    """
    assert self._is_approved_or_owner(msg.sender, token_id), "Not approved or owner"
    self._transfer(from_addr, to_addr, token_id)

@external
def approve(approved: address, token_id: uint256):
    """
    @notice Approve địa chỉ khác sử dụng token
    @param approved Địa chỉ được approve
    @param token_id Token ID
    """
    nft_owner: address = self.id_to_owner[token_id]
    assert nft_owner != empty(address), "Token does not exist"
    assert msg.sender == nft_owner or self.owner_to_operators[nft_owner][msg.sender], "Not authorized"
    
    self.id_to_approvals[token_id] = approved
    log Approval(nft_owner, approved, token_id)

@external
def setApprovalForAll(operator: address, approved: bool):
    """
    @notice Set hoặc revoke approval cho operator trên tất cả token
    @param operator Địa chỉ operator
    @param approved True để approve, False để revoke
    """
    assert operator != msg.sender, "Cannot approve yourself"
    self.owner_to_operators[msg.sender][operator] = approved
    log ApprovalForAll(msg.sender, operator, approved)

# Custom Functions

@external
def mint_asset_nft(to: address, asset_id: uint256, token_uri_str: String[256]) -> uint256:
    """
    @notice Mint NFT cho một tài sản
    @param to Địa chỉ nhận NFT
    @param asset_id ID của tài sản
    @param token_uri_str URI chứa metadata của NFT
    @return Token ID mới được tạo
    """
    self._only_owner()
    assert self.asset_to_token[asset_id] == 0, "NFT already minted for this asset"
    assert to != empty(address), "Invalid receiver address"
    
    self.token_id_counter += 1
    new_token_id: uint256 = self.token_id_counter
    
    # Mint token
    self.id_to_owner[new_token_id] = to
    self.owner_to_nft_count[to] += 1
    self.token_uri[new_token_id] = token_uri_str
    
    # Map asset to token
    self.asset_to_token[asset_id] = new_token_id
    self.token_to_asset[new_token_id] = asset_id
    
    log Transfer(empty(address), to, new_token_id)
    log NFTMinted(new_token_id, asset_id, to)
    
    return new_token_id

@external
@view
def get_token_by_asset(asset_id: uint256) -> uint256:
    """
    @notice Lấy token ID từ asset ID
    @param asset_id ID của tài sản
    @return Token ID tương ứng
    """
    return self.asset_to_token[asset_id]

@external
@view
def get_asset_by_token(token_id: uint256) -> uint256:
    """
    @notice Lấy asset ID từ token ID
    @param token_id ID của token
    @return Asset ID tương ứng
    """
    return self.token_to_asset[token_id]

@external
@view
def total_supply() -> uint256:
    """
    @notice Lấy tổng số NFT đã mint
    @return Tổng số token
    """
    return self.token_id_counter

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

