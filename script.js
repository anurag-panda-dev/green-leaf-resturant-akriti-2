// Menu Data - Will be loaded from JSON file
let menuData = {};

// Application State
let cart = [];
let currentFilter = 'all';
let allItems = [];

// DOM Elements
const menuGrid = document.getElementById('menuGrid');
const searchInput = document.getElementById('searchInput');
const cartModal = document.getElementById('cartModal');
const cartItems = document.getElementById('cartItems');
const cartTotal = document.getElementById('cartTotal');
const cartCount = document.querySelector('.cart-count');
const filterBtns = document.querySelectorAll('.filter-btn');

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
    loadMenuData()
        .then(() => {
            initializeMenu();
            setupEventListeners();
            setupSmoothScroll();
            updateCartUI();
            
            // Initialize AOS (Animate On Scroll) if available
            if (typeof AOS !== 'undefined') {
                AOS.init({
                    duration: 800,
                    once: true
                });
            }
        })
        .catch(error => {
            console.error('Error loading menu data:', error);
            showNotification('Failed to load menu. Please refresh the page.', 'error');
        });
});

// Load Menu Data from JSON file
async function loadMenuData() {
    try {
        showLoading();
        const response = await fetch('menu.json');
        
        if (!response.ok) {
            throw new Error(`Failed to load menu: ${response.status}`);
        }
        
        menuData = await response.json();
        hideLoading();
        
        // Show success message
        console.log('Menu loaded successfully!');
        
    } catch (error) {
        hideLoading();
        console.error('Error loading menu data:', error);
        
        // Fallback: show error message
        showNotification('Unable to load menu data. Please check your connection.', 'error');
        throw error;
    }
}

// Initialize Menu
function initializeMenu() {
    // Check if menu data is loaded
    if (!menuData || Object.keys(menuData).length === 0) {
        console.warn('Menu data not loaded yet');
        return;
    }
    
    // Flatten all menu items
    allItems = Object.values(menuData).flat();
    renderMenuItems(allItems);
}

// Setup Event Listeners
function setupEventListeners() {
    // Search functionality
    searchInput.addEventListener('input', handleSearch);
    
    // Filter buttons
    filterBtns.forEach(btn => {
        btn.addEventListener('click', handleFilter);
    });
    
    // Close cart when clicking outside
    cartModal.addEventListener('click', function(e) {
        if (e.target === cartModal) {
            toggleCart();
        }
    });
    
    // Keyboard navigation
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && cartModal.classList.contains('active')) {
            toggleCart();
        }
    });
    
    // Mobile menu (if implemented)
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', toggleMobileMenu);
    }
}

// Render Menu Items
function renderMenuItems(items) {
    menuGrid.innerHTML = '';
    
    items.forEach(item => {
        const menuItem = createMenuItemElement(item);
        menuGrid.appendChild(menuItem);
    });
    
    // Add stagger animation
    const itemElements = menuGrid.querySelectorAll('.menu-item');
    itemElements.forEach((item, index) => {
        item.style.animationDelay = `${index * 0.1}s`;
    });
}

// Create Menu Item Element
function createMenuItemElement(item) {
    const menuItem = document.createElement('div');
    menuItem.className = 'menu-item';
    menuItem.setAttribute('data-category', item.category);
    
    menuItem.innerHTML = `
        <div class="item-image">
            <span class="item-emoji">${item.emoji}</span>
            ${item.badge ? `<div class="item-badge">${item.badge}</div>` : ''}
        </div>
        <div class="item-content">
            <div class="item-header">
                <h3 class="item-name">${item.name}</h3>
                <span class="item-price">$${item.price.toFixed(2)}</span>
            </div>
            <p class="item-description">${item.description}</p>
            <div class="item-footer">
                <div class="quantity-controls">
                    <button class="qty-btn" onclick="changeQuantity(${item.id}, -1)">-</button>
                    <span class="qty-display" id="qty-${item.id}">1</span>
                    <button class="qty-btn" onclick="changeQuantity(${item.id}, 1)">+</button>
                </div>
                <button class="add-to-cart" onclick="addToCart(${item.id})">
                    <i class="fas fa-plus"></i>
                    Add to Cart
                </button>
            </div>
        </div>
    `;
    
    return menuItem;
}

// Handle Search
function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase();
    const filteredItems = allItems.filter(item => {
        const matchesSearch = item.name.toLowerCase().includes(searchTerm) ||
                            item.description.toLowerCase().includes(searchTerm);
        const matchesFilter = currentFilter === 'all' || item.category === currentFilter;
        return matchesSearch && matchesFilter;
    });
    
    renderMenuItems(filteredItems);
}

// Handle Filter
function handleFilter(e) {
    const category = e.target.getAttribute('data-category');
    currentFilter = category;
    
    // Update active filter button
    filterBtns.forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    
    // Filter items
    const searchTerm = searchInput.value.toLowerCase();
    const filteredItems = allItems.filter(item => {
        const matchesSearch = item.name.toLowerCase().includes(searchTerm) ||
                            item.description.toLowerCase().includes(searchTerm);
        const matchesFilter = category === 'all' || item.category === category;
        return matchesSearch && matchesFilter;
    });
    
    renderMenuItems(filteredItems);
}

// Change Quantity
function changeQuantity(itemId, change) {
    const qtyElement = document.getElementById(`qty-${itemId}`);
    let currentQty = parseInt(qtyElement.textContent);
    const newQty = Math.max(1, currentQty + change);
    qtyElement.textContent = newQty;
    
    // Add bounce animation
    qtyElement.style.transform = 'scale(1.2)';
    setTimeout(() => {
        qtyElement.style.transform = 'scale(1)';
    }, 150);
}

// Add to Cart
function addToCart(itemId) {
    const item = allItems.find(item => item.id === itemId);
    const qtyElement = document.getElementById(`qty-${itemId}`);
    const quantity = parseInt(qtyElement.textContent);
    
    if (!item) return;
    
    // Check if item already in cart
    const existingItem = cart.find(cartItem => cartItem.id === itemId);
    
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({
            ...item,
            quantity: quantity
        });
    }
    
    // Reset quantity display
    qtyElement.textContent = '1';
    
    // Show success animation
    const addButton = qtyElement.closest('.item-footer').querySelector('.add-to-cart');
    showAddToCartSuccess(addButton);
    
    updateCartUI();
    
    // Optional: Show brief success message
    showNotification(`${item.name} added to cart!`, 'success');
}

// Show Add to Cart Success Animation
function showAddToCartSuccess(button) {
    const originalText = button.innerHTML;
    button.innerHTML = '<i class="fas fa-check"></i> Added!';
    button.style.background = '#4CAF50';
    
    setTimeout(() => {
        button.innerHTML = originalText;
        button.style.background = '';
    }, 1500);
}

// Remove from Cart
function removeFromCart(itemId) {
    cart = cart.filter(item => item.id !== itemId);
    updateCartUI();
    showNotification('Item removed from cart', 'info');
}

// Update Cart Quantity
function updateCartQuantity(itemId, change) {
    const item = cart.find(item => item.id === itemId);
    if (item) {
        item.quantity = Math.max(1, item.quantity + change);
        updateCartUI();
    }
}

// Toggle Cart Modal
function toggleCart() {
    cartModal.classList.toggle('active');
    document.body.style.overflow = cartModal.classList.contains('active') ? 'hidden' : '';
    
    if (cartModal.classList.contains('active')) {
        updateCartDisplay();
    }
}

// Update Cart UI
function updateCartUI() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = totalItems;
    
    // Animate cart count
    if (totalItems > 0) {
        cartCount.style.animation = 'bounce 0.3s ease';
        setTimeout(() => {
            cartCount.style.animation = '';
        }, 300);
    }
}

// Update Cart Display
function updateCartDisplay() {
    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart" style="font-size: 3rem; margin-bottom: 20px; opacity: 0.5;"></i>
                <p>Your cart is empty</p>
                <p>Add some delicious items to get started!</p>
            </div>
        `;
        cartTotal.textContent = '0.00';
        return;
    }
    
    cartItems.innerHTML = '';
    let total = 0;
    
    cart.forEach(item => {
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        
        cartItem.innerHTML = `
            <div class="cart-item-info">
                <h4>${item.name}</h4>
                <p>$${item.price.toFixed(2)} each</p>
            </div>
            <div class="cart-item-controls">
                <button class="qty-btn" onclick="updateCartQuantity(${item.id}, -1)">-</button>
                <span class="qty-display">${item.quantity}</span>
                <button class="qty-btn" onclick="updateCartQuantity(${item.id}, 1)">+</button>
                <span class="cart-item-price">$${itemTotal.toFixed(2)}</span>
                <button class="remove-item" onclick="removeFromCart(${item.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        
        cartItems.appendChild(cartItem);
    });
    
    cartTotal.textContent = total.toFixed(2);
}

// Checkout Function
function checkout() {
    if (cart.length === 0) {
        showNotification('Your cart is empty!', 'error');
        return;
    }
    
    // Simulate checkout process
    const checkoutBtn = document.querySelector('.checkout-btn');
    const originalText = checkoutBtn.innerHTML;
    
    checkoutBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    checkoutBtn.disabled = true;
    
    setTimeout(() => {
        showNotification('Order placed successfully! Thank you for choosing Green Leaf!', 'success');
        cart = [];
        updateCartUI();
        updateCartDisplay();
        toggleCart();
        
        checkoutBtn.innerHTML = originalText;
        checkoutBtn.disabled = false;
    }, 2000);
}

// Show Notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 3000;
        transform: translateX(100%);
        transition: transform 0.3s ease;
        max-width: 300px;
        word-wrap: break-word;
    `;
    
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Show notification
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Hide and remove notification
    setTimeout(() => {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Scroll to Menu
function scrollToMenu() {
    const menuSection = document.getElementById('menu');
    menuSection.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}

// Setup Smooth Scroll
function setupSmoothScroll() {
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href').substring(1);
            const targetSection = document.getElementById(targetId);
            
            if (targetSection) {
                // Update active nav link
                navLinks.forEach(l => l.classList.remove('active'));
                this.classList.add('active');
                
                // Smooth scroll to section
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Toggle Mobile Menu (if implemented)
function toggleMobileMenu() {
    const navbar = document.querySelector('.navbar');
    navbar.classList.toggle('mobile-active');
}

// Intersection Observer for Navigation
const observerOptions = {
    root: null,
    rootMargin: '-50% 0px -50% 0px',
    threshold: 0
};

const observer = new IntersectionObserver(function(entries) {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const id = entry.target.id;
            const navLinks = document.querySelectorAll('.nav-link');
            
            navLinks.forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('href') === `#${id}`) {
                    link.classList.add('active');
                }
            });
        }
    });
}, observerOptions);

// Observe sections
document.addEventListener('DOMContentLoaded', function() {
    const sections = document.querySelectorAll('section[id]');
    sections.forEach(section => {
        observer.observe(section);
    });
});

// Header Scroll Effect
window.addEventListener('scroll', function() {
    const header = document.querySelector('.header');
    if (window.scrollY > 100) {
        header.style.background = 'rgba(255, 255, 255, 0.98)';
        header.style.backdropFilter = 'blur(20px)';
    } else {
        header.style.background = 'rgba(255, 255, 255, 0.95)';
        header.style.backdropFilter = 'blur(10px)';
    }
});

// Add loading states
function showLoading() {
    const menuGrid = document.getElementById('menuGrid');
    menuGrid.classList.add('loading');
}

function hideLoading() {
    const menuGrid = document.getElementById('menuGrid');
    menuGrid.classList.remove('loading');
}

// Add keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + K for search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInput.focus();
    }
    
    // Ctrl/Cmd + Shift + C for cart
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'C') {
        e.preventDefault();
        toggleCart();
    }
});

// Add search suggestions (if needed)
function getSearchSuggestions(query) {
    const suggestions = allItems
        .filter(item => item.name.toLowerCase().includes(query.toLowerCase()))
        .map(item => item.name)
        .slice(0, 5);
    
    return suggestions;
}

// Performance optimization: Debounce search
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Apply debounce to search
const debouncedSearch = debounce(handleSearch, 300);
searchInput.removeEventListener('input', handleSearch);
searchInput.addEventListener('input', debouncedSearch);

// Add animation on scroll for menu items
function animateOnScroll() {
    const items = document.querySelectorAll('.menu-item');
    
    items.forEach(item => {
        const rect = item.getBoundingClientRect();
        const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
        
        if (isVisible && !item.classList.contains('animated')) {
            item.classList.add('animated');
            item.style.opacity = '1';
            item.style.transform = 'translateY(0)';
        }
    });
}

window.addEventListener('scroll', debounce(animateOnScroll, 100));

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    // Set initial styles for animation
    const items = document.querySelectorAll('.menu-item');
    items.forEach(item => {
        item.style.opacity = '0';
        item.style.transform = 'translateY(30px)';
        item.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    });
    
    // Trigger initial animation
    setTimeout(animateOnScroll, 100);
});