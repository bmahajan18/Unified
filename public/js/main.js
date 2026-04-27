// ===== Global State =====
let currentUser = null;

function isSeller() {
  return currentUser && currentUser.role === 'seller';
}

function isConsumer() {
  return currentUser && currentUser.role === 'consumer';
}

// ===== Navbar Injection =====
function injectNavbar() {
  const nav = document.createElement('nav');
  nav.className = 'navbar';
  nav.innerHTML = `
    <div class="nav-container">
      <a href="/" class="nav-brand">🛒 ProductViewer</a>
      <ul class="nav-links">
        <li><a href="/">Home</a></li>
        <li><a href="/catalog">Catalog</a></li>
        ${currentUser && isSeller() ? `<li><a href="/dashboard">Dashboard</a></li>` : ''}
      </ul>
      <div class="nav-auth">
        <a href="/cart" class="cart-icon" style="color:white; font-size:1.2rem;">
          🛒
          <span class="cart-badge" id="navCartCount" style="display:none;">0</span>
        </a>
        ${currentUser
          ? `<span class="user-name">Hi, ${currentUser.name} <span style="opacity:0.7; font-size:0.8rem; text-transform:uppercase;">(${currentUser.role})</span>
             <button class="btn-nav btn-nav-outline" onclick="logout()">Logout</button>`
          : `<a href="/login" class="btn-nav btn-nav-outline">Login</a>
             <a href="/signup" class="btn-nav btn-nav-solid">Sign Up</a>`
        }
      </div>
  `;
  document.body.insertBefore(nav, document.body.firstChild);
}

// ===== Auth Check =====
async function checkAuth() {
  try {
    const res = await fetch('/api/auth/me');
    const data = await res.json();
    currentUser = data.user;
    injectNavbar();
    updateCartCount();
  } catch (e) {
    currentUser = null;
    injectNavbar();
  }
}

// ===== Logout =====
async function logout() {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  } catch (e) {
    showToast('Logout failed', 'error');
  }
}

// ===== Cart Count =====
async function updateCartCount() {
  if (!currentUser || !isConsumer()) return;
  try {
    const res = await fetch('/api/cart');
    const items = await res.json();
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const badge = document.getElementById('navCartCount');
    if (badge) {
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    }
  } catch (e) {
    console.error('Failed to fetch cart count');
  }
}

// ===== Toast Notifications =====
function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ===== Format Price =====
function formatPrice(price) {
  return '$' + parseFloat(price).toFixed(2);
}

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', checkAuth);
