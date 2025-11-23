// Web3 Provider và Wallet Management

let provider = null;
let signer = null;
let assetManagementContract = null;
let assetNFTContract = null;
let currentAccount = null;

/**
 * Kiểm tra MetaMask đã cài đặt chưa
 */
function checkMetaMaskInstalled() {
    if (typeof window.ethereum === 'undefined') {
        showError('MetaMask chưa được cài đặt. Vui lòng cài đặt MetaMask extension.');
        return false;
    }
    return true;
}

/**
 * Kết nối với MetaMask wallet
 */
async function connectWallet() {
    try {
        if (!checkMetaMaskInstalled()) {
            return null;
        }

        // Request account access
        const accounts = await window.ethereum.request({ 
            method: 'eth_requestAccounts' 
        });
        
        if (accounts.length === 0) {
            showError('Không có tài khoản nào được chọn');
            return null;
        }

        currentAccount = accounts[0];
        
        // Initialize provider (ethers v5)
        provider = new ethers.providers.Web3Provider(window.ethereum);
        signer = provider.getSigner();
        
        // Initialize contracts
        assetManagementContract = new ethers.Contract(
            CONFIG.CONTRACTS.ASSET_MANAGEMENT,
            CONTRACT_ABI.ASSET_MANAGEMENT,
            signer
        );
        
        assetNFTContract = new ethers.Contract(
            CONFIG.CONTRACTS.ASSET_NFT,
            CONTRACT_ABI.ASSET_NFT,
            signer
        );
        
        // Kiểm tra network
        await checkAndSwitchNetwork();
        
        // Update UI
        updateAccountDisplay(currentAccount);
        
        console.log('✅ Đã kết nối ví:', currentAccount);
        return { provider, signer, assetManagementContract, assetNFTContract, currentAccount };
        
    } catch (error) {
        console.error('Lỗi khi kết nối ví:', error);
        showError('Lỗi kết nối ví: ' + error.message);
        return null;
    }
}

/**
 * Kiểm tra và chuyển sang network đúng
 */
async function checkAndSwitchNetwork() {
    try {
        const network = await provider.getNetwork();
        const chainIdNum = typeof network.chainId === 'number' ? network.chainId : network.chainId.toNumber();
        const currentChainId = '0x' + chainIdNum.toString(16);
        const targetNetwork = CONFIG.NETWORK[CONFIG.CURRENT_NETWORK];
        
        if (currentChainId !== targetNetwork.chainId) {
            try {
                await window.ethereum.request({
                    method: 'wallet_switchEthereumChain',
                    params: [{ chainId: targetNetwork.chainId }],
                });
            } catch (switchError) {
                // Network chưa được thêm, thử thêm mới
                if (switchError.code === 4902) {
                    await window.ethereum.request({
                        method: 'wallet_addEthereumChain',
                        params: [targetNetwork],
                    });
                } else {
                    throw switchError;
                }
            }
        }
    } catch (error) {
        console.error('Lỗi khi chuyển network:', error);
        showError('Vui lòng chuyển sang ' + CONFIG.CURRENT_NETWORK + ' network');
    }
}

/**
 * Cập nhật hiển thị địa chỉ ví
 */
function updateAccountDisplay(account) {
    const accountElements = document.querySelectorAll('.wallet-address');
    const connectButtons = document.querySelectorAll('.connect-wallet-btn');
    
    accountElements.forEach(el => {
        el.textContent = formatAddress(account);
        el.style.display = 'inline';
    });
    
    connectButtons.forEach(btn => {
        btn.textContent = '🔌 Ngắt kết nối';
        btn.disabled = false; // Enable để có thể click disconnect
        btn.classList.add('connected');
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-secondary');
        
        // Remove old listener nếu có
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);
        
        // Add disconnect listener
        newBtn.addEventListener('click', function(e) {
            e.preventDefault();
            if (confirm('Bạn có chắc muốn ngắt kết nối ví?\n\nLưu ý: Bạn cũng có thể switch account trực tiếp trong MetaMask mà không cần disconnect.')) {
                disconnectWallet();
                showInfo('Đã ngắt kết nối ví');
            }
        });
    });
}

/**
 * Format địa chỉ Ethereum (rút gọn)
 */
function formatAddress(address) {
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
}

/**
 * Lấy thông tin số dư
 */
async function getBalance(address) {
    try {
        const balance = await provider.getBalance(address);
        return ethers.utils.formatEther(balance);
    } catch (error) {
        console.error('Lỗi khi lấy số dư:', error);
        return '0';
    }
}

/**
 * Ngắt kết nối ví
 */
function disconnectWallet() {
    provider = null;
    signer = null;
    assetManagementContract = null;
    assetNFTContract = null;
    currentAccount = null;
    
    const accountElements = document.querySelectorAll('.wallet-address');
    const connectButtons = document.querySelectorAll('.connect-wallet-btn');
    
    accountElements.forEach(el => {
        el.style.display = 'none';
        el.textContent = '';
    });
    
    connectButtons.forEach(btn => {
        btn.textContent = 'Kết nối ví';
        btn.disabled = false;
        btn.classList.remove('connected');
        btn.classList.remove('btn-secondary');
        btn.classList.add('btn-primary');
        
        // Remove old listener
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);
        
        // Add connect listener
        newBtn.addEventListener('click', async function(e) {
            e.preventDefault();
            await connectWallet();
        });
    });
    
    console.log('🔌 Disconnected wallet');
}

/**
 * Auto-reconnect wallet on page load (silent mode)
 */
async function autoConnectWallet() {
    try {
        if (typeof window.ethereum === 'undefined') {
            return;
        }
        
        // Kiểm tra xem có account nào đã connected không (không popup)
        const accounts = await window.ethereum.request({ 
            method: 'eth_accounts' 
        });
        
        if (accounts.length > 0) {
            // Có account đã connected → Tự động kết nối lại
            console.log('🔄 Auto-reconnecting wallet...');
            
            currentAccount = accounts[0];
            
            // Initialize provider (ethers v5)
            provider = new ethers.providers.Web3Provider(window.ethereum);
            signer = provider.getSigner();
            
            // Initialize contracts
            assetManagementContract = new ethers.Contract(
                CONFIG.CONTRACTS.ASSET_MANAGEMENT,
                CONTRACT_ABI.ASSET_MANAGEMENT,
                signer
            );
            
            assetNFTContract = new ethers.Contract(
                CONFIG.CONTRACTS.ASSET_NFT,
                CONTRACT_ABI.ASSET_NFT,
                signer
            );
            
            // Update UI
            updateAccountDisplay(currentAccount);
            
            console.log('✅ Auto-connected:', formatAddress(currentAccount));
        } else {
            console.log('ℹ️ No wallet connected. Click "Kết nối ví" to connect.');
        }
    } catch (error) {
        console.log('Auto-connect skipped:', error.message);
    }
}

// Event listeners cho MetaMask
if (typeof window.ethereum !== 'undefined') {
    // Lắng nghe sự thay đổi tài khoản
    window.ethereum.on('accountsChanged', function (accounts) {
        console.log('🔄 Account changed, reloading...');
        if (accounts.length === 0) {
            // Disconnect và reload
            disconnectWallet();
            showInfo('Ví đã bị ngắt kết nối');
            setTimeout(() => window.location.reload(), 500);
        } else {
            // Account changed, reload để refresh data
            showInfo('Đang chuyển sang tài khoản: ' + formatAddress(accounts[0]));
            setTimeout(() => window.location.reload(), 500);
        }
    });

    // Lắng nghe sự thay đổi network
    window.ethereum.on('chainChanged', function (chainId) {
        console.log('Network đã thay đổi:', chainId);
        window.location.reload();
    });
    
    // Auto-connect khi page load
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', autoConnectWallet);
    } else {
        // DOMContentLoaded đã fired rồi, connect ngay
        autoConnectWallet();
    }
}

// Utility functions for UI notifications
function showError(message) {
    console.error(message);
    const alertDiv = document.getElementById('alert-message');
    if (alertDiv) {
        alertDiv.className = 'alert alert-error';
        alertDiv.textContent = '❌ ' + message;
        alertDiv.style.display = 'block';
        setTimeout(() => alertDiv.style.display = 'none', 5000);
    } else {
        alert('Lỗi: ' + message);
    }
}

function showSuccess(message) {
    console.log(message);
    const alertDiv = document.getElementById('alert-message');
    if (alertDiv) {
        alertDiv.className = 'alert alert-success';
        alertDiv.textContent = '✅ ' + message;
        alertDiv.style.display = 'block';
        setTimeout(() => alertDiv.style.display = 'none', 5000);
    }
}

function showInfo(message) {
    console.log(message);
    const alertDiv = document.getElementById('alert-message');
    if (alertDiv) {
        alertDiv.className = 'alert alert-info';
        alertDiv.textContent = 'ℹ️ ' + message;
        alertDiv.style.display = 'block';
        setTimeout(() => alertDiv.style.display = 'none', 3000);
    }
}

function showLoading(message = 'Đang xử lý...') {
    const loadingDiv = document.getElementById('loading-spinner');
    if (loadingDiv) {
        loadingDiv.textContent = message;
        loadingDiv.style.display = 'block';
    }
    // Thêm loading cursor cho toàn bộ trang
    document.body.classList.add('loading-cursor');
}

function hideLoading() {
    const loadingDiv = document.getElementById('loading-spinner');
    if (loadingDiv) {
        loadingDiv.style.display = 'none';
    }
    // Xóa loading cursor
    document.body.classList.remove('loading-cursor');
}

