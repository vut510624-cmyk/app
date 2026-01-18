document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const registrationForm = document.getElementById('registrationForm');
    const fullNameInput = document.getElementById('fullName');
    const emailInput = document.getElementById('email');
    const phoneInput = document.getElementById('phone');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const togglePasswordBtn = document.getElementById('togglePassword');
    const toggleConfirmPasswordBtn = document.getElementById('toggleConfirmPassword');
    const submitBtn = document.getElementById('submitBtn');
    const termsCheckbox = document.getElementById('terms');
    const newsletterCheckbox = document.getElementById('newsletter');
    const formContainer = document.querySelector('.form-container');
    const successMessage = document.getElementById('successMessage');
    const successDetails = document.getElementById('successDetails');
    const notification = document.getElementById('notification');
    const notificationText = document.getElementById('notificationText');
    
    // Error elements
    const fullNameError = document.getElementById('fullNameError');
    const emailError = document.getElementById('emailError');
    const phoneError = document.getElementById('phoneError');
    const passwordError = document.getElementById('passwordError');
    const confirmPasswordError = document.getElementById('confirmPasswordError');
    
    // Password strength elements
    const passwordStrengthBars = document.querySelectorAll('.strength-bar');
    const passwordRequirements = {
        length: document.getElementById('req-length'),
        uppercase: document.getElementById('req-uppercase'),
        lowercase: document.getElementById('req-lowercase'),
        number: document.getElementById('req-number'),
        special: document.getElementById('req-special')
    };
    
    // Toggle password visibility
    togglePasswordBtn.addEventListener('click', function() {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        this.innerHTML = type === 'password' ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash"></i>';
    });
    
    toggleConfirmPasswordBtn.addEventListener('click', function() {
        const type = confirmPasswordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        confirmPasswordInput.setAttribute('type', type);
        this.innerHTML = type === 'password' ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash"></i>';
    });
    
    // Validate full name
    fullNameInput.addEventListener('blur', validateFullName);
    
    function validateFullName() {
        const fullName = fullNameInput.value.trim();
        
        if (fullName === '') {
            showError(fullNameError, 'Vui lòng nhập họ và tên');
            return false;
        }
        
        if (fullName.length < 2) {
            showError(fullNameError, 'Họ và tên phải có ít nhất 2 ký tự');
            return false;
        }
        
        if (!/^[a-zA-ZÀ-ỹ\s]+$/.test(fullName)) {
            showError(fullNameError, 'Họ và tên chỉ được chứa chữ cái và khoảng trắng');
            return false;
        }
        
        clearError(fullNameError);
        return true;
    }
    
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
        
        // Check if email already exists in localStorage
        const users = JSON.parse(localStorage.getItem('photoVaultUsers') || '[]');
        const emailExists = users.some(user => user.email === email);
        
        if (emailExists) {
            showError(emailError, 'Email này đã được đăng ký. Vui lòng sử dụng email khác.');
            return false;
        }
        
        clearError(emailError);
        return true;
    }
    
    // Validate phone (optional)
    phoneInput.addEventListener('blur', validatePhone);
    
    function validatePhone() {
        const phone = phoneInput.value.trim();
        
        if (phone === '') {
            clearError(phoneError);
            return true; // Phone is optional
        }
        
        // Vietnamese phone number validation (10-11 digits, starting with 0)
        const phoneRegex = /^(0|\+84)(\s|\.)?((3[2-9])|(5[689])|(7[06-9])|(8[1-689])|(9[0-46-9]))(\d)(\s|\.)?(\d{3})(\s|\.)?(\d{3})$/;
        
        if (!phoneRegex.test(phone.replace(/\s/g, ''))) {
            showError(phoneError, 'Số điện thoại không hợp lệ. Vui lòng nhập số điện thoại Việt Nam.');
            return false;
        }
        
        clearError(phoneError);
        return true;
    }
    
    // Validate password and show strength
    passwordInput.addEventListener('input', validatePassword);
    
    function validatePassword() {
        const password = passwordInput.value;
        
        // Reset all requirements
        Object.keys(passwordRequirements).forEach(key => {
            passwordRequirements[key].classList.remove('valid');
        });
        
        if (password === '') {
            showError(passwordError, 'Vui lòng nhập mật khẩu');
            updatePasswordStrength(0);
            return false;
        }
        
        // Check password requirements
        const requirements = {
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            number: /\d/.test(password),
            special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)
        };
        
        // Update requirement indicators
        Object.keys(requirements).forEach(key => {
            if (requirements[key]) {
                passwordRequirements[key].classList.add('valid');
            }
        });
        
        // Calculate password strength
        let strength = 0;
        if (requirements.length) strength++;
        if (requirements.uppercase) strength++;
        if (requirements.lowercase) strength++;
        if (requirements.number) strength++;
        if (requirements.special) strength++;
        
        updatePasswordStrength(strength);
        
        // Validate all requirements
        const allRequirementsMet = Object.values(requirements).every(req => req);
        
        if (!allRequirementsMet) {
            showError(passwordError, 'Mật khẩu chưa đủ mạnh. Vui lòng kiểm tra các yêu cầu bên dưới.');
            return false;
        }
        
        clearError(passwordError);
        return true;
    }
    
    function updatePasswordStrength(strength) {
        // Reset all bars
        passwordStrengthBars.forEach(bar => {
            bar.style.backgroundColor = '#e5e7eb';
        });
        
        // Set color based on strength
        let color;
        if (strength <= 1) color = '#ef4444'; // Red
        else if (strength <= 3) color = '#f59e0b'; // Amber
        else color = '#10b981'; // Green
        
        // Activate bars based on strength
        for (let i = 0; i < strength; i++) {
            if (passwordStrengthBars[i]) {
                passwordStrengthBars[i].style.backgroundColor = color;
            }
        }
    }
    
    // Validate confirm password
    confirmPasswordInput.addEventListener('blur', validateConfirmPassword);
    
    function validateConfirmPassword() {
        const password = passwordInput.value;
        const confirmPassword = confirmPasswordInput.value;
        
        if (confirmPassword === '') {
            showError(confirmPasswordError, 'Vui lòng xác nhận mật khẩu');
            return false;
        }
        
        if (password !== confirmPassword) {
            showError(confirmPasswordError, 'Mật khẩu xác nhận không khớp');
            return false;
        }
        
        clearError(confirmPasswordError);
        return true;
    }
    
    // Show notification
    function showNotification(message, isError = false) {
        notificationText.textContent = message;
        notification.style.backgroundColor = isError ? '#ef4444' : '#10b981';
        
        notification.classList.add('show');
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
    
    // Show error
    function showError(element, message) {
        element.textContent = message;
        element.style.opacity = '1';
    }
    
    // Clear error
    function clearError(element) {
        element.textContent = '';
        element.style.opacity = '0';
    }
    
    // Form submission
    registrationForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Validate all fields
        const isFullNameValid = validateFullName();
        const isEmailValid = validateEmail();
        const isPhoneValid = validatePhone();
        const isPasswordValid = validatePassword();
        const isConfirmPasswordValid = validateConfirmPassword();
        const isTermsAccepted = termsCheckbox.checked;
        
        // Check terms acceptance
        if (!isTermsAccepted) {
            showNotification('Vui lòng đồng ý với Điều khoản dịch vụ và Chính sách bảo mật', true);
            return;
        }
        
        // Check if all validations passed
        if (isFullNameValid && isEmailValid && isPhoneValid && 
            isPasswordValid && isConfirmPasswordValid && isTermsAccepted) {
            
            // Show loading state
            submitBtn.classList.add('loading');
            submitBtn.disabled = true;
            
            // Simulate API call delay
            setTimeout(() => {
                // Create user object
                const user = {
                    id: Date.now().toString(),
                    fullName: fullNameInput.value.trim(),
                    email: emailInput.value.trim(),
                    phone: phoneInput.value.trim() || '',
                    password: passwordInput.value, // In real app, this should be hashed
                    newsletter: newsletterCheckbox.checked,
                    createdAt: new Date().toISOString(),
                    storageUsed: 0,
                    storageLimit: 5368709120, // 5GB in bytes
                    plan: 'free'
                };
                
                // Save to localStorage
                const users = JSON.parse(localStorage.getItem('photoVaultUsers') || '[]');
                users.push(user);
                localStorage.setItem('photoVaultUsers', JSON.stringify(users));
                
                // Also save current user session
                localStorage.setItem('photoVaultCurrentUser', JSON.stringify({
                    id: user.id,
                    fullName: user.fullName,
                    email: user.email
                }));
                
                // Show success message
                formContainer.style.display = 'none';
                successMessage.style.display = 'block';
                
                // Populate success details
                successDetails.innerHTML = `
                    <h4>Thông tin tài khoản:</h4>
                    <p><strong>Họ và tên:</strong> ${user.fullName}</p>
                    <p><strong>Email:</strong> ${user.email}</p>
                    <p><strong>Số điện thoại:</strong> ${user.phone || 'Chưa cung cấp'}</p>
                    <p><strong>Gói dịch vụ:</strong> Miễn phí (5GB)</p>
                    <p><strong>Ngày đăng ký:</strong> ${new Date().toLocaleDateString('vi-VN')}</p>
                `;
                
                // Redirect to login page after 5 seconds
                setTimeout(() => {
                    window.location.href = 'login.html'; // Change to your actual login page
                }, 5000);
                
            }, 1500); // Simulate API delay
        } else {
            showNotification('Vui lòng kiểm tra lại thông tin đăng ký', true);
        }
    });
    
    // Social login buttons
    document.querySelector('.google-btn').addEventListener('click', function() {
        showNotification('Tính năng đăng ký với Google đang được phát triển');
    });
    
    document.querySelector('.facebook-btn').addEventListener('click', function() {
        showNotification('Tính năng đăng ký với Facebook đang được phát triển');
    });
    
    // Initialize form validation on page load
    validateFullName();
    validateEmail();
    validatePhone();
    validatePassword();
    validateConfirmPassword();
});