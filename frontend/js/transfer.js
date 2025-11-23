// Transfer Asset - Chuyển nhượng tài sản

/**
 * Xử lý form chuyển nhượng tài sản
 */
async function handleTransferAsset(event) {
    event.preventDefault();
    
    try {
        // Kiểm tra đã kết nối ví chưa
        if (!currentAccount || !assetManagementContract) {
            showError('Vui lòng kết nối ví trước');
            return;
        }
        
        // Lấy dữ liệu từ form
        const assetId = document.getElementById('transferAssetId').value;
        const newOwner = document.getElementById('newOwner').value;
        const note = document.getElementById('transferNote').value || '';
        
        // Validation
        if (!assetId || !newOwner) {
            showError('Vui lòng điền đầy đủ thông tin');
            return;
        }
        
        if (parseInt(assetId) <= 0) {
            showError('Asset ID không hợp lệ');
            return;
        }
        
        // Validate địa chỉ Ethereum
        if (!ethers.utils.isAddress(newOwner)) {
            showError('Địa chỉ người nhận không hợp lệ');
            return;
        }
        
        // Kiểm tra không thể chuyển cho chính mình
        if (newOwner.toLowerCase() === currentAccount.toLowerCase()) {
            showError('Không thể chuyển tài sản cho chính mình');
            return;
        }
        
        // Xác nhận từ người dùng
        const confirmMsg = `Bạn có chắc chắn muốn chuyển tài sản #${assetId} cho ${formatAddress(newOwner)}?`;
        if (!confirm(confirmMsg)) {
            return;
        }
        
        showLoading('Đang gửi transaction...');
        
        // Gọi smart contract
        const tx = await assetManagementContract.transferAsset(
            assetId,
            newOwner,
            note
        );
        
        showLoading('Đang chờ transaction được confirm...');
        const receipt = await tx.wait();
        
        hideLoading();
        
        // Hiển thị kết quả
        showSuccess('Chuyển nhượng thành công!');
        displayTransferResult(assetId, newOwner, tx.hash, receipt);
        
        // Reset form
        document.getElementById('transferForm').reset();
        
    } catch (error) {
        hideLoading();
        console.error('Lỗi khi chuyển nhượng:', error);
        
        if (error.message.includes('Not asset owner')) {
            showError('Bạn không phải chủ sở hữu của tài sản này');
        } else if (error.message.includes('Asset is not active')) {
            showError('Tài sản đã bị vô hiệu hóa');
        } else if (error.message.includes('Asset does not exist')) {
            showError('Tài sản không tồn tại');
        } else if (error.message.includes('user rejected')) {
            showError('Bạn đã từ chối transaction');
        } else {
            showError('Lỗi: ' + error.message);
        }
    }
}

/**
 * Hiển thị kết quả chuyển nhượng
 */
function displayTransferResult(assetId, newOwner, txHash, receipt) {
    const resultDiv = document.getElementById('transferResult');
    if (!resultDiv) return;
    
    const explorerUrl = CONFIG.NETWORK[CONFIG.CURRENT_NETWORK].blockExplorerUrls[0];
    
    resultDiv.innerHTML = `
        <div class="result-card success">
            <h3>✅ Chuyển nhượng thành công!</h3>
            <div class="result-details">
                <p><strong>Asset ID:</strong> ${assetId}</p>
                <p><strong>Chủ sở hữu mới:</strong> 
                    <a href="${explorerUrl}/address/${newOwner}" target="_blank" rel="noopener">
                        ${newOwner}
                    </a>
                </p>
                <p><strong>Transaction Hash:</strong> 
                    <a href="${explorerUrl}/tx/${txHash}" target="_blank" rel="noopener">
                        ${formatAddress(txHash)}
                    </a>
                </p>
                <p><strong>Gas Used:</strong> ${receipt.gasUsed.toString()}</p>
                <p><strong>Block Number:</strong> ${receipt.blockNumber}</p>
            </div>
            <div class="action-buttons">
                <button onclick="viewAssetDetails(${assetId})" class="btn btn-primary">
                    Xem chi tiết tài sản
                </button>
                <button onclick="transferAnother()" class="btn btn-secondary">
                    Chuyển tài sản khác
                </button>
            </div>
        </div>
    `;
    resultDiv.style.display = 'block';
}

/**
 * Load thông tin tài sản để hiển thị trước khi transfer
 */
async function loadAssetForTransfer() {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const assetId = urlParams.get('assetId');
        
        const assetIdInput = document.getElementById('transferAssetId');
        const assetIdHelp = document.getElementById('assetIdHelp');
        
        if (!assetId) {
            // Không có assetId trong URL → cho phép nhập
            if (assetIdInput) {
                assetIdInput.disabled = false;
                assetIdInput.placeholder = "Nhập ID tài sản";
            }
            if (assetIdHelp) {
                assetIdHelp.textContent = "Bạn phải là chủ sở hữu của tài sản này";
                assetIdHelp.style.color = '';
            }
            return;
        }
        
        // Có assetId trong URL → disable input và fill value
        if (assetIdInput) {
            assetIdInput.value = assetId;
            assetIdInput.disabled = true;
            assetIdInput.style.backgroundColor = '#f3f4f6';
            assetIdInput.style.cursor = 'not-allowed';
        }
        
        // Update helper text
        if (assetIdHelp) {
            assetIdHelp.innerHTML = '🔒 <strong>ID đã được chọn từ URL</strong> - không thể thay đổi';
            assetIdHelp.style.color = '#3b82f6';
        }
        
        // Kết nối ví nếu chưa
        if (!assetManagementContract) {
            await connectWallet();
        }
        
        showLoading('Đang tải thông tin tài sản...');
        
        // Lấy thông tin tài sản
        const asset = await assetManagementContract.assets(assetId);
        
        // Kiểm tra quyền sở hữu
        if (asset.owner.toLowerCase() !== currentAccount?.toLowerCase()) {
            hideLoading();
            showError('Bạn không phải chủ sở hữu của tài sản này');
            return;
        }
        
        hideLoading();
        
        // Hiển thị thông tin tài sản
        displayAssetPreview(assetId, asset);
        
    } catch (error) {
        hideLoading();
        console.error('Lỗi khi load asset:', error);
    }
}

/**
 * Hiển thị preview thông tin tài sản
 */
function displayAssetPreview(assetId, asset) {
    const previewDiv = document.getElementById('assetPreview');
    if (!previewDiv) return;
    
    const statusBadge = asset.isActive 
        ? '<span class="badge badge-success">Hoạt động</span>'
        : '<span class="badge badge-inactive">Không hoạt động</span>';
    
    previewDiv.innerHTML = `
        <div class="asset-preview-card">
            <h3>📦 Thông tin tài sản</h3>
            <div class="preview-details">
                <p><strong>ID:</strong> #${assetId}</p>
                <p><strong>Tên:</strong> ${asset.name}</p>
                <p><strong>Loại:</strong> ${asset.assetType}</p>
                <p><strong>Trạng thái:</strong> ${statusBadge}</p>
                <p><strong>Chủ sở hữu hiện tại:</strong> ${formatAddress(asset.owner)} (Bạn)</p>
            </div>
        </div>
    `;
    previewDiv.style.display = 'block';
}

/**
 * Kiểm tra địa chỉ người nhận có hợp lệ không
 */
function validateRecipientAddress() {
    const input = document.getElementById('newOwner');
    const feedback = document.getElementById('addressFeedback');
    
    if (!input || !feedback) return;
    
    const address = input.value.trim();
    
    if (!address) {
        feedback.style.display = 'none';
        input.classList.remove('error', 'success');
        return;
    }
    
    if (!ethers.utils.isAddress(address)) {
        feedback.textContent = '❌ Địa chỉ không hợp lệ';
        feedback.className = 'feedback error';
        input.classList.add('error');
        input.classList.remove('success');
    } else if (address.toLowerCase() === currentAccount?.toLowerCase()) {
        feedback.textContent = '❌ Không thể chuyển cho chính mình';
        feedback.className = 'feedback error';
        input.classList.add('error');
        input.classList.remove('success');
    } else {
        feedback.textContent = '✅ Địa chỉ hợp lệ';
        feedback.className = 'feedback success';
        input.classList.remove('error');
        input.classList.add('success');
    }
    
    feedback.style.display = 'block';
}

/**
 * Xem lịch sử chuyển nhượng của tài sản
 */
async function viewTransferHistory() {
    try {
        const assetId = document.getElementById('transferAssetId').value;
        
        if (!assetId) {
            showError('Vui lòng nhập Asset ID');
            return;
        }
        
        if (!assetManagementContract) {
            await connectWallet();
        }
        
        showLoading('Đang tải lịch sử...');
        
        const history = await assetManagementContract.getTransferHistory(assetId);
        
        hideLoading();
        
        displayHistoryModal(assetId, history);
        
    } catch (error) {
        hideLoading();
        console.error('Lỗi:', error);
        showError('Không thể lấy lịch sử: ' + error.message);
    }
}

/**
 * Hiển thị modal lịch sử chuyển nhượng
 */
function displayHistoryModal(assetId, history) {
    const modal = document.getElementById('historyModal');
    const content = document.getElementById('historyContent');
    
    if (!modal || !content) return;
    
    if (history.length === 0) {
        content.innerHTML = '<p>Chưa có lịch sử chuyển nhượng</p>';
    } else {
        let html = `<h4>Lịch sử chuyển nhượng Asset #${assetId}</h4><div class="history-list">`;
        
        for (let i = history.length - 1; i >= 0; i--) {
            const record = history[i];
            const date = new Date(Number(record.timestamp) * 1000).toLocaleString('vi-VN');
            
            html += `
                <div class="history-item">
                    <p><strong>Từ:</strong> ${formatAddress(record.from)}</p>
                    <p><strong>Đến:</strong> ${formatAddress(record.to)}</p>
                    <p><strong>Thời gian:</strong> ${date}</p>
                    ${record.note ? `<p><strong>Ghi chú:</strong> ${record.note}</p>` : ''}
                </div>
            `;
        }
        
        html += '</div>';
        content.innerHTML = html;
    }
    
    modal.style.display = 'block';
}

/**
 * Đóng modal
 */
function closeHistoryModal() {
    const modal = document.getElementById('historyModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

/**
 * Chuyển đến trang xem chi tiết
 */
function viewAssetDetails(assetId) {
    window.location.href = `verify.html?assetId=${assetId}`;
}

/**
 * Reset form để chuyển tài sản khác
 */
function transferAnother() {
    document.getElementById('transferForm').reset();
    document.getElementById('transferResult').style.display = 'none';
    document.getElementById('assetPreview').style.display = 'none';
    document.getElementById('transferAssetId').focus();
}

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    // Transfer form
    const transferForm = document.getElementById('transferForm');
    if (transferForm) {
        transferForm.addEventListener('submit', handleTransferAsset);
    }
    
    // Address validation
    const newOwnerInput = document.getElementById('newOwner');
    if (newOwnerInput) {
        newOwnerInput.addEventListener('input', validateRecipientAddress);
    }
    
    // Connect wallet button
    const connectBtn = document.getElementById('connectWalletBtn');
    if (connectBtn) {
        connectBtn.addEventListener('click', connectWallet);
    }
    
    // View history button
    const historyBtn = document.getElementById('viewHistoryBtn');
    if (historyBtn) {
        historyBtn.addEventListener('click', viewTransferHistory);
    }
    
    // Load asset if assetId in URL
    setTimeout(loadAssetForTransfer, 500);
    
    // Close modal when click outside
    window.addEventListener('click', function(event) {
        const modal = document.getElementById('historyModal');
        if (event.target === modal) {
            closeHistoryModal();
        }
    });
});

