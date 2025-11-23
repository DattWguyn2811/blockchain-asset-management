// IPFS Service - Xử lý upload và retrieve files từ IPFS qua Pinata

/**
 * Upload file lên IPFS thông qua Pinata
 * @param {File} file - File object từ input
 * @returns {Promise<string>} IPFS hash
 */
async function uploadFileToIPFS(file) {
    try {
        showLoading('Đang upload file lên IPFS...');
        
        const formData = new FormData();
        formData.append('file', file);
        
        const metadata = JSON.stringify({
            name: file.name,
            keyvalues: {
                uploadedBy: 'AssetManagementDApp',
                timestamp: Date.now(),
                size: file.size
            }
        });
        formData.append('pinataMetadata', metadata);
        
        const options = JSON.stringify({
            cidVersion: 1,
        });
        formData.append('pinataOptions', options);
        
        const response = await fetch(
            CONFIG.IPFS.PINATA_API_URL + '/pinning/pinFileToIPFS',
            {
                method: 'POST',
                headers: {
                    'pinata_api_key': CONFIG.IPFS.PINATA_API_KEY,
                    'pinata_secret_api_key': CONFIG.IPFS.PINATA_SECRET_KEY
                },
                body: formData
            }
        );
        
        if (!response.ok) {
            throw new Error('Upload thất bại: ' + response.statusText);
        }
        
        const data = await response.json();
        hideLoading();
        console.log('✅ File đã upload lên IPFS:', data.IpfsHash);
        return data.IpfsHash;
        
    } catch (error) {
        hideLoading();
        console.error('Lỗi khi upload file:', error);
        throw error;
    }
}

/**
 * Upload JSON metadata lên IPFS
 * @param {Object} jsonData - JSON object
 * @returns {Promise<string>} IPFS hash
 */
async function uploadJSONToIPFS(jsonData) {
    try {
        showLoading('Đang upload metadata lên IPFS...');
        
        const data = JSON.stringify({
            pinataContent: jsonData,
            pinataMetadata: {
                name: 'asset-metadata.json',
                keyvalues: {
                    type: 'metadata',
                    timestamp: Date.now()
                }
            },
            pinataOptions: {
                cidVersion: 1
            }
        });
        
        const response = await fetch(
            CONFIG.IPFS.PINATA_API_URL + '/pinning/pinJSONToIPFS',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'pinata_api_key': CONFIG.IPFS.PINATA_API_KEY,
                    'pinata_secret_api_key': CONFIG.IPFS.PINATA_SECRET_KEY
                },
                body: data
            }
        );
        
        if (!response.ok) {
            throw new Error('Upload metadata thất bại: ' + response.statusText);
        }
        
        const result = await response.json();
        hideLoading();
        console.log('✅ Metadata đã upload lên IPFS:', result.IpfsHash);
        return result.IpfsHash;
        
    } catch (error) {
        hideLoading();
        console.error('Lỗi khi upload JSON:', error);
        throw error;
    }
}

/**
 * Lấy URL để truy cập file trên IPFS
 * @param {string} hash - IPFS hash
 * @returns {string} Gateway URL
 */
function getIPFSUrl(hash) {
    return CONFIG.IPFS.GATEWAY_URL + hash;
}

/**
 * Lấy metadata từ IPFS
 * @param {string} hash - IPFS hash
 * @returns {Promise<Object>} Metadata object
 */
async function getMetadataFromIPFS(hash) {
    try {
        const url = getIPFSUrl(hash);
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Không thể lấy metadata từ IPFS');
        }
        
        const metadata = await response.json();
        return metadata;
        
    } catch (error) {
        console.error('Lỗi khi lấy metadata:', error);
        throw error;
    }
}

/**
 * Kiểm tra file có hợp lệ không
 * @param {File} file - File object
 * @param {number} maxSize - Max size in MB (default 10MB)
 * @returns {Object} {valid: boolean, error: string}
 */
function validateFile(file, maxSize = 10) {
    const maxSizeBytes = maxSize * 1024 * 1024;
    
    if (!file) {
        return { valid: false, error: 'Chưa chọn file' };
    }
    
    if (file.size > maxSizeBytes) {
        return { 
            valid: false, 
            error: `File quá lớn. Kích thước tối đa: ${maxSize}MB` 
        };
    }
    
    // Kiểm tra file type (có thể thêm các loại file khác)
    const allowedTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (!allowedTypes.includes(file.type)) {
        return { 
            valid: false, 
            error: 'Loại file không được hỗ trợ. Chỉ chấp nhận: ảnh (JPG, PNG, GIF), PDF, DOC, DOCX' 
        };
    }
    
    return { valid: true, error: null };
}

/**
 * Format file size
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted size
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Hiển thị preview của file (nếu là ảnh)
 * @param {File} file - File object
 * @param {string} elementId - ID của element để hiển thị preview
 */
function showFilePreview(file, elementId) {
    const previewElement = document.getElementById(elementId);
    if (!previewElement) return;
    
    if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            previewElement.innerHTML = `<img src="${e.target.result}" alt="Preview" style="max-width: 200px; max-height: 200px;">`;
            previewElement.style.display = 'block';
        };
        reader.readAsDataURL(file);
    } else {
        previewElement.innerHTML = `
            <div class="file-info">
                <p>📄 ${file.name}</p>
                <p>Kích thước: ${formatFileSize(file.size)}</p>
            </div>
        `;
        previewElement.style.display = 'block';
    }
}

