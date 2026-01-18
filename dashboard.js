// PhotoVault - Ứng dụng lưu trữ ảnh cao cấp
class PhotoVault {
    constructor() {
        this.MAX_STORAGE = 50 * 1024 * 1024; // 50MB
        this.MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
        this.SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        
        this.currentUser = null;
        this.images = [];
        this.currentView = 'grid';
        this.currentSort = 'newest';
        this.currentImage = null;
        this.uploadQueue = [];
        
        this.init();
    }
    
    init() {
        this.loadUsers();
        this.loadImages();
        this.setupEventListeners();
        this.updateUI();
        this.showToast('Chào mừng đến với PhotoVault!', 'success');
    }
    
    // ===== HỆ THỐNG NGƯỜI DÙNG =====
    
    loadUsers() {
        try {
            const users = localStorage.getItem('photovault_users');
            this.users = users ? JSON.parse(users) : [];
            
            const currentUserId = localStorage.getItem('photovault_current_user');
            if (currentUserId) {
                this.currentUser = this.users.find(u => u.id === currentUserId);
            }
        } catch (e) {
            console.error('Lỗi khi đọc dữ liệu người dùng:', e);
            this.users = [];
        }
    }
    
    saveUsers() {
        try {
            localStorage.setItem('photovault_users', JSON.stringify(this.users));
        } catch (e) {
            console.error('Lỗi khi lưu người dùng:', e);
            this.showToast('Lỗi khi lưu thông tin người dùng', 'error');
        }
    }
    
    login(email, password) {
        const user = this.users.find(u => u.email === email && u.password === password);
        if (user) {
            this.currentUser = user;
            localStorage.setItem('photovault_current_user', user.id);
            this.showToast(`Chào mừng trở lại, ${user.name}!`, 'success');
            this.updateUI();
            this.closeAuthModal('login');
            return true;
        }
        return false;
    }
    
    register(name, email, password) {
        // Kiểm tra email đã tồn tại
        if (this.users.some(u => u.email === email)) {
            return false;
        }
        
        const newUser = {
            id: this.generateId(),
            name,
            email,
            password,
            createdAt: new Date().toISOString(),
            storageUsed: 0
        };
        
        this.users.push(newUser);
        this.saveUsers();
        this.currentUser = newUser;
        localStorage.setItem('photovault_current_user', newUser.id);
        
        this.showToast(`Đăng ký thành công! Chào mừng ${name}!`, 'success');
        this.updateUI();
        this.closeAuthModal('register');
        return true;
    }
    
    logout() {
        this.currentUser = null;
        localStorage.removeItem('photovault_current_user');
        this.showToast('Đã đăng xuất thành công', 'info');
        this.updateUI();
    }
    
    // ===== QUẢN LÝ ẢNH =====
    
    loadImages() {
        try {
            const images = localStorage.getItem('photovault_images');
            this.images = images ? JSON.parse(images) : [];
        } catch (e) {
            console.error('Lỗi khi đọc ảnh:', e);
            this.images = [];
        }
    }
    
    saveImages() {
        try {
            localStorage.setItem('photovault_images', JSON.stringify(this.images));
            this.updateStats();
        } catch (e) {
            console.error('Lỗi khi lưu ảnh:', e);
            this.showToast('Lỗi khi lưu ảnh! Dung lượng có thể đã đầy.', 'error');
        }
    }
    
    addImage(imageData) {
        this.images.unshift(imageData);
        this.saveImages();
        this.displayImages();
    }
    
    deleteImage(imageId) {
        const index = this.images.findIndex(img => img.id === imageId);
        if (index !== -1) {
            this.images.splice(index, 1);
            this.saveImages();
            this.displayImages();
            return true;
        }
        return false;
    }
    
    clearAllImages() {
        if (this.images.length === 0) return;
        
        this.images = [];
        this.saveImages();
        this.displayImages();
    }
    
    // ===== TÍNH TOÁN DUNG LƯỢNG =====
    
    calculateStorageUsed() {
        return this.images.reduce((total, img) => total + (img.size || 0), 0);
    }
    
    getStoragePercentage() {
        return Math.min((this.calculateStorageUsed() / this.MAX_STORAGE) * 100, 100);
    }
    
    updateStats() {
        const used = this.calculateStorageUsed();
        const percentage = this.getStoragePercentage();
        
        // Cập nhật dashboard
        document.getElementById('totalImages').textContent = this.images.length;
        document.getElementById('storageUsedPercent').textContent = `${Math.round(percentage)}%`;
        
        // Cập nhật storage section
        document.getElementById('storageUsed').textContent = this.formatFileSize(used);
        document.getElementById('storageAvailable').textContent = this.formatFileSize(this.MAX_STORAGE - used);
        document.getElementById('ringPercent').textContent = `${Math.round(percentage)}%`;
        
        // Cập nhật ring chart
        const ring = document.getElementById('storageRing');
        const circumference = 565.48; // 2 * π * r (90)
        const offset = circumference - (percentage / 100) * circumference;
        ring.style.strokeDashoffset = offset;
        
        // Thay đổi màu sắc
        if (percentage > 90) {
            ring.style.stroke = '#f94144';
        } else if (percentage > 70) {
            ring.style.stroke = '#f8961e';
        } else {
            ring.style.stroke = '#4361ee';
        }
    }
    
    // ===== XỬ LÝ UPLOAD =====
    
    setupEventListeners() {
        // Auth modals
        document.getElementById('switchToRegister').addEventListener('click', (e) => {
            e.preventDefault();
            this.closeAuthModal('login');
            this.openAuthModal('register');
        });
        
        document.getElementById('switchToLogin').addEventListener('click', (e) => {
            e.preventDefault();
            this.closeAuthModal('register');
            this.openAuthModal('login');
        });
        
        document.getElementById('closeLogin').addEventListener('click', () => {
            this.closeAuthModal('login');
        });
        
        document.getElementById('closeRegister').addEventListener('click', () => {
            this.closeAuthModal('register');
        });
        
        // Login form
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;
            
            if (this.login(email, password)) {
                document.getElementById('loginForm').reset();
            } else {
                this.showToast('Email hoặc mật khẩu không đúng', 'error');
            }
        });
        
        // Register form
        document.getElementById('registerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('registerName').value;
            const email = document.getElementById('registerEmail').value;
            const password = document.getElementById('registerPassword').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            
            if (password !== confirmPassword) {
                this.showToast('Mật khẩu xác nhận không khớp', 'error');
                return;
            }
            
            if (password.length < 6) {
                this.showToast('Mật khẩu phải có ít nhất 6 ký tự', 'error');
                return;
            }
            
            if (this.register(name, email, password)) {
                document.getElementById('registerForm').reset();
            } else {
                this.showToast('Email đã được sử dụng', 'error');
            }
        });
        
        // Show password buttons
        document.querySelectorAll('.show-password').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetId = btn.dataset.target;
                const input = document.getElementById(targetId);
                if (input.type === 'password') {
                    input.type = 'text';
                    btn.innerHTML = '<i class="fas fa-eye-slash"></i>';
                } else {
                    input.type = 'password';
                    btn.innerHTML = '<i class="fas fa-eye"></i>';
                }
            });
        });
        
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const target = link.getAttribute('href').substring(1);
                this.switchPage(target);
            });
        });
        
        // Upload
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('fileInput');
        
        uploadArea.addEventListener('click', () => {
            if (!this.currentUser) {
                this.showToast('Vui lòng đăng nhập để tải ảnh lên', 'error');
                this.openAuthModal('login');
                return;
            }
            fileInput.click();
        });
        
        fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        
        // Drag and drop
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('drag-over');
        });
        
        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('drag-over');
        });
        
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('drag-over');
            
            if (!this.currentUser) {
                this.showToast('Vui lòng đăng nhập để tải ảnh lên', 'error');
                this.openAuthModal('login');
                return;
            }
            
            if (e.dataTransfer.files.length > 0) {
                this.handleFileSelect({ target: { files: e.dataTransfer.files } });
            }
        });
        
        // Quick actions
        document.getElementById('quickUpload').addEventListener('click', () => {
            this.switchPage('upload');
        });
        
        document.getElementById('viewGallery').addEventListener('click', () => {
            this.switchPage('gallery');
        });
        
        document.querySelectorAll('.action-card').forEach(card => {
            card.addEventListener('click', () => {
                const action = card.id.replace('action', '').toLowerCase();
                this.handleQuickAction(action);
            });
        });
        
        // Gallery controls
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const view = btn.dataset.view;
                this.switchView(view);
            });
        });
        
        document.getElementById('sortSelect').addEventListener('change', (e) => {
            this.currentSort = e.target.value;
            this.displayImages();
        });
        
        document.getElementById('searchInput').addEventListener('input', () => {
            this.displayImages();
        });
        
        document.getElementById('emptyUpload').addEventListener('click', () => {
            this.switchPage('upload');
        });
        
        // Image modal
        document.getElementById('closeImageModal').addEventListener('click', () => {
            this.closeImageModal();
        });
        
        document.getElementById('downloadImage').addEventListener('click', () => {
            this.downloadCurrentImage();
        });
        
        document.getElementById('deleteImage').addEventListener('click', () => {
            this.deleteCurrentImage();
        });
        
        // Storage actions
        document.getElementById('exportAll').addEventListener('click', () => {
            this.exportAllImages();
        });
        
        document.getElementById('clearAll').addEventListener('click', () => {
            if (confirm('Bạn có chắc muốn xóa TẤT CẢ ảnh? Hành động này không thể hoàn tác.')) {
                this.clearAllImages();
                this.showToast('Đã xóa tất cả ảnh', 'success');
            }
        });
        
        // Clear preview
        document.getElementById('clearPreview').addEventListener('click', () => {
            this.clearPreview();
        });
        
        // Save images
        document.getElementById('saveImages').addEventListener('click', () => {
            this.saveUploadedImages();
        });
        
        // Window events
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('auth-modal')) {
                this.closeAllAuthModals();
            }
            if (e.target.classList.contains('image-modal')) {
                this.closeImageModal();
            }
        });
    }
    
    // ===== XỬ LÝ FILE =====
    
    handleFileSelect(event) {
        const files = Array.from(event.target.files);
        if (files.length === 0) return;
        
        // Kiểm tra người dùng
        if (!this.currentUser) {
            this.showToast('Vui lòng đăng nhập để tải ảnh lên', 'error');
            this.openAuthModal('login');
            return;
        }
        
        // Kiểm tra dung lượng
        const currentUsed = this.calculateStorageUsed();
        const newFilesSize = files.reduce((sum, file) => sum + file.size, 0);
        
        if (currentUsed + newFilesSize > this.MAX_STORAGE) {
            this.showToast('Không đủ dung lượng lưu trữ! Vui lòng xóa bớt ảnh cũ.', 'error');
            return;
        }
        
        // Xử lý files
        this.processFiles(files);
        event.target.value = '';
    }
    
    async processFiles(files) {
        const validFiles = [];
        let errorCount = 0;
        
        for (const file of files) {
            // Kiểm tra loại file
            if (!this.SUPPORTED_TYPES.includes(file.type)) {
                this.showToast(`File "${file.name}" không được hỗ trợ`, 'error');
                errorCount++;
                continue;
            }
            
            // Kiểm tra kích thước
            if (file.size > this.MAX_FILE_SIZE) {
                this.showToast(`File "${file.name}" quá lớn (tối đa 10MB)`, 'error');
                errorCount++;
                continue;
            }
            
            validFiles.push(file);
        }
        
        if (validFiles.length === 0) return;
        
        // Hiển thị preview
        await this.showPreview(validFiles);
    }
    
    async showPreview(files) {
        const previewGrid = document.getElementById('previewGrid');
        const previewContainer = document.getElementById('previewContainer');
        const progressContainer = document.getElementById('uploadProgress');
        
        // Ẩn progress, hiển thị preview
        progressContainer.style.display = 'none';
        previewGrid.innerHTML = '';
        
        for (const file of files) {
            const reader = new FileReader();
            
            await new Promise((resolve) => {
                reader.onload = (e) => {
                    const previewItem = document.createElement('div');
                    previewItem.className = 'preview-item';
                    
                    previewItem.innerHTML = `
                        <img src="${e.target.result}" alt="${file.name}">
                        <div class="preview-overlay">
                            <button class="remove-preview" title="Xóa">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    `;
                    
                    previewGrid.appendChild(previewItem);
                    
                    // Add remove button event
                    previewItem.querySelector('.remove-preview').addEventListener('click', (event) => {
                        event.stopPropagation();
                        previewItem.remove();
                        if (previewGrid.children.length === 0) {
                            previewContainer.style.display = 'none';
                        }
                    });
                    
                    resolve();
                };
                
                reader.readAsDataURL(file);
            });
        }
        
        previewContainer.style.display = 'block';
        this.uploadQueue = files;
    }
    
    clearPreview() {
        document.getElementById('previewGrid').innerHTML = '';
        document.getElementById('previewContainer').style.display = 'none';
        this.uploadQueue = [];
    }
    
    async saveUploadedImages() {
        if (this.uploadQueue.length === 0) return;
        
        const progressContainer = document.getElementById('uploadProgress');
        const progressFill = document.getElementById('progressFill');
        const progressPercent = document.getElementById('progressPercent');
        const progressCurrent = document.getElementById('progressCurrent');
        const progressTotal = document.getElementById('progressTotal');
        
        // Hiển thị progress
        progressContainer.style.display = 'block';
        document.getElementById('previewContainer').style.display = 'none';
        
        progressTotal.textContent = this.uploadQueue.length;
        
        let successCount = 0;
        let errorCount = 0;
        
        for (let i = 0; i < this.uploadQueue.length; i++) {
            const file = this.uploadQueue[i];
            
            try {
                // Cập nhật progress
                const progress = ((i + 1) / this.uploadQueue.length) * 100;
                progressFill.style.width = `${progress}%`;
                progressPercent.textContent = `${Math.round(progress)}%`;
                progressCurrent.textContent = i + 1;
                
                // Đọc file thành base64
                const base64 = await this.readFileAsBase64(file);
                
                // Tạo object ảnh
                const imageObject = {
                    id: this.generateId(),
                    name: file.name,
                    size: file.size,
                    type: file.type,
                    date: new Date().toISOString(),
                    userId: this.currentUser.id,
                    data: base64,
                    tags: []
                };
                
                // Thêm vào mảng
                this.addImage(imageObject);
                successCount++;
                
            } catch (error) {
                console.error('Lỗi khi upload file:', error);
                errorCount++;
            }
        }
        
        // Ẩn progress
        setTimeout(() => {
            progressContainer.style.display = 'none';
        }, 1000);
        
        // Hiển thị kết quả
        if (successCount > 0) {
            this.showToast(`Đã tải lên thành công ${successCount} ảnh!`, 'success');
        }
        if (errorCount > 0) {
            this.showToast(`${errorCount} ảnh tải lên thất bại`, 'error');
        }
        
        // Reset
        this.uploadQueue = [];
        this.clearPreview();
        
        // Chuyển đến gallery
        this.switchPage('gallery');
    }
    
    readFileAsBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }
    
    // ===== HIỂN THỊ ẢNH =====
    
    displayImages() {
        let filteredImages = [...this.images];
        
        // Lọc theo người dùng hiện tại
        if (this.currentUser) {
            filteredImages = filteredImages.filter(img => img.userId === this.currentUser.id);
        } else {
            filteredImages = [];
        }
        
        // Lọc theo tìm kiếm
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        if (searchTerm) {
            filteredImages = filteredImages.filter(img => 
                img.name.toLowerCase().includes(searchTerm)
            );
        }
        
        // Sắp xếp
        switch (this.currentSort) {
            case 'newest':
                filteredImages.sort((a, b) => new Date(b.date) - new Date(a.date));
                break;
            case 'oldest':
                filteredImages.sort((a, b) => new Date(a.date) - new Date(b.date));
                break;
            case 'name':
                filteredImages.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case 'size':
                filteredImages.sort((a, b) => b.size - a.size);
                break;
        }
        
        // Hiển thị empty state
        const emptyState = document.getElementById('galleryEmpty');
        if (filteredImages.length === 0) {
            emptyState.style.display = 'block';
        } else {
            emptyState.style.display = 'none';
        }
        
        // Hiển thị theo view
        this.renderImages(filteredImages);
    }
    
    renderImages(images) {
        const gridView = document.getElementById('galleryGrid');
        const masonryView = document.getElementById('galleryMasonry');
        const listView = document.getElementById('galleryList');
        
        // Clear all views
        gridView.innerHTML = '';
        masonryView.innerHTML = '';
        listView.innerHTML = '';
        
        // Render images
        images.forEach(image => {
            const dataUrl = `data:${image.type};base64,${image.data}`;
            
            // Grid view
            const gridCard = this.createGridCard(image, dataUrl);
            gridView.appendChild(gridCard);
            
            // Masonry view
            const masonryCard = this.createGridCard(image, dataUrl);
            masonryView.appendChild(masonryCard);
            
            // List view
            const listItem = this.createListItem(image, dataUrl);
            listView.appendChild(listItem);
        });
        
        // Show current view
        this.showCurrentView();
    }
    
    createGridCard(image, dataUrl) {
        const card = document.createElement('div');
        card.className = 'image-card';
        card.dataset.id = image.id;
        
        card.innerHTML = `
            <div class="image-preview">
                <img src="${dataUrl}" alt="${image.name}" loading="lazy">
                <div class="image-overlay">
                    <div class="image-actions">
                        <button class="image-action-btn view-btn">
                            <i class="fas fa-eye"></i> Xem
                        </button>
                        <button class="image-action-btn download-btn">
                            <i class="fas fa-download"></i> Tải
                        </button>
                    </div>
                </div>
            </div>
            <div class="image-info">
                <div class="image-name">${image.name}</div>
                <div class="image-meta">
                    <span>${this.formatFileSize(image.size)}</span>
                    <span>${this.formatDate(image.date)}</span>
                </div>
            </div>
        `;
        
        // Add event listeners
        card.querySelector('.view-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.openImageModal(image);
        });
        
        card.querySelector('.download-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.downloadImage(image);
        });
        
        card.addEventListener('click', () => {
            this.openImageModal(image);
        });
        
        return card;
    }
    
    createListItem(image, dataUrl) {
        const item = document.createElement('div');
        item.className = 'list-item';
        item.dataset.id = image.id;
        
        item.innerHTML = `
            <div class="list-image">
                <img src="${dataUrl}" alt="${image.name}" loading="lazy">
            </div>
            <div class="list-info">
                <div class="list-name">${image.name}</div>
                <div class="list-meta">
                    <span>${this.formatFileSize(image.size)}</span>
                    <span>${this.formatDate(image.date)}</span>
                    <span>${image.type.split('/')[1].toUpperCase()}</span>
                </div>
            </div>
            <div class="list-actions">
                <button class="image-action-btn view-btn" title="Xem">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="image-action-btn download-btn" title="Tải xuống">
                    <i class="fas fa-download"></i>
                </button>
            </div>
        `;
        
        // Add event listeners
        item.querySelector('.view-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.openImageModal(image);
        });
        
        item.querySelector('.download-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.downloadImage(image);
        });
        
        item.addEventListener('click', () => {
            this.openImageModal(image);
        });
        
        return item;
    }
    
    showCurrentView() {
        // Hide all views
        document.querySelectorAll('.gallery-content > div').forEach(view => {
            view.classList.remove('active-view');
            view.style.display = 'none';
        });
        
        // Show current view
        const currentView = document.getElementById(`gallery${this.currentView.charAt(0).toUpperCase() + this.currentView.slice(1)}`);
        if (currentView) {
            currentView.classList.add('active-view');
            currentView.style.display = this.currentView === 'masonry' ? 'block' : 'grid';
        }
    }
    
    switchView(view) {
        this.currentView = view;
        
        // Update active button
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.view === view) {
                btn.classList.add('active');
            }
        });
        
        this.displayImages();
    }
    
    // ===== IMAGE MODAL =====
    
    openImageModal(image) {
        this.currentImage = image;
        
        const dataUrl = `data:${image.type};base64,${image.data}`;
        
        // Update modal content
        document.getElementById('modalImage').src = dataUrl;
        document.getElementById('modalTitle').textContent = image.name;
        document.getElementById('modalMeta').textContent = `${this.formatFileSize(image.size)} • ${this.formatDate(image.date, true)}`;
        document.getElementById('detailName').textContent = image.name;
        document.getElementById('detailSize').textContent = this.formatFileSize(image.size);
        document.getElementById('detailDate').textContent = this.formatDate(image.date, true);
        document.getElementById('detailFormat').textContent = image.type.split('/')[1].toUpperCase();
        
        // Show modal
        document.getElementById('imageModal').classList.add('active');
    }
    
    closeImageModal() {
        document.getElementById('imageModal').classList.remove('active');
        this.currentImage = null;
    }
    
    downloadCurrentImage() {
        if (!this.currentImage) return;
        this.downloadImage(this.currentImage);
    }
    
    downloadImage(image) {
        try {
            const dataUrl = `data:${image.type};base64,${image.data}`;
            const link = document.createElement('a');
            link.href = dataUrl;
            link.download = image.name;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            this.showToast('Đang tải xuống ảnh...', 'success');
        } catch (error) {
            this.showToast('Lỗi khi tải xuống ảnh', 'error');
        }
    }
    
    deleteCurrentImage() {
        if (!this.currentImage) return;
        
        if (confirm('Bạn có chắc muốn xóa ảnh này?')) {
            if (this.deleteImage(this.currentImage.id)) {
                this.showToast('Đã xóa ảnh thành công', 'success');
                this.closeImageModal();
            }
        }
    }
    
    exportAllImages() {
        if (this.images.length === 0) {
            this.showToast('Không có ảnh nào để xuất', 'info');
            return;
        }
        
        this.showToast('Chức năng xuất tất cả ảnh đang được phát triển', 'info');
    }
    
    // ===== UI CONTROLS =====
    
    switchPage(page) {
        // Update navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${page}`) {
                link.classList.add('active');
            }
        });
        
        // Show page
        document.querySelectorAll('.page-section').forEach(section => {
            section.classList.remove('active');
            if (section.id === page) {
                section.classList.add('active');
                section.scrollIntoView({ behavior: 'smooth' });
            }
        });
    }
    
    handleQuickAction(action) {
        switch (action) {
            case 'upload':
                this.switchPage('upload');
                break;
            case 'organize':
                this.showToast('Chức năng tạo album đang được phát triển', 'info');
                break;
            case 'share':
                this.showToast('Chức năng chia sẻ đang được phát triển', 'info');
                break;
            case 'settings':
                this.showToast('Chức năng cài đặt đang được phát triển', 'info');
                break;
        }
    }
    
    updateUI() {
        const userActions = document.getElementById('userActions');
        
        if (this.currentUser) {
            userActions.innerHTML = `
                <div class="user-profile" id="userProfile">
                    <div class="avatar">
                        ${this.currentUser.name.charAt(0).toUpperCase()}
                    </div>
                    <div class="user-info">
                        <div class="user-name">${this.currentUser.name}</div>
                        <div class="user-email">${this.currentUser.email}</div>
                    </div>
                </div>
                <button class="btn-logout" id="logoutBtn">
                    <i class="fas fa-sign-out-alt"></i>
                    <span>Đăng xuất</span>
                </button>
            `;
            
            document.getElementById('logoutBtn').addEventListener('click', () => {
                this.logout();
            });
            
            document.getElementById('userProfile').addEventListener('click', () => {
                this.showToast(`Xin chào ${this.currentUser.name}!`, 'info');
            });
        } else {
            userActions.innerHTML = `
                <button class="btn-auth-header" id="loginHeaderBtn">
                    <i class="fas fa-sign-in-alt"></i>
                    <span>Đăng nhập</span>
                </button>
                <button class="btn-auth-header" id="registerHeaderBtn">
                    <i class="fas fa-user-plus"></i>
                    <span>Đăng ký</span>
                </button>
            `;
            
            document.getElementById('loginHeaderBtn').addEventListener('click', () => {
                this.openAuthModal('login');
            });
            
            document.getElementById('registerHeaderBtn').addEventListener('click', () => {
                this.openAuthModal('register');
            });
        }
        
        // Update stats and display
        this.updateStats();
        this.displayImages();
    }
    
    openAuthModal(type) {
        document.getElementById(`${type}Modal`).classList.add('active');
    }
    
    closeAuthModal(type) {
        document.getElementById(`${type}Modal`).classList.remove('active');
    }
    
    closeAllAuthModals() {
        document.querySelectorAll('.auth-modal').forEach(modal => {
            modal.classList.remove('active');
        });
    }
    
    // ===== TIỆN ÍCH =====
    
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    
    formatDate(dateString, full = false) {
        const date = new Date(dateString);
        
        if (full) {
            return date.toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        }
        
        const now = new Date();
        const diffMs = now - date;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) return 'Hôm nay';
        if (diffDays === 1) return 'Hôm qua';
        if (diffDays < 7) return `${diffDays} ngày trước`;
        return date.toLocaleDateString('vi-VN');
    }
    
    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' ? 'fa-check-circle' :
                    type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle';
        
        toast.innerHTML = `
            <i class="fas ${icon}"></i>
            <div class="toast-content">
                <p>${message}</p>
                <small>${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</small>
            </div>
        `;
        
        container.appendChild(toast);
        
        // Remove toast after 4 seconds
        setTimeout(() => {
            toast.style.animation = 'toastSlide 0.5s cubic-bezier(0.4, 0, 0.2, 1) reverse forwards';
            setTimeout(() => toast.remove(), 500);
        }, 4000);
    }
}

// Khởi tạo ứng dụng
document.addEventListener('DOMContentLoaded', () => {
    window.app = new PhotoVault();
});