// Verify Asset - Xác minh quyền sở hữu tài sản

/**
 * Xử lý form xác minh tài sản
 */
async function handleVerifyAsset(event) {
    if (event) event.preventDefault();
    
    try {
        // Lấy asset ID từ form hoặc URL parameter
        let assetId = document.getElementById('verifyAssetId')?.value;
        
        if (!assetId) {
            const urlParams = new URLSearchParams(window.location.search);
            assetId = urlParams.get('assetId');
        }
        
        if (!assetId) {
            showError('Vui lòng nhập Asset ID');
            return;
        }
        
        // Kết nối ví nếu chưa kết nối
        if (!assetManagementContract) {
            await connectWallet();
        }
        
        showLoading('Đang xác minh tài sản...');
        
        // Gọi smart contract để xác minh
        const [owner, name, assetType, createdAt, isActive] = 
            await assetManagementContract.verifyOwnership(assetId);
        
        // Lấy thông tin chi tiết từ contract
        const asset = await assetManagementContract.assets(assetId);
        
        // Lấy metadata từ IPFS
        let metadata = null;
        try {
            metadata = await getMetadataFromIPFS(asset.ipfsHash);
        } catch (error) {
            console.error('Không thể lấy metadata từ IPFS:', error);
        }
        
        hideLoading();
        
        // Hiển thị kết quả
        displayAssetInfo({
            assetId,
            owner,
            name,
            assetType,
            createdAt,
            isActive,
            ipfsHash: asset.ipfsHash,
            lastTransferredAt: asset.lastTransferredAt,
            metadata
        });
        
        // Lấy và hiển thị lịch sử chuyển nhượng
        await loadTransferHistory(assetId);
        
        showSuccess('Xác minh thành công!');
        
    } catch (error) {
        hideLoading();
        console.error('Lỗi khi xác minh:', error);
        
        if (error.message.includes('Asset does not exist')) {
            showError('Tài sản không tồn tại');
            displayNotFound();
        } else {
            showError('Lỗi: ' + error.message);
        }
    }
}

/**
 * Hiển thị thông tin tài sản
 */
function displayAssetInfo(asset) {
    const resultDiv = document.getElementById('verifyResult');
    if (!resultDiv) return;
    
    const statusBadge = asset.isActive 
        ? '<span class="badge badge-success">Hoạt động</span>'
        : '<span class="badge badge-inactive">Không hoạt động</span>';
    
    const createdDate = new Date(Number(asset.createdAt) * 1000).toLocaleString('vi-VN');
    const lastTransferDate = asset.lastTransferredAt > 0 
        ? new Date(Number(asset.lastTransferredAt) * 1000).toLocaleString('vi-VN')
        : 'Chưa chuyển nhượng';
    
    const ipfsUrl = getIPFSUrl(asset.ipfsHash);
    const explorerUrl = CONFIG.NETWORK[CONFIG.CURRENT_NETWORK].blockExplorerUrls[0];
    
    let metadataSection = '';
    if (asset.metadata) {
        metadataSection = `
            <div class="metadata-section">
                <h4>📝 Thông tin chi tiết</h4>
                <p><strong>Mô tả:</strong> ${asset.metadata.description || 'Không có'}</p>
                ${asset.metadata.fileHash ? `
                    <p><strong>File đính kèm:</strong> 
                        <a href="${getIPFSUrl(asset.metadata.fileHash)}" target="_blank" rel="noopener">
                            Xem file trên IPFS
                        </a>
                    </p>
                ` : ''}
            </div>
        `;
    }
    
    resultDiv.innerHTML = `
        <div class="asset-card">
            <div class="asset-header">
                <h2>${asset.name} ${statusBadge}</h2>
                <p class="asset-id">ID: #${asset.assetId}</p>
            </div>
            
            <div class="asset-body">
                <div class="info-grid">
                    <div class="info-item">
                        <label>👤 Chủ sở hữu:</label>
                        <a href="${explorerUrl}/address/${asset.owner}" target="_blank" rel="noopener">
                            ${asset.owner}
                        </a>
                        ${asset.owner.toLowerCase() === currentAccount?.toLowerCase() 
                            ? '<span class="badge badge-primary">Bạn</span>' 
                            : ''}
                    </div>
                    
                    <div class="info-item">
                        <label>📂 Loại tài sản:</label>
                        <span>${asset.assetType}</span>
                    </div>
                    
                    <div class="info-item">
                        <label>📅 Ngày đăng ký:</label>
                        <span>${createdDate}</span>
                    </div>
                    
                    <div class="info-item">
                        <label>🔄 Chuyển nhượng gần nhất:</label>
                        <span>${lastTransferDate}</span>
                    </div>
                    
                    <div class="info-item">
                        <label>📎 IPFS Hash:</label>
                        <a href="${ipfsUrl}" target="_blank" rel="noopener" title="${asset.ipfsHash}">
                            ${asset.ipfsHash.substring(0, 20)}...
                        </a>
                    </div>
                </div>
                
                ${metadataSection}
                
                ${asset.owner.toLowerCase() === currentAccount?.toLowerCase() ? `
                    <div class="action-buttons">
                        <button onclick="goToTransfer(${asset.assetId})" class="btn btn-primary">
                            Chuyển nhượng tài sản
                        </button>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
    
    resultDiv.style.display = 'block';
}

/**
 * Hiển thị thông báo không tìm thấy
 */
function displayNotFound() {
    const resultDiv = document.getElementById('verifyResult');
    if (!resultDiv) return;
    
    resultDiv.innerHTML = `
        <div class="not-found">
            <h3>❌ Không tìm thấy tài sản</h3>
            <p>Asset ID này không tồn tại trong hệ thống.</p>
        </div>
    `;
    resultDiv.style.display = 'block';
}

/**
 * Lấy và hiển thị lịch sử chuyển nhượng
 */
async function loadTransferHistory(assetId) {
    try {
        const historyDiv = document.getElementById('transferHistory');
        if (!historyDiv) return;
        
        const history = await assetManagementContract.getTransferHistory(assetId);
        
        if (history.length === 0) {
            historyDiv.innerHTML = `
                <div class="history-empty">
                    <p>Chưa có lịch sử chuyển nhượng</p>
                </div>
            `;
        } else {
            let historyHTML = '<h3>📜 Lịch sử chuyển nhượng</h3><div class="history-list">';
            
            for (let i = history.length - 1; i >= 0; i--) {
                const record = history[i];
                const date = new Date(Number(record.timestamp) * 1000).toLocaleString('vi-VN');
                
                historyHTML += `
                    <div class="history-item">
                        <div class="history-number">#${history.length - i}</div>
                        <div class="history-content">
                            <p class="history-addresses">
                                <strong>Từ:</strong> ${formatAddress(record.from)} 
                                → 
                                <strong>Đến:</strong> ${formatAddress(record.to)}
                            </p>
                            <p class="history-time">⏰ ${date}</p>
                            ${record.note ? `<p class="history-note">📝 ${record.note}</p>` : ''}
                        </div>
                    </div>
                `;
            }
            
            historyHTML += '</div>';
            historyDiv.innerHTML = historyHTML;
        }
        
        historyDiv.style.display = 'block';
        
        // Scroll to history section
        setTimeout(() => {
            historyDiv.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'start'
            });
        }, 300);
        
    } catch (error) {
        console.error('Lỗi khi lấy lịch sử:', error);
    }
}

/**
 * Lấy danh sách tài sản của một owner
 */
async function getOwnerAssets(event) {
    if (event) event.preventDefault();
    
    try {
        let ownerAddress = document.getElementById('ownerAddress')?.value;
        
        if (!ownerAddress) {
            // Nếu không nhập address, lấy của current user
            if (!currentAccount) {
                showError('Vui lòng kết nối ví hoặc nhập địa chỉ owner');
                return;
            }
            ownerAddress = currentAccount;
        }
        
        // Validate address (ethers v5)
        if (!ethers.utils.isAddress(ownerAddress)) {
            showError('Địa chỉ không hợp lệ');
            return;
        }
        
        showLoading('Đang tải danh sách tài sản...');
        
        const assetIds = await assetManagementContract.getAssetsByOwner(ownerAddress);
        
        hideLoading();
        
        // Hiển thị danh sách
        await displayOwnerAssets(ownerAddress, assetIds);
        
        // Scroll to result section
        setTimeout(() => {
            const resultSection = document.getElementById('ownerAssetsResult');
            if (resultSection && resultSection.style.display !== 'none') {
                resultSection.scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'start'
                });
            }
        }, 300);
        
    } catch (error) {
        hideLoading();
        console.error('Lỗi:', error);
        showError('Lỗi: ' + error.message);
    }
}

/**
 * Hiển thị danh sách tài sản của owner
 */
async function displayOwnerAssets(owner, assetIds) {
    const resultDiv = document.getElementById('ownerAssetsResult');
    if (!resultDiv) return;
    
    if (assetIds.length === 0) {
        resultDiv.innerHTML = `
            <div class="no-assets">
                <p>Địa chỉ này chưa có tài sản nào</p>
            </div>
        `;
        resultDiv.style.display = 'block';
        return;
    }
    
    let html = `
        <h3>📦 Danh sách tài sản (${assetIds.length})</h3>
        <p class="owner-info">Owner: ${owner}</p>
        <div class="assets-grid">
    `;
    
    for (const assetId of assetIds) {
        try {
            const asset = await assetManagementContract.assets(assetId);
            const statusBadge = asset.isActive 
                ? '<span class="badge badge-success">Active</span>'
                : '<span class="badge badge-inactive">Inactive</span>';
            
            html += `
                <div class="asset-item">
                    <h4>${asset.name} ${statusBadge}</h4>
                    <p><strong>ID:</strong> ${assetId.toString()}</p>
                    <p><strong>Loại:</strong> ${asset.assetType}</p>
                    <button onclick="handleVerifyAssetById(${assetId.toString()})" class="btn btn-sm">
                        Xem chi tiết
                    </button>
                </div>
            `;
        } catch (error) {
            console.error('Lỗi khi lấy thông tin asset:', assetId, error);
        }
    }
    
    html += '</div>';
    resultDiv.innerHTML = html;
    resultDiv.style.display = 'block';
}

/**
 * Xác minh asset theo ID (helper function)
 */
async function handleVerifyAssetById(assetId) {
    document.getElementById('verifyAssetId').value = assetId;
    await handleVerifyAsset();
    
    // Scroll to result section
    setTimeout(() => {
        const resultSection = document.getElementById('verifyResult');
        if (resultSection && resultSection.style.display !== 'none') {
            resultSection.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'start'
            });
        }
    }, 300);
}

/**
 * Chuyển đến trang transfer
 */
function goToTransfer(assetId) {
    window.location.href = `transfer.html?assetId=${assetId}`;
}

// ============================================
// UPDATE FEATURE - COMMENTED OUT
// Chức năng cập nhật đã bị vô hiệu hóa
// Để khôi phục: uncomment code dưới đây
// ============================================

/*
async function updateAsset(assetId) {
    try {
        if (!assetManagementContract) {
            showError('Vui lòng kết nối ví trước');
            return;
        }
        
        showLoading('Đang tải thông tin tài sản...');
        const asset = await assetManagementContract.assets(assetId);
        hideLoading();
        
        const modal = createUpdateModal(assetId, asset);
        document.body.appendChild(modal);
        
        setTimeout(() => modal.classList.add('show'), 10);
        
    } catch (error) {
        hideLoading();
        console.error('Error in updateAsset:', error);
        showError('Lỗi: ' + error.message);
    }
}

function createUpdateModal(assetId, asset) {
    const modal = document.createElement('div');
    modal.className = 'update-modal';
    modal.id = 'updateAssetModal';
    
    const currentIPFSUrl = getIPFSUrl(asset.ipfsHash);
    
    modal.innerHTML = `
        <div class="modal-overlay"></div>
        <div class="modal-content">
            <div class="modal-header">
                <h2>🔄 Cập nhật Tài liệu Tài sản</h2>
                <button class="modal-close" onclick="closeUpdateModal()">&times;</button>
            </div>
            
            <div class="modal-body">
                <div class="current-info">
                    <h3>📄 Thông tin hiện tại</h3>
                    <div class="info-row">
                        <label>Tên tài sản:</label>
                        <span><strong>${asset.name}</strong></span>
                    </div>
                    <div class="info-row">
                        <label>Loại:</label>
                        <span>${asset.assetType}</span>
                    </div>
                    <div class="info-row">
                        <label>IPFS Hash:</label>
                        <span class="ipfs-hash" title="${asset.ipfsHash}">
                            ${asset.ipfsHash.substring(0, 20)}...
                        </span>
                    </div>
                    <div class="info-row">
                        <label>File hiện tại:</label>
                        <a href="${currentIPFSUrl}" target="_blank" rel="noopener" class="btn btn-sm btn-secondary">
                            👁️ Xem file trên IPFS
                        </a>
                    </div>
                </div>
                
                <div class="divider"></div>
                
                <div class="new-file-section">
                    <h3>📎 Chọn file mới</h3>
                    <div class="file-input-wrapper">
                        <input type="file" id="updateFileInput" accept="image/*,application/pdf" class="file-input">
                        <label for="updateFileInput" class="file-input-label">
                            <span class="file-icon">📁</span>
                            <span class="file-text">Click để chọn file</span>
                        </label>
                    </div>
                    <small class="form-help">Hỗ trợ: Hình ảnh (JPG, PNG, GIF) và PDF. Tối đa 10MB</small>
                    
                    <div id="filePreview" style="display: none;">
                        <div class="file-preview-card">
                            <h4>✓ File đã chọn:</h4>
                            <div class="info-row">
                                <label>Tên:</label>
                                <span id="previewFileName"></span>
                            </div>
                            <div class="info-row">
                                <label>Kích thước:</label>
                                <span id="previewFileSize"></span>
                            </div>
                            <div class="info-row">
                                <label>Loại:</label>
                                <span id="previewFileType"></span>
                            </div>
                            <div id="imagePreview" style="display: none; margin-top: 1rem;">
                                <img src="" alt="Preview" style="max-width: 100%; max-height: 200px; border-radius: 8px;">
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="warning-box">
                    <strong>⚠️ Lưu ý:</strong>
                    <ul>
                        <li>File mới sẽ thay thế hoàn toàn file hiện tại trên IPFS</li>
                        <li>Giao dịch sẽ tốn phí gas (ETH)</li>
                        <li>Hành động này không thể hoàn tác</li>
                    </ul>
                </div>
            </div>
            
            <div class="modal-footer">
                <button class="btn btn-secondary" onclick="closeUpdateModal()">
                    ❌ Hủy bỏ
                </button>
                <button id="confirmUpdateBtn" class="btn btn-primary" disabled>
                    ✅ Xác nhận cập nhật
                </button>
            </div>
        </div>
    `;
    
    setTimeout(() => {
        const fileInput = document.getElementById('updateFileInput');
        const confirmBtn = document.getElementById('confirmUpdateBtn');
        
        if (fileInput) {
            fileInput.addEventListener('change', function(e) {
                handleFilePreview(e.target.files[0], confirmBtn);
            });
        }
        
        if (confirmBtn) {
            confirmBtn.addEventListener('click', function() {
                const file = fileInput.files[0];
                if (file) {
                    processUpdateAsset(assetId, file);
                }
            });
        }
    }, 100);
    
    return modal;
}

function handleFilePreview(file, confirmBtn) {
    if (!file) {
        document.getElementById('filePreview').style.display = 'none';
        confirmBtn.disabled = true;
        return;
    }
    
    if (typeof validateFile === 'function') {
        const validation = validateFile(file);
        if (!validation.isValid) {
            displayValidationErrors(validation.errors);
            document.getElementById('updateFileInput').value = '';
            return;
        }
    }
    
    document.getElementById('filePreview').style.display = 'block';
    document.getElementById('previewFileName').textContent = file.name;
    document.getElementById('previewFileSize').textContent = (file.size / 1024).toFixed(2) + ' KB';
    document.getElementById('previewFileType').textContent = file.type;
    
    if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const imgPreview = document.getElementById('imagePreview');
            imgPreview.style.display = 'block';
            imgPreview.querySelector('img').src = e.target.result;
        };
        reader.readAsDataURL(file);
    } else {
        document.getElementById('imagePreview').style.display = 'none';
    }
    
    confirmBtn.disabled = false;
}

async function processUpdateAsset(assetId, file) {
    try {
        showLoading('Đang upload file lên IPFS...');
        
        const ipfsHash = await uploadFileToIPFS(file);
        
        if (!ipfsHash) {
            hideLoading();
            showError('Upload IPFS thất bại');
            return;
        }
        
        showLoading('Đang cập nhật thông tin trên blockchain...');
        
        const tx = await assetManagementContract.updateAssetIPFS(assetId, ipfsHash);
        
        showLoading('Đang chờ xác nhận transaction...');
        
        const receipt = await tx.wait();
        
        hideLoading();
        closeUpdateModal();
        
        showSuccess(`✅ Cập nhật thành công!\n\nIPFS Hash mới: ${ipfsHash}\nTransaction: ${receipt.transactionHash}`);
        
        setTimeout(() => {
            window.location.reload();
        }, 2000);
        
    } catch (error) {
        hideLoading();
        console.error('Error updating asset:', error);
        
        if (error.code === 4001) {
            showError('Bạn đã từ chối transaction');
        } else if (error.message.includes('Only owner')) {
            showError('Chỉ chủ sở hữu mới có thể cập nhật');
        } else if (error.message.includes('insufficient funds')) {
            showError('Không đủ ETH để thực hiện transaction');
        } else {
            showError('Lỗi: ' + error.message);
        }
    }
}

function closeUpdateModal() {
    const modal = document.getElementById('updateAssetModal');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(modal);
        }, 300);
    }
}
*/

// ============================================
// END OF COMMENTED UPDATE FEATURE
// ============================================

// Expose functions to global scope for inline onclick handlers
window.handleVerifyAssetById = handleVerifyAssetById;
window.goToTransfer = goToTransfer;
// window.updateAsset = updateAsset; // DISABLED - Update feature removed
// window.closeUpdateModal = closeUpdateModal; // DISABLED - Update feature removed

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    // Verify form
    const verifyForm = document.getElementById('verifyForm');
    if (verifyForm) {
        verifyForm.addEventListener('submit', handleVerifyAsset);
    }
    
    // Owner assets form
    const ownerForm = document.getElementById('ownerAssetsForm');
    if (ownerForm) {
        ownerForm.addEventListener('submit', getOwnerAssets);
    }
    
    // Connect wallet button
    const connectBtn = document.getElementById('connectWalletBtn');
    if (connectBtn) {
        connectBtn.addEventListener('click', connectWallet);
    }
    
    // Check for assetId in URL
    const urlParams = new URLSearchParams(window.location.search);
    const assetId = urlParams.get('assetId');
    if (assetId) {
        document.getElementById('verifyAssetId').value = assetId;
        // Auto verify if assetId in URL
        setTimeout(() => handleVerifyAsset(), 1000);
    }
    
    // Check for owner in URL (for viewing owner's assets)
    const owner = urlParams.get('owner');
    if (owner) {
        document.getElementById('ownerAddress').value = owner;
        // Auto load owner assets if owner in URL
        setTimeout(() => getOwnerAssets(), 1000);
    }
});

