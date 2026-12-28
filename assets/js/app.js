const defaultTransactions = [
  { name: 'Lương tháng 12', category: 'Lương', date: '2026-12-25', amount: 28500000, type: 'income', icon: 'payments' },
  { name: 'Ăn trưa cùng đồng nghiệp', category: 'Ăn uống', date: '2026-12-27', amount: 185000, type: 'expense', icon: 'restaurant' },
  { name: 'Tiền thuê căn hộ', category: 'Nhà cửa', date: '2026-12-26', amount: 6500000, type: 'expense', icon: 'home' },
  { name: 'Grab đi làm', category: 'Di chuyển', date: '2026-12-26', amount: 72000, type: 'expense', icon: 'directions_car' },
  { name: 'Hoàn tiền mua sắm', category: 'Khác', date: '2026-12-24', amount: 320000, type: 'income', icon: 'account_balance' },
  { name: 'Mua sách', category: 'Mua sắm', date: '2026-12-23', amount: 245000, type: 'expense', icon: 'shopping_bag' }
];

const icons = {
  'Ăn uống': 'restaurant',
  'Nhà cửa': 'home',
  'Di chuyển': 'directions_car',
  'Mua sắm': 'shopping_bag',
  'Lương': 'payments',
  'Khác': 'receipt'
};
const pageTitles = {
  overview: 'Tổng quan',
  transactions: 'Thu chi',
  budgets: 'Ngân sách',
  goals: 'Mục tiêu'
};
const money = new Intl.NumberFormat('vi-VN');
const storageKey = 'so-personal-finance-transactions';
const landingPage = document.querySelector('.landing-page');
const appShell = document.querySelector('.app-shell');
const views = [...document.querySelectorAll('.view')];
const navLinks = [...document.querySelectorAll('.nav-link')];
const modal = document.getElementById('transaction-modal');
const form = document.getElementById('transaction-form');
const toast = document.getElementById('toast');
let toastTimer;
let transactions = loadTransactions();

function loadTransactions() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return [...defaultTransactions];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error('Dữ liệu giao dịch không hợp lệ.');
    return parsed;
  } catch (error) {
    console.error('Không thể tải dữ liệu giao dịch đã lưu:', error);
    return [...defaultTransactions];
  }
}

function saveTransactions() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(transactions));
  } catch (error) {
    console.error('Không thể lưu dữ liệu giao dịch:', error);
    showToast('Không lưu được dữ liệu trên trình duyệt này.');
  }
}

function formatAmount(amount) {
  return `${money.format(amount)} ₫`;
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short' }).format(date);
}

function transactionRow(item) {
  const isIncome = item.type === 'income';
  const icon = icons[item.category] || 'receipt';
  const sign = isIncome ? '+' : '−';
  return `<tr>
    <td><div class="transaction-name"><span class="transaction-icon ${isIncome ? 'income-icon' : ''}"><span class="material-symbols-outlined">${icon}</span></span><span>${escapeHtml(item.name)}<small>${escapeHtml(item.category)}</small></span></div></td>
    <td>${formatDate(item.date)}</td>
    <td>${isIncome ? 'Thu nhập' : 'Chi tiêu'}</td>
    <td class="amount-cell ${isIncome ? 'income-amount' : 'expense-amount'}">${sign}${formatAmount(item.amount)}</td>
  </tr>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function renderTransactions() {
  const newestFirst = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
  document.getElementById('recent-transactions').innerHTML = newestFirst.slice(0, 4).map(transactionRow).join('');
  const query = document.getElementById('transaction-search').value.trim().toLocaleLowerCase('vi');
  const filter = document.getElementById('transaction-filter').value;
  const filtered = newestFirst.filter(item => {
    const matchesText = `${item.name} ${item.category}`.toLocaleLowerCase('vi').includes(query);
    return matchesText && (filter === 'all' || item.type === filter);
  });
  document.getElementById('all-transactions').innerHTML = filtered.map(transactionRow).join('');
  document.getElementById('empty-transactions').hidden = filtered.length !== 0;
  document.getElementById('nav-count').textContent = transactions.length;
}

function showLanding(updateHistory = true) {
  landingPage.hidden = false;
  appShell.hidden = true;
  appShell.classList.remove('auth-hidden');
  document.getElementById('auth-screen').hidden = true;
  document.getElementById('sidebar').classList.remove('open');
  if (updateHistory) history.replaceState(null, '', '#home');
}

function openView(name) {
  if (name === 'home') {
    showLanding();
    return;
  }
  if (name === 'login' || name === 'register') {
    openAuth(name);
    return;
  }
  if (!pageTitles[name]) return;
  landingPage.hidden = true;
  appShell.hidden = false;
  appShell.classList.remove('auth-hidden');
  document.getElementById('auth-screen').hidden = true;
  views.forEach(view => {
    const isActive = view.id === `view-${name}`;
    view.hidden = !isActive;
    view.classList.toggle('active', isActive);
  });
  navLinks.forEach(link => link.classList.toggle('active', link.dataset.view === name));
  document.getElementById('breadcrumb-current').textContent = pageTitles[name];
  document.getElementById('sidebar').classList.remove('open');
  history.replaceState(null, '', `#${name}`);
}

function openAuth(name) {
  const authViews = [...document.querySelectorAll('.auth-view')];
  const activeAuthView = document.getElementById(`auth-${name}`);
  if (!activeAuthView) return;
  landingPage.hidden = true;
  appShell.hidden = true;
  views.forEach(view => { view.hidden = true; });
  authViews.forEach(view => { view.hidden = view !== activeAuthView; });
  appShell.classList.add('auth-hidden');
  document.getElementById('auth-screen').hidden = false;
  document.getElementById('sidebar').classList.remove('open');
  history.replaceState(null, '', `#${name}`);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2600);
}

function openModal() {
  form.reset();
  form.elements.date.value = new Date().toISOString().slice(0, 10);
  document.getElementById('form-message').textContent = '';
  modal.hidden = false;
  form.elements.name.focus();
}

function closeModal() {
  modal.hidden = true;
}

navLinks.forEach(link => link.addEventListener('click', () => openView(link.dataset.view)));
document.querySelectorAll('[data-open-view]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    openView(link.dataset.openView);
  });
});
document.querySelectorAll('[data-auth-view]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    openAuth(link.dataset.authView);
  });
});
document.querySelectorAll('[data-action="add"]').forEach(button => button.addEventListener('click', openModal));
document.getElementById('close-modal').addEventListener('click', closeModal);
document.getElementById('cancel-modal').addEventListener('click', closeModal);
modal.addEventListener('click', event => {
  if (event.target === modal) closeModal();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !modal.hidden) closeModal();
});
document.getElementById('transaction-search').addEventListener('input', renderTransactions);
document.getElementById('transaction-filter').addEventListener('change', renderTransactions);
document.getElementById('landing-search-input').addEventListener('input', event => {
  const query = event.currentTarget.value.trim().toLocaleLowerCase('vi');
  let visibleCards = 0;
  document.querySelectorAll('.landing-tool-card').forEach(card => {
    const matches = card.textContent.toLocaleLowerCase('vi').includes(query);
    card.hidden = !matches;
    if (matches) visibleCards += 1;
  });
  document.getElementById('landing-search-empty').hidden = visibleCards !== 0;
});
document.getElementById('menu-toggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});
document.querySelectorAll('[data-toggle-password]').forEach(button => {
  button.addEventListener('click', () => {
    const input = button.parentElement.querySelector('input');
    const showing = input.type === 'password';
    input.type = showing ? 'text' : 'password';
    button.setAttribute('aria-label', showing ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    button.querySelector('.material-symbols-outlined').textContent = showing ? 'visibility_off' : 'visibility';
  });
});

document.getElementById('login-form').addEventListener('submit', event => {
  event.preventDefault();
  const authForm = event.currentTarget;
  if (!authForm.reportValidity()) return;
  authForm.reset();
  showToast('Bản demo: thông tin đăng nhập chưa được xác thực.');
  showLanding();
});
document.getElementById('register-form').addEventListener('submit', event => {
  event.preventDefault();
  const authForm = event.currentTarget;
  if (!authForm.reportValidity()) return;
  const message = document.getElementById('register-message');
  if (authForm.elements.password.value !== authForm.elements.confirmPassword.value) {
    message.textContent = 'Mật khẩu xác nhận chưa khớp.';
    authForm.elements.confirmPassword.focus();
    return;
  }
  authForm.reset();
  showToast('Biểu mẫu hợp lệ. Bản demo chưa lưu tài khoản.');
  showLanding();
});
document.getElementById('forgot-password').addEventListener('click', () => {
  document.getElementById('login-message').textContent = 'Chức năng khôi phục cần kết nối dịch vụ xác thực.';
});

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const fields = new FormData(form);
  const amount = Number(fields.get('amount'));
  if (!Number.isFinite(amount) || amount <= 0) {
    document.getElementById('form-message').textContent = 'Vui lòng nhập số tiền lớn hơn 0.';
    return;
  }
  const category = String(fields.get('category'));
  transactions.unshift({
    name: String(fields.get('name')).trim(),
    category,
    date: String(fields.get('date')),
    amount,
    type: String(fields.get('type')),
    icon: icons[category] || 'receipt'
  });
  saveTransactions();
  renderTransactions();
  closeModal();
  showToast('Đã thêm giao dịch vào sổ của bạn.');
});

document.getElementById('edit-budget').addEventListener('click', () => showToast('Bạn có thể theo dõi các hạn mức hiện tại trong bản demo này.'));
document.getElementById('budget-period').addEventListener('click', () => showToast('Đang xem ngân sách tháng 12, 2026.'));
document.getElementById('add-goal').addEventListener('click', () => showToast('Tạo mục tiêu sẽ sớm có trong phiên bản tiếp theo.'));
document.querySelector('[data-add-goal]').addEventListener('click', () => showToast('Tạo mục tiêu sẽ sớm có trong phiên bản tiếp theo.'));
document.querySelector('.notification-button').addEventListener('click', () => showToast('Bạn đã xem các thông báo mới nhất.'));

const budgetRows = [
  ['Ăn uống', 'restaurant', 'food', 5200000, 7000000, '#a78bfa'],
  ['Nhà cửa', 'home', 'home', 6500000, 8000000, '#34d399'],
  ['Di chuyển', 'directions_car', 'travel', 1200000, 2500000, '#60a5fa'],
  ['Mua sắm', 'shopping_bag', 'pink', 3500000, 5000000, '#ec4899'],
  ['Khác', 'receipt', 'food', 2000000, 2500000, '#f5b942']
];
document.getElementById('budget-details').innerHTML = budgetRows.map(([name, icon, style, spent, limit, color]) => {
  const progress = Math.min(100, Math.round(spent / limit * 100));
  return `<div class="budget-detail-row"><div class="budget-detail-title"><span class="category-icon ${style}"><span class="material-symbols-outlined">${icon}</span></span>${name}</div><div class="budget-detail-progress"><small>${formatAmount(spent)} / ${formatAmount(limit)}</small><div class="mini-track"><i style="width:${progress}%;background:${color}"></i></div></div><b>${progress}%</b></div>`;
}).join('');

const initialView = location.hash.slice(1);
if (pageTitles[initialView]) {
  openView(initialView);
} else if (initialView === 'login' || initialView === 'register') {
  openAuth(initialView);
} else {
  showLanding(false);
}
renderTransactions();
