// Register Asset - Đăng ký tài sản mới

/**
 * Xử lý form đăng ký tài sản
 */
async function handleRegisterAsset(event) {
    event.preventDefault();
    
    try {
        // Kiểm tra đã kết nối ví chưa
        if (!currentAccount || !assetManagementContract) {
            showError('Vui lòng kết nối ví trước');
            return;
        }
        
        // Lấy dữ liệu từ form
        const assetId = document.getElementById('assetId').value;
        const name = document.getElementById('name').value;
        const assetType = document.getElementById('assetType').value;
        const description = document.getElementById('description').value;
        const fileInput = document.getElementById('assetFile');
        
        // Validation
        if (!assetId || !name || !assetType) {
            showError('Vui lòng điền đầy đủ thông tin bắt buộc');
            return;
        }
        
        if (parseInt(assetId) <= 0) {
            showError('Asset ID phải là số dương');
            return;
        }
        
        // Upload file lên IPFS (nếu có)
        let fileHash = '';
        if (fileInput.files.length > 0) {
            const file = fileInput.files[0];
            
            // Validate file
            const validation = validateFile(file);
            if (!validation.valid) {
                showError(validation.error);
                return;
            }
            
            showLoading('Đang upload file lên IPFS...');
            fileHash = await uploadFileToIPFS(file);
            console.log('File hash:', fileHash);
        }
        
        // Tạo metadata JSON
        const metadata = {
            name: name,
            assetType: assetType,
            description: description,
            fileHash: fileHash,
            registeredBy: currentAccount,
            registeredAt: new Date().toISOString(),
            version: '1.0'
        };
        
        // Upload metadata lên IPFS
        showLoading('Đang upload metadata lên IPFS...');
        const metadataHash = await uploadJSONToIPFS(metadata);
        console.log('Metadata hash:', metadataHash);
        
        // Gọi smart contract để đăng ký tài sản
        showLoading('Đang gửi transaction lên blockchain...');
        const tx = await assetManagementContract.registerAsset(
            assetId,
            name,
            assetType,
            metadataHash
        );
        
        showLoading('Đang chờ transaction được confirm...');
        const receipt = await tx.wait();
        
        hideLoading();
        
        // Hiển thị kết quả
        showSuccess('Đăng ký tài sản thành công!');
        displayRegistrationResult(assetId, tx.hash, metadataHash, receipt);
        
        // Reset form
        document.getElementById('registerForm').reset();
        document.getElementById('filePreview').style.display = 'none';
        
    } catch (error) {
        hideLoading();
        console.error('Lỗi khi đăng ký tài sản:', error);
        
        if (error.message.includes('Asset ID already exists')) {
            showError('Asset ID đã tồn tại. Vui lòng chọn ID khác.');
        } else if (error.message.includes('user rejected')) {
            showError('Bạn đã từ chối transaction');
        } else {
            showError('Lỗi: ' + error.message);
        }
    }
}

/**
 * Hiển thị kết quả đăng ký
 */
function displayRegistrationResult(assetId, txHash, metadataHash, receipt) {
    const resultDiv = document.getElementById('registrationResult');
    if (!resultDiv) return;
    
    const explorerUrl = CONFIG.NETWORK[CONFIG.CURRENT_NETWORK].blockExplorerUrls[0];
    const ipfsUrl = getIPFSUrl(metadataHash);
    
    resultDiv.innerHTML = `
        <div class="result-card success">
            <h3>✅ Đăng ký thành công!</h3>
            <div class="result-details">
                <p><strong>Asset ID:</strong> ${assetId}</p>
                <p><strong>Transaction Hash:</strong> 
                    <a href="${explorerUrl}/tx/${txHash}" target="_blank" rel="noopener">
                        ${formatAddress(txHash)}
                    </a>
                </p>
                <p><strong>IPFS Hash:</strong> 
                    <a href="${ipfsUrl}" target="_blank" rel="noopener">
                        ${metadataHash.substring(0, 20)}...
                    </a>
                </p>
                <p><strong>Gas Used:</strong> ${receipt.gasUsed.toString()}</p>
                <p><strong>Block Number:</strong> ${receipt.blockNumber}</p>
            </div>
            <button onclick="viewAsset(${assetId})" class="btn btn-primary">
                Xem thông tin tài sản
            </button>
        </div>
    `;
    resultDiv.style.display = 'block';
}

/**
 * Xử lý khi chọn file
 */
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    // Validate
    const validation = validateFile(file);
    if (!validation.valid) {
        showError(validation.error);
        event.target.value = ''; // Clear file input
        return;
    }
    
    // Show preview
    showFilePreview(file, 'filePreview');
    
    // Show file info
    const fileInfo = document.getElementById('fileInfo');
    if (fileInfo) {
        fileInfo.innerHTML = `
            <p>📎 ${file.name}</p>
            <p>📏 ${formatFileSize(file.size)}</p>
        `;
        fileInfo.style.display = 'block';
    }
}

// Đã xóa checkAssetIdAvailability() vì Asset ID giờ auto-generate

/**
 * Chuyển đến trang xem tài sản
 */
function viewAsset(assetId) {
    window.location.href = `verify.html?assetId=${assetId}`;
}

/**
 * Tự động load ID tiếp theo từ blockchain
 */
async function loadNextAssetId() {
    const assetIdInput = document.getElementById('assetId');
    const assetIdHelp = document.getElementById('assetIdHelp');
    
    if (!assetIdInput) return;
    
    try {
        // Hiển thị loading state
        assetIdInput.value = '';
        assetIdInput.placeholder = 'Đang tải...';
        if (assetIdHelp) {
            assetIdHelp.innerHTML = '🔄 Đang tải ID tiếp theo từ blockchain...';
            assetIdHelp.style.color = '#f59e0b'; // Orange
        }
        
        // Kết nối ví nếu chưa (không popup)
        if (!assetManagementContract) {
            // Try silent connection
            if (typeof window.ethereum !== 'undefined' && window.ethereum.selectedAddress) {
                try {
                    await connectWallet();
                } catch (error) {
                    // Silent fail, sẽ prompt later khi submit
                    console.log('Wallet not connected yet');
                }
            }
        }
        
        // Lấy total assets từ contract
        if (assetManagementContract) {
            const totalAssets = await assetManagementContract.totalAssets();
            const nextId = totalAssets.toNumber() + 1;
            
            // Fill vào input
            assetIdInput.value = nextId;
            assetIdInput.style.backgroundColor = '#f3f4f6';
            assetIdInput.style.cursor = 'not-allowed';
            
            // Update helper text
            if (assetIdHelp) {
                assetIdHelp.innerHTML = `✅ <strong>ID tự động:</strong> ${nextId} (Tổng số tài sản hiện tại: ${totalAssets})`;
                assetIdHelp.style.color = '#10b981'; // Green
            }
        } else {
            // Nếu chưa connect, để placeholder
            assetIdInput.placeholder = 'Kết nối ví để tải ID';
            if (assetIdHelp) {
                assetIdHelp.innerHTML = '⚠️ Vui lòng kết nối ví để hệ thống tự động gán ID';
                assetIdHelp.style.color = '#ef4444'; // Red
            }
        }
        
    } catch (error) {
        console.error('Lỗi khi load next asset ID:', error);
        assetIdInput.placeholder = 'Lỗi khi tải ID';
        if (assetIdHelp) {
            assetIdHelp.innerHTML = '❌ Không thể tải ID. Vui lòng thử lại.';
            assetIdHelp.style.color = '#ef4444';
        }
    }
}

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    // Form submit
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegisterAsset);
    }
    
    // File input
    const fileInput = document.getElementById('assetFile');
    if (fileInput) {
        fileInput.addEventListener('change', handleFileSelect);
    }
    
    // Asset ID - không còn cần check vì đã readonly
    // Asset ID check đã bị xóa vì giờ auto-generate
    
    // Connect wallet button - sau khi connect, load next ID
    const connectBtn = document.getElementById('connectWalletBtn');
    if (connectBtn) {
        connectBtn.addEventListener('click', async function() {
            await connectWallet();
            // Load next asset ID sau khi connect
            setTimeout(loadNextAssetId, 500);
        });
    }
    
    // Load next asset ID khi trang load
    setTimeout(loadNextAssetId, 1000);
});

