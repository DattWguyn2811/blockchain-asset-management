// Input Validation Functions

/**
 * Validate asset registration inputs
 */
function validateAssetInput(name, description, value, location) {
    const errors = [];
    
    // Validate name
    if (!name || name.trim().length === 0) {
        errors.push('Tên tài sản không được để trống');
    } else if (name.trim().length < 3) {
        errors.push('Tên tài sản phải có ít nhất 3 ký tự');
    } else if (name.length > 100) {
        errors.push('Tên tài sản không được quá 100 ký tự');
    }
    
    // Validate description
    if (!description || description.trim().length === 0) {
        errors.push('Mô tả không được để trống');
    } else if (description.trim().length < 10) {
        errors.push('Mô tả phải có ít nhất 10 ký tự');
    } else if (description.length > 500) {
        errors.push('Mô tả không được quá 500 ký tự');
    }
    
    // Validate value
    if (!value) {
        errors.push('Giá trị tài sản không được để trống');
    } else {
        const numValue = parseFloat(value);
        if (isNaN(numValue)) {
            errors.push('Giá trị tài sản phải là số');
        } else if (numValue <= 0) {
            errors.push('Giá trị tài sản phải lớn hơn 0');
        } else if (numValue > Number.MAX_SAFE_INTEGER) {
            errors.push('Giá trị tài sản quá lớn');
        }
    }
    
    // Validate location
    if (!location || location.trim().length === 0) {
        errors.push('Vị trí không được để trống');
    } else if (location.trim().length < 3) {
        errors.push('Vị trí phải có ít nhất 3 ký tự');
    } else if (location.length > 200) {
        errors.push('Vị trí không được quá 200 ký tự');
    }
    
    return {
        isValid: errors.length === 0,
        errors: errors
    };
}

/**
 * Validate file upload
 */
function validateFile(file) {
    const errors = [];
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    const ALLOWED_TYPES = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'image/webp',
        'application/pdf'
    ];
    
    if (!file) {
        errors.push('Vui lòng chọn file');
        return { isValid: false, errors };
    }
    
    // Check file size
    if (file.size > MAX_FILE_SIZE) {
        errors.push(`File quá lớn. Kích thước tối đa: ${MAX_FILE_SIZE / 1024 / 1024}MB`);
    }
    
    // Check file type
    if (!ALLOWED_TYPES.includes(file.type)) {
        errors.push('Chỉ chấp nhận file: JPG, PNG, GIF, WEBP, PDF');
    }
    
    // Check file name
    if (file.name.length > 255) {
        errors.push('Tên file quá dài');
    }
    
    return {
        isValid: errors.length === 0,
        errors: errors,
        fileInfo: {
            name: file.name,
            size: (file.size / 1024).toFixed(2) + ' KB',
            type: file.type
        }
    };
}

/**
 * Validate Ethereum address
 */
function validateEthereumAddress(address) {
    const errors = [];
    
    if (!address || address.trim().length === 0) {
        errors.push('Địa chỉ không được để trống');
    } else if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
        errors.push('Địa chỉ Ethereum không hợp lệ (phải bắt đầu bằng 0x và có 42 ký tự)');
    }
    
    return {
        isValid: errors.length === 0,
        errors: errors
    };
}

/**
 * Validate asset ID
 */
function validateAssetId(assetId) {
    const errors = [];
    
    if (!assetId && assetId !== 0) {
        errors.push('Asset ID không được để trống');
    } else {
        const numId = parseInt(assetId);
        if (isNaN(numId)) {
            errors.push('Asset ID phải là số');
        } else if (numId < 0) {
            errors.push('Asset ID phải >= 0');
        }
    }
    
    return {
        isValid: errors.length === 0,
        errors: errors
    };
}

/**
 * Validate transfer reason
 */
function validateTransferReason(reason) {
    const errors = [];
    
    if (!reason || reason.trim().length === 0) {
        errors.push('Lý do chuyển nhượng không được để trống');
    } else if (reason.trim().length < 5) {
        errors.push('Lý do chuyển nhượng phải có ít nhất 5 ký tự');
    } else if (reason.length > 200) {
        errors.push('Lý do chuyển nhượng không được quá 200 ký tự');
    }
    
    return {
        isValid: errors.length === 0,
        errors: errors
    };
}

/**
 * Display validation errors
 */
function displayValidationErrors(errors) {
    if (errors.length === 0) return;
    
    const errorMessage = errors.join('\n• ');
    showError('Lỗi nhập liệu:\n• ' + errorMessage);
}

/**
 * Preview image file before upload
 */
function previewImage(file, previewElementId) {
    if (!file || !file.type.startsWith('image/')) {
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const preview = document.getElementById(previewElementId);
        if (preview) {
            if (preview.tagName === 'IMG') {
                preview.src = e.target.result;
                preview.style.display = 'block';
            } else {
                preview.innerHTML = `<img src="${e.target.result}" alt="Preview" style="max-width: 300px; max-height: 300px; border-radius: 8px;">`;
                preview.style.display = 'block';
            }
        }
    };
    reader.readAsDataURL(file);
}

/**
 * Format file size for display
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Sanitize input to prevent XSS
 */
function sanitizeInput(input) {
    if (typeof input !== 'string') return input;
    
    const div = document.createElement('div');
    div.textContent = input;
    return div.innerHTML;
}

