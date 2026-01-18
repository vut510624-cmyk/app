// PhotoVault Intro Page - Interactive Script
class IntroPage {
    constructor() {
        this.init();
    }
    
    init() {
        // Remove preloader
        setTimeout(() => {
            document.getElementById('preloader').classList.add('loaded');
        }, 1500);
        
        // Initialize components
        this.initNavbar();
        this.initMobileMenu();
        this.initAnimations();
        this.initStatsCounters();
        this.initPricingTabs();
        this.initBackToTop();
        this.initSmoothScroll();
        this.initForm();
        
        // Add scroll event listeners
        window.addEventListener('scroll', () => {
            this.handleScroll();
        });
    }
    
    initNavbar() {
        const navbar = document.querySelector('.navbar');
        window.addEventListener('scroll', () => {
            if (window.scrollY > 100) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        });
    }
    
    initMobileMenu() {
        const menuBtn = document.getElementById('mobileMenuBtn');
        const closeBtn = document.getElementById('closeMenu');
        const mobileMenu = document.getElementById('mobileMenu');
        const mobileLinks = document.querySelectorAll('.mobile-link');
        
        menuBtn.addEventListener('click', () => {
            mobileMenu.classList.add('active');
            document.body.style.overflow = 'hidden';
        });
        
        closeBtn.addEventListener('click', () => {
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
        });
        
        mobileLinks.forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.remove('active');
                document.body.style.overflow = '';
            });
        });
    }
    
    initAnimations() {
        // Initialize AOS-like animations
        this.observeElements();
        
        // Add animation to grid items
        const gridItems = document.querySelectorAll('.grid-item');
        gridItems.forEach((item, index) => {
            setTimeout(() => {
                item.style.animationDelay = `${index * 0.1}s`;
            }, 500);
        });
        
        // Floating elements animation
        const floatingCards = document.querySelectorAll('.floating-card');
        floatingCards.forEach(card => {
            const delay = card.style.getPropertyValue('--delay') || '0s';
            card.style.animationDelay = delay;
        });
    }
    
    observeElements() {
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '50px'
        };
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const element = entry.target;
                    
                    // Handle different animation types
                    if (element.dataset.aos) {
                        const animation = element.dataset.aos;
                        const delay = element.dataset.aosDelay || 0;
                        
                        setTimeout(() => {
                            element.classList.add('aos-animate');
                        }, delay);
                    }
                    
                    // Handle stats counters
                    if (element.classList.contains('stat-number') && element.dataset.count) {
                        this.animateCounter(element);
                    }
                }
            });
        }, observerOptions);
        
        // Observe all elements with data-aos attribute
        document.querySelectorAll('[data-aos]').forEach(el => observer.observe(el));
        
        // Observe all stat numbers
        document.querySelectorAll('.stat-number[data-count]').forEach(el => observer.observe(el));
    }
    
    initStatsCounters() {
        // Initialize counter animations will be triggered by intersection observer
    }
    
    animateCounter(element) {
        if (element.classList.contains('animated')) return;
        
        element.classList.add('animated');
        const target = parseInt(element.dataset.count);
        const duration = 2000;
        const step = target / (duration / 16);
        let current = 0;
        
        const timer = setInterval(() => {
            current += step;
            if (current >= target) {
                current = target;
                clearInterval(timer);
            }
            
            if (element.id === 'ringPercent') {
                element.textContent = `${Math.round(current)}%`;
            } else {
                element.textContent = Math.round(current).toLocaleString();
            }
        }, 16);
    }
    
    initPricingTabs() {
        const tabs = document.querySelectorAll('.pricing-tab');
        const monthlyPrices = {
            free: '0đ',
            pro: '99.000đ',
            enterprise: 'Liên hệ'
        };
        
        const yearlyPrices = {
            free: '0đ',
            pro: '949.000đ',
            enterprise: 'Liên hệ'
        };
        
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                // Update active tab
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                // Update prices
                const period = tab.dataset.period;
                const priceElements = document.querySelectorAll('.price');
                
                priceElements.forEach(priceEl => {
                    const plan = priceEl.closest('.pricing-card').querySelector('.plan-name').textContent.toLowerCase();
                    
                    if (plan.includes('miễn phí')) {
                        priceEl.textContent = period === 'monthly' ? monthlyPrices.free : yearlyPrices.free;
                    } else if (plan.includes('pro')) {
                        priceEl.textContent = period === 'monthly' ? monthlyPrices.pro : yearlyPrices.pro;
                    } else if (plan.includes('doanh nghiệp')) {
                        priceEl.textContent = monthlyPrices.enterprise;
                    }
                });
            });
        });
    }
    
    initBackToTop() {
        const backToTopBtn = document.getElementById('backToTop');
        
        window.addEventListener('scroll', () => {
            if (window.scrollY > 500) {
                backToTopBtn.classList.add('visible');
            } else {
                backToTopBtn.classList.remove('visible');
            }
        });
        
        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
    
    initSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function(e) {
                e.preventDefault();
                
                const targetId = this.getAttribute('href');
                if (targetId === '#') return;
                
                const targetElement = document.querySelector(targetId);
                if (targetElement) {
                    window.scrollTo({
                        top: targetElement.offsetTop - 80,
                        behavior: 'smooth'
                    });
                }
            });
        });
    }
    
    initForm() {
        const form = document.querySelector('.cta-form');
        const emailInput = form.querySelector('input[type="email"]');
        const submitBtn = form.querySelector('button');
        
        submitBtn.addEventListener('click', (e) => {
            e.preventDefault();
            
            const email = emailInput.value.trim();
            
            if (!this.validateEmail(email)) {
                this.showNotification('Vui lòng nhập email hợp lệ', 'error');
                return;
            }
            
            // Simulate form submission
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            submitBtn.disabled = true;
            
            setTimeout(() => {
                this.showNotification('Đăng ký thành công! Bạn sẽ nhận được email xác nhận sớm.', 'success');
                emailInput.value = '';
                submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i><span>Bắt Đầu Miễn Phí</span>';
                submitBtn.disabled = false;
            }, 1500);
        });
    }
    
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }
    
    showNotification(message, type) {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
            <span>${message}</span>
        `;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);
        
        // Remove after delay
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 4000);
    }
    
    handleScroll() {
        // Update active nav link based on scroll position
        const sections = document.querySelectorAll('section[id]');
        const navLinks = document.querySelectorAll('.nav-link');
        
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (scrollY >= sectionTop - 200) {
                current = section.getAttribute('id');
            }
        });
        
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${current}`) {
                link.classList.add('active');
            }
        });
    }
}

// Initialize page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.introPage = new IntroPage();
    
    // Add notification styles
    const style = document.createElement('style');
    style.textContent = `
        .notification {
            position: fixed;
            top: 100px;
            right: 30px;
            background: rgba(255, 255, 255, 0.1);
            backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 12px;
            padding: 20px;
            display: flex;
            align-items: center;
            gap: 15px;
            color: white;
            z-index: 10000;
            transform: translateX(400px);
            transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            max-width: 400px;
        }
        
        .notification.show {
            transform: translateX(0);
        }
        
        .notification.success {
            border-left: 4px solid #4ade80;
        }
        
        .notification.error {
            border-left: 4px solid #f94144;
        }
        
        .notification i {
            font-size: 1.2rem;
        }
        
        .notification.success i {
            color: #4ade80;
        }
        
        .notification.error i {
            color: #f94144;
        }
        
        .notification span {
            font-size: 0.95rem;
        }
    `;
    document.head.appendChild(style);
});