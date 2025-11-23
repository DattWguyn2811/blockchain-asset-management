"""
Unit tests for AssetManagement contract
"""
import pytest
from ape import accounts, project


@pytest.fixture
def owner(accounts):
    """
    Contract owner account fixture
    Returns the first account which deploys and owns the contract
    """
    return accounts[0]


@pytest.fixture
def user1(accounts):
    """
    Regular user account fixture
    Used for testing asset registration and transfers
    """
    return accounts[1]


@pytest.fixture
def user2(accounts):
    """
    Another regular user account fixture
    Used for testing transfers and multi-user scenarios
    """
    return accounts[2]


@pytest.fixture
def asset_management(owner):
    """
    Deploy AssetManagement contract fixture
    Returns a fresh contract instance for each test
    """
    return owner.deploy(project.AssetManagement)


def test_initial_state(asset_management, owner):
    """Test initial contract state"""
    assert asset_management.owner() == owner.address
    assert asset_management.total_assets() == 0
    assert asset_management.paused() == False


def test_register_asset(asset_management, user1):
    """Test asset registration"""
    # Register asset
    asset_id = 1
    name = "Test Asset"
    asset_type = "Electronics"
    ipfs_hash = "QmTest123"
    
    tx = asset_management.register_asset(
        asset_id,
        name,
        asset_type,
        ipfs_hash,
        sender=user1
    )
    
    # Check asset was registered
    assert asset_management.asset_exists(asset_id) == True
    assert asset_management.total_assets() == 1
    
    # Verify asset details
    asset = asset_management.assets(asset_id)
    assert asset[0] == asset_id  # asset_id
    assert asset[1] == user1.address  # owner
    assert asset[2] == name  # name
    assert asset[3] == asset_type  # asset_type
    assert asset[4] == ipfs_hash  # ipfs_hash
    assert asset[7] == True  # is_active


def test_register_duplicate_asset(asset_management, user1):
    """Test that duplicate asset IDs are rejected"""
    asset_id = 1
    
    # Register first asset
    asset_management.register_asset(
        asset_id,
        "Asset 1",
        "Type 1",
        "hash1",
        sender=user1
    )
    
    # Try to register with same ID
    with pytest.raises(Exception):
        asset_management.register_asset(
            asset_id,
            "Asset 2",
            "Type 2",
            "hash2",
            sender=user1
        )


def test_register_asset_empty_name(asset_management, user1):
    """Test that empty name is rejected"""
    with pytest.raises(Exception):
        asset_management.register_asset(
            1,
            "",  # Empty name
            "Type",
            "hash",
            sender=user1
        )


def test_register_asset_empty_ipfs(asset_management, user1):
    """Test that empty IPFS hash is rejected"""
    with pytest.raises(Exception):
        asset_management.register_asset(
            1,
            "Asset",
            "Type",
            "",  # Empty IPFS hash
            sender=user1
        )


def test_verify_ownership(asset_management, user1):
    """Test ownership verification"""
    asset_id = 1
    name = "Test Asset"
    asset_type = "Electronics"
    
    # Register asset
    asset_management.register_asset(
        asset_id,
        name,
        asset_type,
        "hash",
        sender=user1
    )
    
    # Verify ownership
    result = asset_management.verify_ownership(asset_id)
    assert result[0] == user1.address  # owner
    assert result[1] == name  # name
    assert result[2] == asset_type  # asset_type
    assert result[4] == True  # is_active


def test_transfer_asset(asset_management, user1, user2):
    """Test asset transfer"""
    asset_id = 1
    
    # Register asset
    asset_management.register_asset(
        asset_id,
        "Test Asset",
        "Type",
        "hash",
        sender=user1
    )
    
    # Transfer to user2
    note = "Transfer to user2"
    asset_management.transfer_asset(
        asset_id,
        user2.address,
        note,
        sender=user1
    )
    
    # Check new owner
    asset = asset_management.assets(asset_id)
    assert asset[1] == user2.address
    
    # Check transfer history
    history = asset_management.get_transfer_history(asset_id)
    assert len(history) == 1
    assert history[0][1] == user1.address  # from
    assert history[0][2] == user2.address  # to
    assert history[0][4] == note  # note


def test_transfer_not_owner(asset_management, user1, user2):
    """Test that non-owners cannot transfer assets"""
    asset_id = 1
    
    # Register asset
    asset_management.register_asset(
        asset_id,
        "Test Asset",
        "Type",
        "hash",
        sender=user1
    )
    
    # Try to transfer as non-owner
    with pytest.raises(Exception):
        asset_management.transfer_asset(
            asset_id,
            user2.address,
            "note",
            sender=user2
        )


def test_transfer_nonexistent_asset(asset_management, user1, user2):
    """Test transferring non-existent asset fails"""
    with pytest.raises(Exception):
        asset_management.transfer_asset(
            999,  # Non-existent asset
            user2.address,
            "note",
            sender=user1
        )


def test_transfer_inactive_asset(asset_management, user1, user2):
    """Test that inactive assets cannot be transferred"""
    asset_id = 1
    
    # Register and deactivate asset
    asset_management.register_asset(
        asset_id,
        "Test Asset",
        "Type",
        "hash",
        sender=user1
    )
    asset_management.deactivate_asset(asset_id, sender=user1)
    
    # Try to transfer inactive asset
    with pytest.raises(Exception):
        asset_management.transfer_asset(
            asset_id,
            user2.address,
            "note",
            sender=user1
        )


def test_deactivate_asset(asset_management, user1):
    """Test asset deactivation"""
    asset_id = 1
    
    # Register asset
    asset_management.register_asset(
        asset_id,
        "Test Asset",
        "Type",
        "hash",
        sender=user1
    )
    
    # Deactivate
    asset_management.deactivate_asset(asset_id, sender=user1)
    
    # Check status
    asset = asset_management.assets(asset_id)
    assert asset[7] == False  # is_active


def test_get_assets_by_owner(asset_management, user1):
    """Test getting assets by owner"""
    # Register multiple assets
    for i in range(1, 4):
        asset_management.register_asset(
            i,
            f"Asset {i}",
            "Type",
            f"hash{i}",
            sender=user1
        )
    
    # Get assets
    assets = asset_management.get_assets_by_owner(user1.address)
    assert len(assets) == 3
    assert 1 in assets
    assert 2 in assets
    assert 3 in assets


def test_get_assets_by_owner_empty(asset_management, user1):
    """Test getting assets for owner with no assets"""
    assets = asset_management.get_assets_by_owner(user1.address)
    assert len(assets) == 0


def test_verify_nonexistent_asset(asset_management):
    """Test verifying non-existent asset fails"""
    with pytest.raises(Exception):
        asset_management.verify_ownership(999)


def test_pause_unpause(asset_management, owner, user1):
    """Test pause/unpause functionality"""
    # Pause contract
    asset_management.pause(sender=owner)
    assert asset_management.paused() == True
    
    # Try to register asset while paused
    with pytest.raises(Exception):
        asset_management.register_asset(
            1,
            "Asset",
            "Type",
            "hash",
            sender=user1
        )
    
    # Unpause
    asset_management.unpause(sender=owner)
    assert asset_management.paused() == False
    
    # Should work now
    asset_management.register_asset(
        1,
        "Asset",
        "Type",
        "hash",
        sender=user1
    )
    assert asset_management.total_assets() == 1


def test_update_ipfs(asset_management, user1):
    """Test IPFS hash update"""
    asset_id = 1
    
    # Register asset
    asset_management.register_asset(
        asset_id,
        "Test Asset",
        "Type",
        "old_hash",
        sender=user1
    )
    
    # Update IPFS hash
    new_hash = "new_hash_123"
    asset_management.update_asset_ipfs(
        asset_id,
        new_hash,
        sender=user1
    )
    
    # Check updated hash
    asset = asset_management.assets(asset_id)
    assert asset[4] == new_hash


def test_multiple_transfers(asset_management, user1, user2, accounts):
    """Test multiple sequential transfers"""
    asset_id = 1
    user3 = accounts[3]
    
    # Register asset
    asset_management.register_asset(
        asset_id,
        "Test Asset",
        "Type",
        "hash",
        sender=user1
    )
    
    # Transfer chain: user1 -> user2 -> user3
    asset_management.transfer_asset(
        asset_id,
        user2.address,
        "First transfer",
        sender=user1
    )
    
    asset_management.transfer_asset(
        asset_id,
        user3.address,
        "Second transfer",
        sender=user2
    )
    
    # Verify final owner
    asset = asset_management.assets(asset_id)
    assert asset[1] == user3.address
    
    # Verify transfer history
    history = asset_management.get_transfer_history(asset_id)
    assert len(history) == 2
    assert history[0][2] == user2.address  # First transfer to user2
    assert history[1][2] == user3.address  # Second transfer to user3


def test_deactivate_not_owner(asset_management, user1, user2):
    """Test that only owner can deactivate asset"""
    asset_id = 1
    
    # Register asset
    asset_management.register_asset(
        asset_id,
        "Test Asset",
        "Type",
        "hash",
        sender=user1
    )
    
    # Try to deactivate as non-owner
    with pytest.raises(Exception):
        asset_management.deactivate_asset(asset_id, sender=user2)


def test_pause_not_owner(asset_management, user1):
    """Test that only contract owner can pause"""
    with pytest.raises(Exception):
        asset_management.pause(sender=user1)


def test_total_assets_increment(asset_management, user1, user2):
    """Test that total_assets increments correctly"""
    assert asset_management.total_assets() == 0
    
    # Register first asset
    asset_management.register_asset(1, "Asset 1", "Type", "hash1", sender=user1)
    assert asset_management.total_assets() == 1
    
    # Register second asset
    asset_management.register_asset(2, "Asset 2", "Type", "hash2", sender=user2)
    assert asset_management.total_assets() == 2
    
    # Register third asset
    asset_management.register_asset(3, "Asset 3", "Type", "hash3", sender=user1)
    assert asset_management.total_assets() == 3

