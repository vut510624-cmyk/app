document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const loginForm = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const togglePasswordBtn = document.getElementById('togglePassword');
    const submitBtn = document.getElementById('submitBtn');
    const rememberCheckbox = document.getElementById('remember');
    const forgotPasswordLink = document.getElementById('forgotPasswordLink');
    const forgotPasswordModal = document.getElementById('forgotPasswordModal');
    const closeModalBtn = document.getElementById('closeModal');
    const recoveryEmailInput = document.getElementById('recoveryEmail');
    const sendRecoveryBtn = document.getElementById('sendRecoveryBtn');
    const recoverySuccess = document.getElementById('recoverySuccess');
    const formContainer = document.querySelector('.form-container');
    const successMessage = document.getElementById('successMessage');
    const userInfo = document.getElementById('userInfo');
    const progressFill = document.getElementById('progressFill');
    const notification = document.getElementById('notification');
    const notificationText = document.getElementById('notificationText');
    const loginStats = document.getElementById('loginStats');
    const lastLoginInfo = document.getElementById('lastLoginInfo');
    const accountAgeInfo = document.getElementById('accountAgeInfo');
    
    // Error elements
    const emailError = document.getElementById('emailError');
    const passwordError = document.getElementById('passwordError');
    const recoveryEmailError = document.getElementById('recoveryEmailError');
    
    // Biến toàn cục
    let loginAttempts = JSON.parse(localStorage.getItem('loginAttempts') || '{}');
    const MAX_ATTEMPTS = 5;
    const LOCKOUT_TIME = 15 * 60 * 1000; // 15 phút
    
    // Khởi tạo
    initLoginPage();
    
    // Khởi tạo trang đăng nhập
    function initLoginPage() {
        // Kiểm tra nếu có email được lưu từ "Ghi nhớ đăng nhập"
        const rememberedEmail = localStorage.getItem('rememberedEmail');
        if (rememberedEmail) {
            emailInput.value = rememberedEmail;
            rememberCheckbox.checked = true;
        }
        
        // Hiển thị thông tin đăng nhập trước đó nếu có
        displayPreviousLoginInfo();
        
        // Đặt focus vào ô email
        emailInput.focus();
    }
    
    // Hiển thị thông tin đăng nhập trước đó
    function displayPreviousLoginInfo() {
        const currentUser = JSON.parse(localStorage.getItem('photoVaultCurrentUser') || 'null');
        
        if (currentUser) {
            // Tìm thông tin đầy đủ của người dùng
            const users = JSON.parse(localStorage.getItem('photoVaultUsers') || '[]');
            const user = users.find(u => u.email === currentUser.email);
            
            if (user) {
                const lastLogin = new Date(user.lastLogin || user.createdAt);
                const accountCreated = new Date(user.createdAt);
                const now = new Date();
                
                // Tính thời gian từ lần đăng nhập cuối
                const lastLoginDiff = Math.floor((now - lastLogin) / (1000 * 60 * 60));
                let lastLoginText;
                
                if (lastLoginDiff < 1) {
                    lastLoginText = 'Vài phút trước';
                } else if (lastLoginDiff < 24) {
                    lastLoginText = `${lastLoginDiff} giờ trước`;
                } else {
                    const days = Math.floor(lastLoginDiff / 24);
                    lastLoginText = `${days} ngày trước`;
                }
                
                // Tính tuổi tài khoản
                const accountAge = Math.floor((now - accountCreated) / (1000 * 60 * 60 * 24));
                let accountAgeText;
                
                if (accountAge === 0) {
                    accountAgeText = 'Hôm nay';
                } else if (accountAge === 1) {
                    accountAgeText = '1 ngày';
                } else if (accountAge < 30) {
                    accountAgeText = `${accountAge} ngày`;
                } else if (accountAge < 365) {
                    const months = Math.floor(accountAge / 30);
                    accountAgeText = `${months} tháng`;
                } else {
                    const years = Math.floor(accountAge / 365);
                    const remainingMonths = Math.floor((accountAge % 365) / 30);
                    accountAgeText = `${years} năm ${remainingMonths > 0 ? `${remainingMonths} tháng` : ''}`;
                }
                
                lastLoginInfo.innerHTML = `<i class="fas fa-sign-in-alt"></i> Lần đăng nhập cuối: ${lastLoginText}`;
                accountAgeInfo.innerHTML = `<i class="fas fa-calendar-alt"></i> Tài khoản được tạo: ${accountAgeText}`;
                
                // Đề xuất email
                emailInput.placeholder = currentUser.email;
            }
        }
    }
    
    // Toggle password visibility
    togglePasswordBtn.addEventListener('click', function() {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        this.innerHTML = type === 'password' ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash"></i>';
    });
    
    // Validate email
    emailInput.addEventListener('blur', validateEmail);
    
    function validateEmail() {
        const email = emailInput.value.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        
        if (email === '') {
            showError(emailError, 'Vui lòng nhập địa chỉ email');
            return false;
        }
        
        if (!emailRegex.test(email)) {
            showError(emailError, 'Vui lòng nhập địa chỉ email hợp lệ');
            return false;
        }
        
        // Kiểm tra tài khoản bị khóa
        if (isAccountLocked(email)) {
            const lockoutTime = loginAttempts[email].lockoutUntil;
            const remainingMinutes = Math.ceil((lockoutTime - Date.now()) / (1000 * 60));
            showError(emailError, `Tài khoản tạm thời bị khóa. Thử lại sau ${remainingMinutes} phút.`);
            return false;
        }
        
        clearError(emailError);
        return true;
    }
    
    // Kiểm tra tài khoản bị khóa
    function isAccountLocked(email) {
        if (loginAttempts[email] && loginAttempts[email].lockoutUntil) {
            return Date.now() < loginAttempts[email].lockoutUntil;
        }
        return false;
    }
    
    // Validate password
    passwordInput.addEventListener('blur', validatePassword);
    
    function validatePassword() {
        const password = passwordInput.value;
        
        if (password === '') {
            showError(passwordError, 'Vui lòng nhập mật khẩu');
            return false;
        }
        
        clearError(passwordError);
        return true;
    }
    
    // Show notification
    function showNotification(message, type = 'success') {
        notificationText.textContent = message;
        notification.className = 'notification';
        notification.classList.add('show', type);
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
    
    // Show error
    function showError(element, message) {
        element.textContent = message;
        element.classList.add('show');
    }
    
    // Clear error
    function clearError(element) {
        element.textContent = '';
        element.classList.remove('show');
    }
    
    // Xác thực thông tin đăng nhập với database
    function authenticateUser(email, password) {
        const users = JSON.parse(localStorage.getItem('photoVaultUsers') || '[]');
        return users.find(user => user.email === email && user.password === password);
    }
    
    // Xử lý đăng nhập thất bại
    function handleFailedLogin(email) {
        // Khởi tạo đối tượng nếu chưa tồn tại
        if (!loginAttempts[email]) {
            loginAttempts[email] = {
                attempts: 0,
                lastAttempt: Date.now(),
                lockoutUntil: null
            };
        }
        
        // Tăng số lần thử
        loginAttempts[email].attempts++;
        loginAttempts[email].lastAttempt = Date.now();
        
        // Kiểm tra nếu vượt quá số lần thử
        if (loginAttempts[email].attempts >= MAX_ATTEMPTS) {
            loginAttempts[email].lockoutUntil = Date.now() + LOCKOUT_TIME;
            showNotification(`Tài khoản tạm thời bị khóa. Thử lại sau 15 phút.`, 'error');
        } else {
            const remainingAttempts = MAX_ATTEMPTS - loginAttempts[email].attempts;
            showNotification(`Sai thông tin đăng nhập. Còn ${remainingAttempts} lần thử.`, 'warning');
        }
        
        // Lưu vào localStorage
        localStorage.setItem('loginAttempts', JSON.stringify(loginAttempts));
    }
    
    // Xử lý đăng nhập thành công
    function handleSuccessfulLogin(user) {
        // Reset số lần thử
        if (loginAttempts[user.email]) {
            delete loginAttempts[user.email];
            localStorage.setItem('loginAttempts', JSON.stringify(loginAttempts));
        }
        
        // Cập nhật thời gian đăng nhập cuối
        const users = JSON.parse(localStorage.getItem('photoVaultUsers') || '[]');
        const userIndex = users.findIndex(u => u.email === user.email);
        if (userIndex !== -1) {
            users[userIndex].lastLogin = new Date().toISOString();
            localStorage.setItem('photoVaultUsers', JSON.stringify(users));
        }
        
        // Lưu thông tin "Ghi nhớ đăng nhập"
        if (rememberCheckbox.checked) {
            localStorage.setItem('rememberedEmail', user.email);
        } else {
            localStorage.removeItem('rememberedEmail');
        }
        
        // Lưu thông tin người dùng hiện tại
        localStorage.setItem('photoVaultCurrentUser', JSON.stringify({
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            lastLogin: new Date().toISOString()
        }));
        
        // Hiển thị thông tin người dùng
        displayUserInfo(user);
        
        // Ẩn form, hiển thị thông báo thành công
        formContainer.style.display = 'none';
        successMessage.style.display = 'block';
        loginStats.style.display = 'none';
        
        // Bắt đầu thanh progress
        let progress = 0;
        const progressInterval = setInterval(() => {
            progress += 1;
            progressFill.style.width = `${progress}%`;
            
            if (progress >= 100) {
                clearInterval(progressInterval);
                // Chuyển hướng đến trang chính
                window.location.href = 'dashboard.html';
            }
        }, 30);
    }
    
    // Hiển thị thông tin người dùng
    function displayUserInfo(user) {
        const storageUsedGB = (user.storageUsed / (1024 * 1024 * 1024)).toFixed(2);
        const storageLimitGB = (user.storageLimit / (1024 * 1024 * 1024)).toFixed(0);
        const storagePercent = ((user.storageUsed / user.storageLimit) * 100).toFixed(1);
        
        userInfo.innerHTML = `
            <h4><i class="fas fa-user-circle"></i> Thông tin tài khoản:</h4>
            <p><i class="fas fa-user"></i> <strong>Họ và tên:</strong> ${user.fullName}</p>
            <p><i class="fas fa-envelope"></i> <strong>Email:</strong> ${user.email}</p>
            <p><i class="fas fa-hdd"></i> <strong>Dung lượng:</strong> ${storageUsedGB}GB / ${storageLimitGB}GB (${storagePercent}%)</p>
            <p><i class="fas fa-crown"></i> <strong>Gói dịch vụ:</strong> ${user.plan === 'free' ? 'Miễn phí' : 'Premium'}</p>
        `;
    }
    
    // Form submission
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Validate all fields
        const isEmailValid = validateEmail();
        const isPasswordValid = validatePassword();
        
        if (isEmailValid && isPasswordValid) {
            const email = emailInput.value.trim();
            const password = passwordInput.value;
            
            // Kiểm tra tài khoản bị khóa
            if (isAccountLocked(email)) {
                showNotification('Tài khoản tạm thời bị khóa. Vui lòng thử lại sau.', 'error');
                return;
            }
            
            // Tìm người dùng
            const user = authenticateUser(email, password);
            
            if (user) {
                // Đăng nhập thành công
                submitBtn.classList.add('loading');
                submitBtn.disabled = true;
                
                // Mô phỏng độ trễ mạng
                setTimeout(() => {
                    handleSuccessfulLogin(user);
                }, 1000);
            } else {
                // Đăng nhập thất bại
                handleFailedLogin(email);
                showError(passwordError, 'Email hoặc mật khẩu không chính xác');
                
                // Hiệu ứng shake cho form
                loginForm.classList.add('shake');
                setTimeout(() => {
                    loginForm.classList.remove('shake');
                }, 500);
            }
        } else {
            showNotification('Vui lòng kiểm tra lại thông tin đăng nhập', 'error');
        }
    });
    
    // Forgot password functionality
    forgotPasswordLink.addEventListener('click', function(e) {
        e.preventDefault();
        forgotPasswordModal.classList.add('show');
        recoveryEmailInput.value = emailInput.value;
        recoveryEmailInput.focus();
    });
    
    closeModalBtn.addEventListener('click', function() {
        forgotPasswordModal.classList.remove('show');
        recoverySuccess.style.display = 'none';
        clearError(recoveryEmailError);
    });
    
    // Click outside modal to close
    window.addEventListener('click', function(e) {
        if (e.target === forgotPasswordModal) {
            forgotPasswordModal.classList.remove('show');
            recoverySuccess.style.display = 'none';
            clearError(recoveryEmailError);
        }
    });
    
    // Send recovery email
    sendRecoveryBtn.addEventListener('click', function() {
        const email = recoveryEmailInput.value.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        
        // Validate email
        if (email === '') {
            showError(recoveryEmailError, 'Vui lòng nhập địa chỉ email');
            return;
        }
        
        if (!emailRegex.test(email)) {
            showError(recoveryEmailError, 'Vui lòng nhập địa chỉ email hợp lệ');
            return;
        }
        
        // Kiểm tra email có tồn tại trong hệ thống không
        const users = JSON.parse(localStorage.getItem('photoVaultUsers') || '[]');
        const userExists = users.some(user => user.email === email);
        
        if (!userExists) {
            showError(recoveryEmailError, 'Email này chưa được đăng ký trong hệ thống');
            return;
        }
        
        // Hiển thị trạng thái loading
        sendRecoveryBtn.classList.add('loading');
        sendRecoveryBtn.disabled = true;
        
        // Mô phỏng gửi email khôi phục
        setTimeout(() => {
            sendRecoveryBtn.classList.remove('loading');
            sendRecoveryBtn.disabled = false;
            
            // Hiển thị thông báo thành công
            recoverySuccess.style.display = 'block';
            
            // Lưu yêu cầu khôi phục
            const recoveryRequests = JSON.parse(localStorage.getItem('recoveryRequests') || '[]');
            recoveryRequests.push({
                email: email,
                requestedAt: new Date().toISOString(),
                token: Math.random().toString(36).substr(2, 10)
            });
            localStorage.setItem('recoveryRequests', JSON.stringify(recoveryRequests));
            
            // Đóng modal sau 3 giây
            setTimeout(() => {
                forgotPasswordModal.classList.remove('show');
                recoverySuccess.style.display = 'none';
                clearError(recoveryEmailError);
                recoveryEmailInput.value = '';
            }, 3000);
        }, 1500);
    });
    
    // Social login buttons
    document.querySelector('.google-btn').addEventListener('click', function() {
        showNotification('Tính năng đăng nhập với Google đang được phát triển', 'warning');
    });
    
    document.querySelector('.facebook-btn').addEventListener('click', function() {
        showNotification('Tính năng đăng nhập với Facebook đang được phát triển', 'warning');
    });
    
    // Thêm CSS cho hiệu ứng shake
    const style = document.createElement('style');
    style.textContent = `
        .shake {
            animation: shake 0.5s ease-in-out;
        }
        
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
            20%, 40%, 60%, 80% { transform: translateX(5px); }
        }
    `;
    document.head.appendChild(style);
    
    // Kiểm tra nếu người dùng đã đăng nhập
    const currentUser = JSON.parse(localStorage.getItem('photoVaultCurrentUser'));
    if (currentUser && currentUser.email) {
        // Kiểm tra session (1 giờ)
        const lastLogin = new Date(currentUser.lastLogin);
        const now = new Date();
        const hourDiff = (now - lastLogin) / (1000 * 60 * 60);
        
        if (hourDiff < 1) {
            // Tự động chuyển hướng nếu đã đăng nhập trong vòng 1 giờ
            showNotification('Bạn đã đăng nhập. Đang chuyển hướng...', 'success');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 2000);
        }
    }
});