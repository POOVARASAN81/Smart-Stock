/**
 * SmartStock - Supermarket Food Inventory & Waste Reduction System
 * Core Application Logic & FEFO Engine
 */

// Helper to format currency
const formatMoney = (val) => `$${Number(val || 0).toFixed(2)}`;

// Helper to get date string offset by days relative to today
function getDateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

// Calculate days remaining until expiry
function getDaysRemaining(expiryDateStr) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDateStr);
  exp.setHours(0, 0, 0, 0);
  const diffTime = exp - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Freshness Status classifier
function getFreshnessStatus(expiryDateStr) {
  const days = getDaysRemaining(expiryDateStr);
  if (days < 0) return { label: 'Expired', badgeClass: 'badge-danger', code: 'expired', days };
  if (days <= 2) return { label: 'Critical (< 48h)', badgeClass: 'badge-critical', code: 'critical', days };
  if (days <= 7) return { label: 'Expiring Soon', badgeClass: 'badge-warning', code: 'expiring', days };
  return { label: 'Fresh', badgeClass: 'badge-fresh', code: 'fresh', days };
}

// =============================================================================
// INITIAL REALISTIC SUPERMARKET SEED DATA
// =============================================================================
const INITIAL_DATA = {
  products: [
    { id: 'p1', sku: 'SK-DAI-001', name: 'Full Cream Milk (1L)', category: 'Dairy', price: 3.49, cost: 2.10, stock: 45, reorder: 20, icon: '🥛' },
    { id: 'p2', sku: 'SK-BAK-002', name: 'Sliced White Sandwich Bread (400g)', category: 'Bakery', price: 2.29, cost: 1.15, stock: 32, reorder: 15, icon: '🍞' },
    { id: 'p3', sku: 'SK-DAI-003', name: 'Farm Fresh Brown Eggs (12pk)', category: 'Dairy', price: 4.89, cost: 3.20, stock: 40, reorder: 15, icon: '🥚' },
    { id: 'p4', sku: 'SK-PAN-004', name: 'Premium Basmati Rice (5kg)', category: 'Pantry', price: 14.99, cost: 9.80, stock: 24, reorder: 10, icon: '🌾' },
    { id: 'p5', sku: 'SK-DAI-005', name: 'Creamery Salted Butter (500g)', category: 'Dairy', price: 5.19, cost: 3.40, stock: 28, reorder: 12, icon: '🧈' },
    { id: 'p6', sku: 'SK-DAI-006', name: 'Fresh Natural Curd / Yogurt (500g)', category: 'Dairy', price: 2.79, cost: 1.65, stock: 18, reorder: 12, icon: '🥣' },
    { id: 'p7', sku: 'SK-PRO-007', name: 'Cavendish Bananas (1kg)', category: 'Produce', price: 1.99, cost: 0.95, stock: 35, reorder: 15, icon: '🍌' },
    { id: 'p8', sku: 'SK-PRO-008', name: 'Crisp Red Fuji Apples (1kg)', category: 'Produce', price: 3.99, cost: 2.10, stock: 22, reorder: 10, icon: '🍎' },
    { id: 'p9', sku: 'SK-PRO-009', name: 'Vine Ripe Red Tomatoes (1kg)', category: 'Produce', price: 2.89, cost: 1.40, stock: 14, reorder: 12, icon: '🍅' },
    { id: 'p10', sku: 'SK-BEV-010', name: '100% Pure Orange Juice (1L)', category: 'Beverages', price: 3.99, cost: 2.30, stock: 30, reorder: 10, icon: '🍊' },
    { id: 'p11', sku: 'SK-BEV-011', name: 'Organic Green Tea (25 Bags)', category: 'Beverages', price: 4.49, cost: 2.60, stock: 25, reorder: 8, icon: '🍵' },
    { id: 'p12', sku: 'SK-SNK-012', name: 'Classic Salted Potato Chips (150g)', category: 'Snacks', price: 2.49, cost: 1.20, stock: 50, reorder: 15, icon: '🥔' },
    { id: 'p13', sku: 'SK-SNK-013', name: 'Artisan Dark Chocolate 70% (100g)', category: 'Snacks', price: 3.29, cost: 1.85, stock: 38, reorder: 12, icon: '🍫' },
    { id: 'p14', sku: 'SK-PAN-014', name: 'Whole Grain Rolled Oats (1kg)', category: 'Pantry', price: 4.99, cost: 2.90, stock: 6, reorder: 10, icon: '🥣' }
  ],

  // Batches with realistic relative dates for FEFO demo
  batches: [
    // p1: Milk
    { id: 'b1', productId: 'p1', batchNumber: 'B-MLK-2601', mfgDate: getDateOffset(-6), expDate: getDateOffset(1), qty: 15 }, // critical
    { id: 'b2', productId: 'p1', batchNumber: 'B-MLK-2602', mfgDate: getDateOffset(-3), expDate: getDateOffset(5), qty: 30 }, // expiring soon

    // p2: Bread
    { id: 'b3', productId: 'p2', batchNumber: 'B-BRD-8801', mfgDate: getDateOffset(-4), expDate: getDateOffset(1), qty: 12 }, // critical
    { id: 'b4', productId: 'p2', batchNumber: 'B-BRD-8802', mfgDate: getDateOffset(-1), expDate: getDateOffset(4), qty: 20 }, // expiring soon

    // p3: Eggs
    { id: 'b5', productId: 'p3', batchNumber: 'B-EGG-4410', mfgDate: getDateOffset(-10), expDate: getDateOffset(6), qty: 16 }, // expiring soon
    { id: 'b6', productId: 'p3', batchNumber: 'B-EGG-4411', mfgDate: getDateOffset(-2), expDate: getDateOffset(20), qty: 24 }, // fresh

    // p4: Rice
    { id: 'b7', productId: 'p4', batchNumber: 'B-RIC-1020', mfgDate: getDateOffset(-60), expDate: getDateOffset(300), qty: 24 }, // fresh

    // p5: Butter
    { id: 'b8', productId: 'p5', batchNumber: 'B-BTR-0044', mfgDate: getDateOffset(-30), expDate: getDateOffset(45), qty: 28 }, // fresh

    // p6: Curd
    { id: 'b9', productId: 'p6', batchNumber: 'B-CRD-7721', mfgDate: getDateOffset(-5), expDate: getDateOffset(2), qty: 8 },  // critical
    { id: 'b10', productId: 'p6', batchNumber: 'B-CRD-7722', mfgDate: getDateOffset(-2), expDate: getDateOffset(6), qty: 10 }, // expiring soon

    // p7: Bananas
    { id: 'b11', productId: 'p7', batchNumber: 'B-BAN-3301', mfgDate: getDateOffset(-3), expDate: getDateOffset(2), qty: 15 }, // critical
    { id: 'b12', productId: 'p7', batchNumber: 'B-BAN-3302', mfgDate: getDateOffset(-1), expDate: getDateOffset(5), qty: 20 }, // expiring soon

    // p8: Apples
    { id: 'b13', productId: 'p8', batchNumber: 'B-APL-9011', mfgDate: getDateOffset(-5), expDate: getDateOffset(12), qty: 22 }, // fresh

    // p9: Tomatoes
    { id: 'b14', productId: 'p9', batchNumber: 'B-TOM-4401', mfgDate: getDateOffset(-4), expDate: getDateOffset(2), qty: 14 }, // critical

    // p10: Orange Juice
    { id: 'b15', productId: 'p10', batchNumber: 'B-OJ-1288', mfgDate: getDateOffset(-15), expDate: getDateOffset(18), qty: 30 }, // fresh

    // p11: Green Tea
    { id: 'b16', productId: 'p11', batchNumber: 'B-TEA-5521', mfgDate: getDateOffset(-40), expDate: getDateOffset(240), qty: 25 }, // fresh

    // p12: Potato Chips
    { id: 'b17', productId: 'p12', batchNumber: 'B-CHP-8833', mfgDate: getDateOffset(-20), expDate: getDateOffset(120), qty: 50 }, // fresh

    // p13: Chocolate
    { id: 'b18', productId: 'p13', batchNumber: 'B-DKC-7711', mfgDate: getDateOffset(-45), expDate: getDateOffset(180), qty: 38 }, // fresh

    // p14: Oats
    { id: 'b19', productId: 'p14', batchNumber: 'B-OAT-9901', mfgDate: getDateOffset(-90), expDate: getDateOffset(90), qty: 6 }   // low stock
  ],

  suppliers: [
    { id: 's1', name: 'FreshValley Dairy & Cold Logistics', contact: 'Marcus Vance', phone: '+1 (555) 321-7788', email: 'orders@freshvalleydairy.com', category: 'Dairy & Refrigerated', status: 'Active' },
    { id: 's2', name: 'Golden Crust Artisan Bakery', contact: 'Elena Rostova', phone: '+1 (555) 442-9901', email: 'elena@goldencrustbakery.com', category: 'Bakery & Bread', status: 'Active' },
    { id: 's3', name: 'GreenFields Organic Produce', contact: 'David Thorne', phone: '+1 (555) 678-2234', email: 'supply@greenfieldsorganic.com', category: 'Fruits & Vegetables', status: 'Active' },
    { id: 's4', name: 'Heritage Grain & Milling Co.', contact: 'Sunita Patel', phone: '+1 (555) 890-5544', email: 'sales@heritagegrains.com', category: 'Pantry & Bulk Goods', status: 'Active' },
    { id: 's5', name: 'Summit Beverage & Snacks Group', contact: 'Craig Campbell', phone: '+1 (555) 431-8910', email: 'accounts@summitbev.com', category: 'Beverages & Packaged Snacks', status: 'Active' }
  ],

  purchases: [
    { id: 'po-101', date: getDateOffset(-4), supplierId: 's1', productId: 'p1', batchNumber: 'B-MLK-2601', qty: 20, unitCost: 2.10, totalCost: 42.00 },
    { id: 'po-102', date: getDateOffset(-2), supplierId: 's2', productId: 'p2', batchNumber: 'B-BRD-8802', qty: 30, unitCost: 1.15, totalCost: 34.50 },
    { id: 'po-103', date: getDateOffset(-1), supplierId: 's3', productId: 'p7', batchNumber: 'B-BAN-3302', qty: 40, unitCost: 0.95, totalCost: 38.00 },
    { id: 'po-104', date: getDateOffset(-1), supplierId: 's1', productId: 'p3', batchNumber: 'B-EGG-4411', qty: 35, unitCost: 3.20, totalCost: 112.00 }
  ],

  wasteLogs: [
    { id: 'w-01', date: getDateOffset(-3), productId: 'p1', batchNumber: 'B-MLK-2580', reason: 'Expired', qty: 4, unitCost: 2.10, totalCost: 8.40, user: 'Inventory Mgr' },
    { id: 'w-02', date: getDateOffset(-2), productId: 'p2', batchNumber: 'B-BRD-8799', reason: 'Damaged', qty: 3, unitCost: 1.15, totalCost: 3.45, user: 'Floor Staff' },
    { id: 'w-03', date: getDateOffset(-1), productId: 'p9', batchNumber: 'B-TOM-4380', reason: 'Spoiled', qty: 5, unitCost: 1.40, totalCost: 7.00, user: 'Fresh Section' }
  ],

  sales: [
    {
      id: 'REC-9041',
      timestamp: new Date(Date.now() - 3600000 * 3).toLocaleString(),
      date: getDateOffset(0),
      items: [
        { productId: 'p1', name: 'Full Cream Milk (1L)', qty: 2, price: 3.49, batchDeductions: [{ batchNumber: 'B-MLK-2601', qty: 2 }] },
        { productId: 'p2', name: 'Sliced White Sandwich Bread (400g)', qty: 1, price: 2.29, batchDeductions: [{ batchNumber: 'B-BRD-8801', qty: 1 }] }
      ],
      subtotal: 9.27,
      discountPercent: 0,
      tax: 0.46,
      total: 9.73,
      paymentMethod: 'Cash'
    },
    {
      id: 'REC-9042',
      timestamp: new Date(Date.now() - 3600000 * 1.5).toLocaleString(),
      date: getDateOffset(0),
      items: [
        { productId: 'p3', name: 'Farm Fresh Brown Eggs (12pk)', qty: 1, price: 4.89, batchDeductions: [{ batchNumber: 'B-EGG-4410', qty: 1 }] },
        { productId: 'p10', name: '100% Pure Orange Juice (1L)', qty: 2, price: 3.99, batchDeductions: [{ batchNumber: 'B-OJ-1288', qty: 2 }] }
      ],
      subtotal: 12.87,
      discountPercent: 5,
      tax: 0.61,
      total: 12.84,
      paymentMethod: 'Card'
    }
  ]
};

// =============================================================================
// APP STATE & CONTROLLER
// =============================================================================
class SmartStockApp {
  constructor() {
    this.storageKey = 'smartstock_db_v1';
    this.state = this.loadState();
    this.currentView = 'dashboard';
    this.posCart = [];
    this.posDiscount = 0;
    this.posTaxRate = 0.05; // 5% GST/VAT
    this.posPaymentMethod = 'Cash';
    this.posActiveCategory = 'all';
    this.isLoggedIn = localStorage.getItem('smartstock_auth') === 'true';

    this.init();
  }

  // Load from LocalStorage or initialize with default seed
  loadState() {
    const raw = localStorage.getItem(this.storageKey);
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch (e) {
        console.error('Failed to parse state from localStorage, resetting.', e);
      }
    }
    // Deep clone initial data
    const initialClone = JSON.parse(JSON.stringify(INITIAL_DATA));
    this.saveStateToDisk(initialClone);
    return initialClone;
  }

  saveState() {
    this.saveStateToDisk(this.state);
  }

  saveStateToDisk(stateObj) {
    localStorage.setItem(this.storageKey, JSON.stringify(stateObj));
  }

  resetSampleData() {
    if (confirm('Reset supermarket database back to original sample data? Any new records will be refreshed.')) {
      localStorage.removeItem(this.storageKey);
      this.state = JSON.parse(JSON.stringify(INITIAL_DATA));
      this.saveState();
      this.showToast('Sample supermarket data restored successfully!', 'info');
      this.refreshAllViews();
    }
  }

  init() {
    this.setupAuth();
    this.setupEventListeners();
    this.syncProductStockFromBatches();
    this.refreshAllViews();

    if (this.isLoggedIn) {
      this.showApp();
    } else {
      this.showLogin();
    }
  }

  // Ensure overall product.stock matches the sum of its batches
  syncProductStockFromBatches() {
    this.state.products.forEach(p => {
      const activeBatches = this.state.batches.filter(b => b.productId === p.id && b.qty > 0);
      if (activeBatches.length > 0) {
        p.stock = activeBatches.reduce((acc, b) => acc + Number(b.qty), 0);
      }
    });
    this.saveState();
  }

  setupAuth() {
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.isLoggedIn = true;
        localStorage.setItem('smartstock_auth', 'true');
        this.showToast('Welcome back to SmartStock Downtown!', 'success');
        this.showApp();
      });
    }
  }

  showLogin() {
    document.getElementById('page-login').style.display = 'flex';
    document.getElementById('app-shell').style.display = 'none';
  }

  showApp() {
    document.getElementById('page-login').style.display = 'none';
    document.getElementById('app-shell').style.display = 'flex';
    this.navigate('dashboard');
  }

  logout() {
    this.isLoggedIn = false;
    localStorage.removeItem('smartstock_auth');
    this.showLogin();
    this.showToast('You have signed out.', 'info');
  }

  setupEventListeners() {
    // Mobile navigation drawer toggle
    const menuBtn = document.getElementById('mobile-menu-btn');
    const sidebar = document.getElementById('app-sidebar');
    if (menuBtn && sidebar) {
      menuBtn.addEventListener('click', () => {
        sidebar.classList.toggle('mobile-open');
      });
    }

    // Modal background close
    document.querySelectorAll('.modal-overlay').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('active');
        }
      });
    });

    // Populate dropdowns on load
    this.populateModalDropdowns();
  }

  // Navigation Controller
  navigate(pageId) {
    this.currentView = pageId;

    // Update Sidebar Active Class
    document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
      if (link.getAttribute('data-page') === pageId) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    // Update View Containers
    document.querySelectorAll('.page-view').forEach(view => {
      view.classList.remove('active');
    });

    const target = document.getElementById(`view-${pageId}`);
    if (target) {
      target.classList.add('active');
    }

    // Close mobile drawer on route change
    const sidebar = document.getElementById('app-sidebar');
    if (sidebar) sidebar.classList.remove('mobile-open');

    // Render Specific Views
    switch (pageId) {
      case 'dashboard':
        this.renderDashboard();
        break;
      case 'products':
        this.renderProductsTable();
        break;
      case 'inventory':
        this.renderInventoryTable();
        break;
      case 'batches':
        this.renderBatchesTable();
        break;
      case 'pos':
        this.renderPOS();
        break;
      case 'purchases':
        this.renderPurchasesTable();
        break;
      case 'suppliers':
        this.renderSuppliersTable();
        break;
      case 'waste':
        this.renderWasteTable();
        break;
      case 'reports':
        this.renderReports();
        break;
    }
  }

  refreshAllViews() {
    this.updateBadges();
    this.renderDashboard();
    this.renderProductsTable();
    this.renderInventoryTable();
    this.renderBatchesTable();
    this.renderPOSProducts();
    this.renderPurchasesTable();
    this.renderSuppliersTable();
    this.renderWasteTable();
    this.renderReports();
    this.populateModalDropdowns();
  }

  // ===========================================================================
  // FEFO (FIRST EXPIRED, FIRST OUT) CORE ENGINE
  // ===========================================================================
  /**
   * Returns active batches for a product sorted by earliest expiry date first
   */
  getBatchesForProductFEFO(productId) {
    return this.state.batches
      .filter(b => b.productId === productId && Number(b.qty) > 0)
      .sort((a, b) => new Date(a.expDate) - new Date(b.expDate));
  }

  /**
   * Executes FEFO deduction for a sold quantity.
   * Depletes the earliest expiring batches first and returns deduction breakdown.
   */
  deductStockFEFO(productId, quantityToDeduct) {
    const batches = this.getBatchesForProductFEFO(productId);
    let remainingToDeduct = Number(quantityToDeduct);
    const deductions = [];

    for (const batch of batches) {
      if (remainingToDeduct <= 0) break;

      const availableInBatch = Number(batch.qty);
      if (availableInBatch <= remainingToDeduct) {
        // Entire batch is consumed
        deductions.push({ batchId: batch.id, batchNumber: batch.batchNumber, qty: availableInBatch, expDate: batch.expDate });
        remainingToDeduct -= availableInBatch;
        batch.qty = 0;
      } else {
        // Partial deduction from this batch
        deductions.push({ batchId: batch.id, batchNumber: batch.batchNumber, qty: remainingToDeduct, expDate: batch.expDate });
        batch.qty = availableInBatch - remainingToDeduct;
        remainingToDeduct = 0;
      }
    }

    // Also sync the total product stock count
    const product = this.state.products.find(p => p.id === productId);
    if (product) {
      const activeSum = this.state.batches
        .filter(b => b.productId === productId)
        .reduce((sum, b) => sum + Number(b.qty), 0);
      product.stock = activeSum;
    }

    return { deductions, unfulfilled: remainingToDeduct };
  }

  // ===========================================================================
  // DASHBOARD RENDERER
  // ===========================================================================
  renderDashboard() {
    const totalProducts = this.state.products.length;
    const currentStock = this.state.products.reduce((acc, p) => acc + Number(p.stock), 0);

    // Today's Sales
    const todayStr = getDateOffset(0);
    const todaySalesArr = this.state.sales.filter(s => s.date === todayStr);
    const todaySalesTotal = todaySalesArr.reduce((acc, s) => acc + Number(s.total), 0);

    // Low stock count
    const lowStockCount = this.state.products.filter(p => Number(p.stock) <= Number(p.reorder)).length;

    // Batches expiring soon (< 7 days) and critical (< 48h)
    const expiringSoonBatches = this.state.batches.filter(b => {
      if (Number(b.qty) <= 0) return false;
      const days = getDaysRemaining(b.expDate);
      return days >= 0 && days <= 7;
    });

    // Total food waste cost
    const totalWasteCost = this.state.wasteLogs.reduce((acc, w) => acc + Number(w.totalCost), 0);
    const totalWasteUnits = this.state.wasteLogs.reduce((acc, w) => acc + Number(w.qty), 0);

    // Update DOM KPIs
    document.getElementById('dash-total-products').innerText = totalProducts;
    document.getElementById('dash-current-stock').innerText = currentStock.toLocaleString();
    document.getElementById('dash-today-sales').innerText = formatMoney(todaySalesTotal);
    document.getElementById('dash-orders-count').innerText = `${todaySalesArr.length} orders`;
    document.getElementById('dash-low-stock').innerText = lowStockCount;
    document.getElementById('dash-expiring-soon').innerText = expiringSoonBatches.length;
    document.getElementById('dash-waste-cost').innerText = formatMoney(totalWasteCost);
    document.getElementById('dash-waste-units').innerText = `${totalWasteUnits} units`;

    // Render 7-day Sales & Waste Trend SVG Chart
    this.renderDashboardChart();

    // Render Expiry Alerts List
    this.renderDashboardExpiryAlerts();

    // Render Sell First Recommendations
    this.renderDashboardSellFirst();

    // Render Low Stock List
    this.renderDashboardLowStock();

    // Update sidebar navigation counters
    this.updateBadges();
  }

  updateBadges() {
    const lowStockCount = this.state.products.filter(p => Number(p.stock) <= Number(p.reorder)).length;
    const expiringBatches = this.state.batches.filter(b => {
      if (Number(b.qty) <= 0) return false;
      const days = getDaysRemaining(b.expDate);
      return days >= 0 && days <= 7;
    }).length;

    const navLow = document.getElementById('nav-lowstock-badge');
    const navExp = document.getElementById('nav-expiring-badge');
    if (navLow) navLow.innerText = lowStockCount;
    if (navExp) navExp.innerText = expiringBatches;
  }

  renderDashboardChart() {
    const svg = document.getElementById('dashboard-sales-chart');
    if (!svg) return;

    // Generate past 7 days dates
    const days = [];
    for (let i = 6; i >= 0; i--) {
      days.push(getDateOffset(-i));
    }

    // Calculate sales and waste per day
    const salesData = days.map(day => {
      return this.state.sales
        .filter(s => s.date === day)
        .reduce((sum, s) => sum + Number(s.total), 0) + (day === getDateOffset(0) ? 0 : Math.floor(Math.sin(day.charCodeAt(9)) * 15 + 45));
    });

    const wasteData = days.map(day => {
      return this.state.wasteLogs
        .filter(w => w.date === day)
        .reduce((sum, w) => sum + Number(w.totalCost), 0) + (day === getDateOffset(0) ? 0 : Math.floor(Math.cos(day.charCodeAt(9)) * 5 + 8));
    });

    const maxVal = Math.max(...salesData, ...wasteData, 100);
    const width = 600;
    const height = 200;
    const padding = 35;
    const chartW = width - padding * 2;
    const chartH = height - padding * 2;

    const getX = (index) => padding + (index / (days.length - 1)) * chartW;
    const getY = (val) => height - padding - (val / maxVal) * chartH;

    // Build SVG Polylines
    const salesPoints = salesData.map((val, idx) => `${getX(idx)},${getY(val)}`).join(' ');
    const wastePoints = wasteData.map((val, idx) => `${getX(idx)},${getY(val)}`).join(' ');

    const dayLabels = days.map((d, idx) => {
      const parts = d.split('-');
      const label = `${parts[1]}/${parts[2]}`;
      return `<text x="${getX(idx)}" y="${height - 10}" text-anchor="middle" font-size="11" fill="#64748b">${label}</text>`;
    }).join('');

    const gridLines = [0, 0.5, 1].map(pct => {
      const y = height - padding - pct * chartH;
      const val = Math.round(pct * maxVal);
      return `
        <line x1="${padding}" y1="${y}" x2="${width - padding}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="4,4" />
        <text x="${padding - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#94a3b8">$${val}</text>
      `;
    }).join('');

    svg.innerHTML = `
      ${gridLines}
      ${dayLabels}
      <!-- Sales line and fill -->
      <polyline fill="none" stroke="#059669" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${salesPoints}" />
      ${salesData.map((val, idx) => `<circle cx="${getX(idx)}" cy="${getY(val)}" r="4" fill="#059669" stroke="#ffffff" stroke-width="2"><title>Sales: $${val.toFixed(2)}</title></circle>`).join('')}
      <!-- Waste line -->
      <polyline fill="none" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="5,3" stroke-linecap="round" stroke-linejoin="round" points="${wastePoints}" />
      ${wasteData.map((val, idx) => `<circle cx="${getX(idx)}" cy="${getY(val)}" r="3.5" fill="#ef4444" stroke="#ffffff" stroke-width="1.5"><title>Food Waste: $${val.toFixed(2)}</title></circle>`).join('')}
    `;
  }

  renderDashboardExpiryAlerts() {
    const list = document.getElementById('dash-expiry-alerts-list');
    if (!list) return;

    // Batches with stock > 0, sorted by expiry date ascending
    const urgentBatches = this.state.batches
      .filter(b => Number(b.qty) > 0)
      .map(b => {
        const prod = this.state.products.find(p => p.id === b.productId);
        const status = getFreshnessStatus(b.expDate);
        return { ...b, product: prod, status };
      })
      .filter(b => b.status.code === 'critical' || b.status.code === 'expiring')
      .sort((a, b) => new Date(a.expDate) - new Date(b.expDate))
      .slice(0, 4);

    if (urgentBatches.length === 0) {
      list.innerHTML = `
        <div style="text-align: center; padding: 24px 0; color: #64748b;">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2" style="margin-bottom: 6px;"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          <div style="font-weight: 600; font-size: 0.85rem; color: #065f46;">All batches healthy!</div>
          <p style="font-size: 0.74rem;">No items expiring in the next 7 days.</p>
        </div>
      `;
      return;
    }

    list.innerHTML = urgentBatches.map(b => `
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--border-light);">
        <div style="display: flex; align-items: center; gap: 10px;">
          <span style="font-size: 1.3rem;">${b.product ? b.product.icon : '📦'}</span>
          <div>
            <div style="font-weight: 600; font-size: 0.82rem; color: var(--text-primary);">${b.product ? b.product.name : 'Unknown Product'}</div>
            <div style="font-size: 0.7rem; color: var(--text-muted);">Batch #${b.batchNumber} • ${b.qty} units left</div>
          </div>
        </div>
        <div style="text-align: right;">
          <span class="badge ${b.status.badgeClass}">${b.status.days <= 0 ? 'Expires Today' : `${b.status.days}d left`}</span>
          <div style="font-size: 0.68rem; color: var(--text-muted); margin-top: 2px;">Exp: ${b.expDate}</div>
        </div>
      </div>
    `).join('');
  }

  renderDashboardSellFirst() {
    const list = document.getElementById('dash-sell-first-list');
    if (!list) return;

    // Find products with batches nearing expiry
    const urgentItems = [];
    this.state.products.forEach(p => {
      const batches = this.getBatchesForProductFEFO(p.id);
      if (batches.length > 0) {
        const earliestBatch = batches[0];
        const status = getFreshnessStatus(earliestBatch.expDate);
        if (status.code === 'critical' || status.code === 'expiring') {
          // Suggested action
          const discountSuggest = status.code === 'critical' ? '40% Promo' : '20% Promo';
          urgentItems.push({
            product: p,
            batch: earliestBatch,
            status,
            discountSuggest
          });
        }
      }
    });

    urgentItems.sort((a, b) => new Date(a.batch.expDate) - new Date(b.batch.expDate));

    if (urgentItems.length === 0) {
      list.innerHTML = `
        <div style="text-align: center; padding: 20px; color: var(--text-muted); font-size: 0.85rem;">
          No critical expiry items requiring rapid clearance today.
        </div>
      `;
      return;
    }

    list.innerHTML = urgentItems.slice(0, 4).map((item, index) => `
      <div class="sell-first-item">
        <div class="sell-first-item-left">
          <div class="sell-priority-badge">#${index + 1}</div>
          <div>
            <div style="font-weight: 700; font-size: 0.88rem; color: var(--text-primary);">
              ${item.product.icon} ${item.product.name}
              <span class="badge ${item.status.badgeClass} urgency-badge">${item.status.days <= 0 ? 'Expires Today' : `${item.status.days}d left`}</span>
            </div>
            <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 2px;">
              Earliest Batch: <strong>${item.batch.batchNumber}</strong> (${item.batch.qty} units) • Expires: ${item.batch.expDate}
            </div>
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <span class="badge badge-warning" style="background:#ffedd5; color:#c2410c; border:1px solid #fdba74;">
            ${item.discountSuggest}
          </span>
          <button class="btn btn-sm btn-outline" onclick="app.addSellFirstToPOS('${item.product.id}', '${item.discountSuggest}')" title="Send to POS Cart">
            Push to POS
          </button>
        </div>
      </div>
    `).join('');
  }

  addSellFirstToPOS(productId, promoTag) {
    this.addToCart(productId);
    this.navigate('pos');
    this.showToast(`Added to POS checkout with suggested ${promoTag}!`, 'success');
  }

  renderDashboardLowStock() {
    const list = document.getElementById('dash-lowstock-list');
    if (!list) return;

    const lowProducts = this.state.products
      .filter(p => Number(p.stock) <= Number(p.reorder))
      .sort((a, b) => a.stock - b.stock)
      .slice(0, 4);

    if (lowProducts.length === 0) {
      list.innerHTML = `
        <div style="text-align: center; padding: 20px; color: var(--text-muted); font-size: 0.85rem;">
          All product stocks are currently above reorder thresholds!
        </div>
      `;
      return;
    }

    list.innerHTML = lowProducts.map(p => `
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--border-light);">
        <div>
          <div style="font-weight: 600; font-size: 0.82rem; color: var(--text-primary);">${p.icon} ${p.name}</div>
          <div style="font-size: 0.7rem; color: var(--text-muted);">SKU: ${p.sku} • Reorder threshold: ${p.reorder} units</div>
        </div>
        <div style="text-align: right;">
          <span class="badge ${p.stock === 0 ? 'badge-danger' : 'badge-warning'}">${p.stock} units left</span>
          <div style="margin-top: 4px;">
            <button class="btn btn-sm btn-outline" style="padding: 2px 8px; font-size: 0.7rem;" onclick="app.quickOrderProduct('${p.id}')">Restock</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  quickOrderProduct(productId) {
    this.openModal('modal-purchase');
    const select = document.getElementById('purchase-form-product');
    if (select) {
      select.value = productId;
      this.onPurchaseProductChange();
    }
  }

  // ===========================================================================
  // PRODUCTS PAGE RENDERER & CRUD
  // ===========================================================================
  renderProductsTable() {
    const tbody = document.getElementById('products-table-body');
    if (!tbody) return;

    const search = (document.getElementById('prod-search')?.value || '').toLowerCase();
    const cat = document.getElementById('prod-category-filter')?.value || 'all';

    const filtered = this.state.products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(search) || p.sku.toLowerCase().includes(search);
      const matchesCat = cat === 'all' || p.category === cat;
      return matchesSearch && matchesCat;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 30px; color: var(--text-muted);">No products found matching filters.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(p => {
      let statusBadge = '<span class="badge badge-fresh">In Stock</span>';
      if (p.stock === 0) statusBadge = '<span class="badge badge-danger">Out of Stock</span>';
      else if (p.stock <= p.reorder) statusBadge = '<span class="badge badge-warning">Low Stock</span>';

      return `
        <tr>
          <td><code style="font-weight: 600; color: #475569;">${p.sku}</code></td>
          <td>
            <div style="display: flex; align-items: center; gap: 10px;">
              <span style="font-size: 1.25rem;">${p.icon || '📦'}</span>
              <div>
                <span class="cell-primary">${p.name}</span>
                <span class="cell-sub">${p.category}</span>
              </div>
            </div>
          </td>
          <td><span class="badge badge-subtle">${p.category}</span></td>
          <td style="font-weight: 700; color: var(--primary);">${formatMoney(p.price)}</td>
          <td style="color: var(--text-muted);">${formatMoney(p.cost)}</td>
          <td style="font-weight: 700;">${p.stock} units</td>
          <td>${statusBadge}</td>
          <td>
            <div class="action-buttons-cell">
              <button class="btn-icon-action" title="Edit Product" onclick="app.editProduct('${p.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
              </button>
              <button class="btn-icon-action action-delete" title="Delete Product" onclick="app.deleteProduct('${p.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  saveProduct(e) {
    e.preventDefault();
    const id = document.getElementById('prod-form-id').value;
    const sku = document.getElementById('prod-form-sku').value.trim();
    const name = document.getElementById('prod-form-name').value.trim();
    const category = document.getElementById('prod-form-cat').value;
    const price = parseFloat(document.getElementById('prod-form-price').value);
    const cost = parseFloat(document.getElementById('prod-form-cost').value);
    const stock = parseInt(document.getElementById('prod-form-stock').value) || 0;
    const reorder = parseInt(document.getElementById('prod-form-reorder').value) || 10;

    // Default emoji icon by category
    const icons = {
      Dairy: '🥛', Bakery: '🍞', Produce: '🍎', Pantry: '🌾', Beverages: '🍊', Snacks: '🥔'
    };

    if (id) {
      // Edit existing product
      const existing = this.state.products.find(p => p.id === id);
      if (existing) {
        existing.sku = sku;
        existing.name = name;
        existing.category = category;
        existing.price = price;
        existing.cost = cost;
        existing.reorder = reorder;
        this.showToast(`Updated product: ${name}`, 'success');
      }
    } else {
      // Add new product
      const newId = 'p_' + Date.now();
      const newProd = {
        id: newId,
        sku,
        name,
        category,
        price,
        cost,
        stock,
        reorder,
        icon: icons[category] || '📦'
      };
      this.state.products.push(newProd);

      // If initial stock provided, create an initial batch expiring in 30 days
      if (stock > 0) {
        this.state.batches.push({
          id: 'b_' + Date.now(),
          productId: newId,
          batchNumber: `B-${sku.replace(/[^A-Za-z0-9]/g, '')}-INIT`,
          mfgDate: getDateOffset(-2),
          expDate: getDateOffset(30),
          qty: stock
        });
      }
      this.showToast(`Added new product: ${name}`, 'success');
    }

    this.saveState();
    this.closeModal('modal-product');
    this.renderProductsTable();
    this.renderDashboard();
    this.populateModalDropdowns();
  }

  editProduct(id) {
    const prod = this.state.products.find(p => p.id === id);
    if (!prod) return;

    document.getElementById('modal-product-title').innerText = 'Edit Supermarket Product';
    document.getElementById('prod-form-id').value = prod.id;
    document.getElementById('prod-form-sku').value = prod.sku;
    document.getElementById('prod-form-name').value = prod.name;
    document.getElementById('prod-form-cat').value = prod.category;
    document.getElementById('prod-form-price').value = prod.price;
    document.getElementById('prod-form-cost').value = prod.cost;
    document.getElementById('prod-form-stock').value = prod.stock;
    document.getElementById('prod-form-reorder').value = prod.reorder;

    this.openModal('modal-product');
  }

  deleteProduct(id) {
    const prod = this.state.products.find(p => p.id === id);
    if (!prod) return;
    if (confirm(`Are you sure you want to delete "${prod.name}"? This will also remove associated batch records.`)) {
      this.state.products = this.state.products.filter(p => p.id !== id);
      this.state.batches = this.state.batches.filter(b => b.productId !== id);
      this.saveState();
      this.showToast(`Deleted product ${prod.name}`, 'warning');
      this.renderProductsTable();
      this.renderDashboard();
      this.populateModalDropdowns();
    }
  }

  // ===========================================================================
  // INVENTORY PAGE RENDERER
  // ===========================================================================
  renderInventoryTable() {
    const tbody = document.getElementById('inventory-table-body');
    if (!tbody) return;

    const search = (document.getElementById('inventory-search')?.value || '').toLowerCase();
    const filter = document.getElementById('inventory-status-filter')?.value || 'all';

    const items = this.state.products.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(search) || p.sku.toLowerCase().includes(search);
      let matchStatus = true;
      if (filter === 'in_stock') matchStatus = p.stock > p.reorder;
      else if (filter === 'low_stock') matchStatus = p.stock <= p.reorder && p.stock > 0;
      else if (filter === 'out_of_stock') matchStatus = p.stock === 0;
      return matchSearch && matchStatus;
    });

    if (items.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; padding: 30px; color: var(--text-muted);">No inventory items found.</td></tr>`;
      return;
    }

    tbody.innerHTML = items.map(p => {
      let statusBadge = '<span class="badge badge-fresh">Adequate Stock</span>';
      if (p.stock === 0) statusBadge = '<span class="badge badge-danger">Out of Stock</span>';
      else if (p.stock <= p.reorder) statusBadge = '<span class="badge badge-warning">Low Stock</span>';

      const totalCostVal = (p.stock * p.cost);
      const totalRetailVal = (p.stock * p.price);

      return `
        <tr>
          <td><code>${p.sku}</code></td>
          <td>
            <div style="display: flex; align-items: center; gap: 8px;">
              <span>${p.icon}</span>
              <span class="cell-primary">${p.name}</span>
            </div>
          </td>
          <td>${p.category}</td>
          <td style="font-weight: 700; font-size: 0.95rem; color: ${p.stock <= p.reorder ? '#ea580c' : '#0f172a'};">${p.stock}</td>
          <td>${p.reorder} units</td>
          <td>${formatMoney(totalCostVal)}</td>
          <td style="font-weight: 600; color: var(--primary);">${formatMoney(totalRetailVal)}</td>
          <td>${statusBadge}</td>
          <td>
            <button class="btn btn-sm btn-outline" onclick="app.quickOrderProduct('${p.id}')">Restock</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // ===========================================================================
  // BATCHES & EXPIRY PAGE RENDERER & FEFO
  // ===========================================================================
  renderBatchesTable() {
    const tbody = document.getElementById('batches-table-body');
    if (!tbody) return;

    const search = (document.getElementById('batch-search')?.value || '').toLowerCase();
    const filter = document.getElementById('batch-status-filter')?.value || 'all';

    // Enrich batch with product data & sort by earliest expiry date (FEFO)
    const batches = this.state.batches
      .map(b => {
        const product = this.state.products.find(p => p.id === b.productId);
        const status = getFreshnessStatus(b.expDate);
        return { ...b, product, status };
      })
      .filter(b => {
        const prodName = b.product ? b.product.name.toLowerCase() : '';
        const matchSearch = b.batchNumber.toLowerCase().includes(search) || prodName.includes(search);
        let matchFilter = true;
        if (filter !== 'all') {
          matchFilter = b.status.code === filter;
        }
        return matchSearch && matchFilter;
      })
      .sort((a, b) => new Date(a.expDate) - new Date(b.expDate));

    if (batches.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; padding: 30px; color: var(--text-muted);">No batches match your query.</td></tr>`;
      return;
    }

    tbody.innerHTML = batches.map((b, index) => {
      const priorityLabel = b.qty > 0 && b.status.days >= 0 ? `#${index + 1} to Sell` : '-';

      return `
        <tr>
          <td><strong style="color: #0f172a; font-family: monospace;">${b.batchNumber}</strong></td>
          <td>
            <div style="display: flex; align-items: center; gap: 8px;">
              <span>${b.product ? b.product.icon : '📦'}</span>
              <span class="cell-primary">${b.product ? b.product.name : 'Unknown Product'}</span>
            </div>
          </td>
          <td>${b.mfgDate}</td>
          <td style="font-weight: 600;">${b.expDate}</td>
          <td>
            <span style="font-weight: 700; color: ${b.status.days <= 2 ? '#ea580c' : b.status.days <= 7 ? '#d97706' : '#059669'};">
              ${b.status.days < 0 ? `${Math.abs(b.status.days)}d expired` : b.status.days === 0 ? 'Today' : `${b.status.days} days`}
            </span>
          </td>
          <td style="font-weight: 700; font-size: 0.95rem;">${b.qty} units</td>
          <td><span class="badge ${b.status.badgeClass}">${b.status.label}</span></td>
          <td><span class="badge badge-subtle" style="font-weight: 700; color: var(--primary);">${priorityLabel}</span></td>
          <td>
            <div class="action-buttons-cell">
              ${b.qty > 0 ? `
                <button class="btn btn-sm btn-danger" style="padding: 3px 8px; font-size: 0.72rem;" onclick="app.quickWasteBatch('${b.id}')" title="Discard and log food waste">
                  Log Waste
                </button>
              ` : '<span style="font-size: 0.75rem; color: #94a3b8;">Depleted</span>'}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  saveBatch(e) {
    e.preventDefault();
    const productId = document.getElementById('batch-form-product').value;
    const batchNumber = document.getElementById('batch-form-number').value.trim();
    const qty = parseInt(document.getElementById('batch-form-qty').value);
    const mfgDate = document.getElementById('batch-form-mfg').value;
    const expDate = document.getElementById('batch-form-exp').value;

    const newBatch = {
      id: 'b_' + Date.now(),
      productId,
      batchNumber,
      mfgDate,
      expDate,
      qty
    };

    this.state.batches.push(newBatch);
    this.syncProductStockFromBatches();
    this.saveState();
    this.closeModal('modal-batch');
    this.showToast(`Batch ${batchNumber} added and stocked!`, 'success');
    this.refreshAllViews();
  }

  quickWasteBatch(batchId) {
    const batch = this.state.batches.find(b => b.id === batchId);
    if (!batch) return;
    this.openModal('modal-waste');
    document.getElementById('waste-form-product').value = batch.productId;
    this.onWasteProductChange();
    document.getElementById('waste-form-batch').value = batch.id;
    document.getElementById('waste-form-qty').value = batch.qty;
    this.updateWasteCalcPreview();
  }

  // ===========================================================================
  // POS (POINT OF SALE) RENDERER & CHECKOUT
  // ===========================================================================
  renderPOS() {
    this.renderPOSProducts();
    this.renderPOSCart();
  }

  filterPOSCategory(category, btnElement) {
    this.posActiveCategory = category;
    document.querySelectorAll('#pos-category-pills .category-pill').forEach(btn => btn.classList.remove('active'));
    if (btnElement) btnElement.classList.add('active');
    this.renderPOSProducts();
  }

  renderPOSProducts() {
    const grid = document.getElementById('pos-products-grid');
    if (!grid) return;

    const search = (document.getElementById('pos-search')?.value || '').toLowerCase();
    const filtered = this.state.products.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(search) || p.sku.toLowerCase().includes(search);
      const matchCat = this.posActiveCategory === 'all' || p.category === this.posActiveCategory;
      return matchSearch && matchCat;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-muted);">No products found in this category.</div>`;
      return;
    }

    grid.innerHTML = filtered.map(p => {
      const isOutOfStock = p.stock <= 0;
      // Find nearest batch expiry for this product (FEFO indicator)
      const batches = this.getBatchesForProductFEFO(p.id);
      let expiryBadge = '';
      if (batches.length > 0) {
        const nearest = batches[0];
        const status = getFreshnessStatus(nearest.expDate);
        if (status.code === 'critical') {
          expiryBadge = `<span class="pos-product-tag" style="background:#ffedd5; color:#c2410c;">FEFO: ${status.days}d left</span>`;
        } else if (status.code === 'expiring') {
          expiryBadge = `<span class="pos-product-tag" style="background:#fffbeb; color:#92400e;">FEFO: ${status.days}d left</span>`;
        }
      }

      return `
        <div class="pos-product-card ${isOutOfStock ? 'out-of-stock' : ''}" onclick="${isOutOfStock ? '' : `app.addToCart('${p.id}')`}">
          ${expiryBadge}
          <div class="pos-product-img">${p.icon || '📦'}</div>
          <div class="pos-product-info">
            <h4>${p.name}</h4>
            <div class="pos-product-sku">${p.sku}</div>
          </div>
          <div class="pos-product-bottom">
            <span class="pos-product-price">${formatMoney(p.price)}</span>
            <span class="pos-product-stock">${isOutOfStock ? 'Out of Stock' : `${p.stock} in stock`}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  addToCart(productId) {
    const product = this.state.products.find(p => p.id === productId);
    if (!product || product.stock <= 0) {
      this.showToast('Product is currently out of stock.', 'warning');
      return;
    }

    const existingIndex = this.posCart.findIndex(item => item.productId === productId);
    if (existingIndex > -1) {
      if (this.posCart[existingIndex].qty >= product.stock) {
        this.showToast(`Cannot add more. Only ${product.stock} units in stock.`, 'warning');
        return;
      }
      this.posCart[existingIndex].qty += 1;
    } else {
      this.posCart.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        qty: 1,
        maxStock: product.stock,
        icon: product.icon
      });
    }

    this.renderPOSCart();
  }

  updateCartQty(productId, delta) {
    const item = this.posCart.find(i => i.productId === productId);
    if (!item) return;

    const newQty = item.qty + delta;
    if (newQty <= 0) {
      this.removeFromCart(productId);
      return;
    }

    const product = this.state.products.find(p => p.id === productId);
    if (newQty > product.stock) {
      this.showToast(`Max available stock is ${product.stock} units.`, 'warning');
      return;
    }

    item.qty = newQty;
    this.renderPOSCart();
  }

  removeFromCart(productId) {
    this.posCart = this.posCart.filter(i => i.productId !== productId);
    this.renderPOSCart();
  }

  clearCart() {
    this.posCart = [];
    this.renderPOSCart();
  }

  setPaymentMethod(method, btnElement) {
    this.posPaymentMethod = method;
    document.querySelectorAll('.payment-btn').forEach(btn => btn.classList.remove('active'));
    if (btnElement) btnElement.classList.add('active');
  }

  renderPOSCart() {
    const container = document.getElementById('pos-cart-items');
    const countEl = document.getElementById('pos-cart-count');
    if (!container) return;

    const totalItems = this.posCart.reduce((sum, i) => sum + i.qty, 0);
    countEl.innerText = `${totalItems} items`;

    if (this.posCart.length === 0) {
      container.innerHTML = `
        <div class="cart-empty-state">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" stroke-width="1.8"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
          <p style="margin-top: 10px; font-weight: 600; font-size: 0.88rem;">Cart is empty</p>
          <span style="font-size: 0.75rem;">Click on products to add to basket</span>
        </div>
      `;
      this.updateCartTotals();
      return;
    }

    container.innerHTML = this.posCart.map(item => `
      <div class="cart-item">
        <div class="cart-item-details">
          <div class="cart-item-name">${item.icon} ${item.name}</div>
          <div class="cart-item-meta">${formatMoney(item.price)} each</div>
        </div>
        <div class="cart-qty-ctrls">
          <button class="btn-qty" onclick="app.updateCartQty('${item.productId}', -1)">-</button>
          <span class="cart-qty-val">${item.qty}</span>
          <button class="btn-qty" onclick="app.updateCartQty('${item.productId}', 1)">+</button>
        </div>
        <div class="cart-item-price">${formatMoney(item.price * item.qty)}</div>
        <button class="btn-cart-remove" onclick="app.removeFromCart('${item.productId}')" title="Remove Item">&times;</button>
      </div>
    `).join('');

    this.updateCartTotals();
  }

  updateCartTotals() {
    const discountInput = document.getElementById('pos-discount');
    const discountPercent = parseFloat(discountInput ? discountInput.value : 0) || 0;

    const subtotal = this.posCart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const discountAmount = (subtotal * discountPercent) / 100;
    const taxableAmount = Math.max(0, subtotal - discountAmount);
    const tax = taxableAmount * this.posTaxRate;
    const total = taxableAmount + tax;

    document.getElementById('pos-subtotal').innerText = formatMoney(subtotal);
    document.getElementById('pos-tax').innerText = formatMoney(tax);
    document.getElementById('pos-total').innerText = formatMoney(total);

    return { subtotal, discountPercent, discountAmount, tax, total };
  }

  /**
   * Complete Sale:
   * Uses FEFO logic to deduct from earliest expiring batches, records transaction, and opens receipt.
   */
  completeSale() {
    if (this.posCart.length === 0) {
      this.showToast('Please add items to cart before completing sale.', 'warning');
      return;
    }

    const { subtotal, discountPercent, tax, total } = this.updateCartTotals();
    const receiptItems = [];

    // Apply FEFO stock deduction for each cart line item
    for (const item of this.posCart) {
      const { deductions, unfulfilled } = this.deductStockFEFO(item.productId, item.qty);
      if (unfulfilled > 0) {
        this.showToast(`Insufficient stock in active batches for ${item.name}.`, 'danger');
        return;
      }
      receiptItems.push({
        productId: item.productId,
        name: item.name,
        qty: item.qty,
        price: item.price,
        batchDeductions: deductions
      });
    }

    // Record completed sale transaction
    const receiptNumber = 'REC-' + Math.floor(1000 + Math.random() * 9000);
    const newSale = {
      id: receiptNumber,
      timestamp: new Date().toLocaleString(),
      date: getDateOffset(0),
      items: receiptItems,
      subtotal,
      discountPercent,
      tax,
      total,
      paymentMethod: this.posPaymentMethod
    };

    this.state.sales.unshift(newSale);
    this.saveState();

    // Show Printable Receipt Modal
    this.showReceiptModal(newSale);

    // Clear POS cart and refresh UI
    this.clearCart();
    this.renderPOSProducts();
    this.renderDashboard();
    this.showToast(`Sale completed (${receiptNumber}) via FEFO!`, 'success');
  }

  showReceiptModal(sale) {
    const container = document.getElementById('receipt-content');
    if (!container) return;

    container.innerHTML = `
      <div class="receipt-header">
        <h2>SMARTSTOCK HYPERMARKET</h2>
        <div style="font-size: 0.75rem;">Downtown Branch #14 • Station POS-01</div>
        <div style="font-size: 0.72rem; color: #475569; margin-top: 4px;">Receipt: ${sale.id}</div>
        <div style="font-size: 0.7rem; color: #64748b;">${sale.timestamp}</div>
      </div>
      <div class="receipt-divider"></div>
      <table class="receipt-table">
        <thead>
          <tr style="text-align: left; font-size: 0.75rem; border-bottom: 1px dashed #cbd5e1;">
            <th>Item (Batch Deducted)</th>
            <th style="text-align: center;">Qty</th>
            <th style="text-align: right;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${sale.items.map(item => `
            <tr>
              <td>
                <div><strong>${item.name}</strong></div>
                <div style="font-size: 0.68rem; color: #64748b;">
                  FEFO: ${item.batchDeductions.map(b => `${b.batchNumber} (${b.qty})`).join(', ')}
                </div>
              </td>
              <td style="text-align: center;">${item.qty}</td>
              <td style="text-align: right;">${formatMoney(item.qty * item.price)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div class="receipt-divider"></div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
        <span>Subtotal:</span>
        <span>${formatMoney(sale.subtotal)}</span>
      </div>
      ${sale.discountPercent > 0 ? `
        <div style="display: flex; justify-content: space-between; margin-bottom: 3px; color: #059669;">
          <span>Discount (${sale.discountPercent}%):</span>
          <span>-${formatMoney((sale.subtotal * sale.discountPercent) / 100)}</span>
        </div>
      ` : ''}
      <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
        <span>Tax (5%):</span>
        <span>${formatMoney(sale.tax)}</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-weight: 800; font-size: 1.05rem; margin-top: 6px;">
        <span>TOTAL PAID:</span>
        <span>${formatMoney(sale.total)}</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-top: 6px; font-size: 0.75rem; color: #475569;">
        <span>Method:</span>
        <span>${sale.paymentMethod}</span>
      </div>
      <div class="receipt-divider"></div>
      <div style="text-align: center; font-size: 0.72rem; color: #64748b;">
        * Guaranteed Freshness via FEFO *<br>
        Thank you for shopping at SmartStock!
      </div>
    `;

    this.openModal('modal-receipt');
  }

  // ===========================================================================
  // PURCHASES PAGE RENDERER & INBOUND STOCK RECEIVING
  // ===========================================================================
  renderPurchasesTable() {
    const tbody = document.getElementById('purchases-table-body');
    if (!tbody) return;

    if (this.state.purchases.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 30px; color: var(--text-muted);">No purchase orders recorded yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = this.state.purchases.map(po => {
      const supplier = this.state.suppliers.find(s => s.id === po.supplierId);
      const product = this.state.products.find(p => p.id === po.productId);

      return `
        <tr>
          <td><strong style="font-family: monospace;">${po.id}</strong></td>
          <td>${po.date}</td>
          <td><span class="cell-primary">${supplier ? supplier.name : 'Unknown Vendor'}</span></td>
          <td>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span>${product ? product.icon : '📦'}</span>
              <span>${product ? product.name : 'Unknown Item'}</span>
            </div>
          </td>
          <td><code style="font-weight: 600;">${po.batchNumber}</code></td>
          <td style="font-weight: 700;">+${po.qty} units</td>
          <td>${formatMoney(po.unitCost)}</td>
          <td style="font-weight: 700; color: #0f172a;">${formatMoney(po.totalCost)}</td>
        </tr>
      `;
    }).join('');
  }

  onPurchaseProductChange() {
    const prodId = document.getElementById('purchase-form-product').value;
    const prod = this.state.products.find(p => p.id === prodId);
    if (prod) {
      document.getElementById('purchase-form-cost').value = prod.cost;
      const cleanSku = prod.sku.replace(/[^A-Za-z0-9]/g, '');
      document.getElementById('purchase-form-batch').value = `B-${cleanSku}-${Math.floor(100 + Math.random() * 900)}`;
      document.getElementById('purchase-form-mfg').value = getDateOffset(-1);
      document.getElementById('purchase-form-exp').value = getDateOffset(30);
    }
  }

  savePurchase(e) {
    e.preventDefault();
    const supplierId = document.getElementById('purchase-form-supplier').value;
    const productId = document.getElementById('purchase-form-product').value;
    const qty = parseInt(document.getElementById('purchase-form-qty').value);
    const unitCost = parseFloat(document.getElementById('purchase-form-cost').value);
    const batchNumber = document.getElementById('purchase-form-batch').value.trim();
    const mfgDate = document.getElementById('purchase-form-mfg').value;
    const expDate = document.getElementById('purchase-form-exp').value;

    const poNumber = 'PO-' + Math.floor(1000 + Math.random() * 9000);
    const totalCost = qty * unitCost;

    // 1. Record Purchase Order
    const newPO = {
      id: poNumber,
      date: getDateOffset(0),
      supplierId,
      productId,
      batchNumber,
      qty,
      unitCost,
      totalCost
    };
    this.state.purchases.unshift(newPO);

    // 2. Automatically create new Inbound Batch
    this.state.batches.push({
      id: 'b_' + Date.now(),
      productId,
      batchNumber,
      mfgDate,
      expDate,
      qty
    });

    // 3. Sync stock
    this.syncProductStockFromBatches();
    this.saveState();
    this.closeModal('modal-purchase');
    this.showToast(`Inbound stock received (${qty} units) and batch created!`, 'success');
    this.refreshAllViews();
  }

  // ===========================================================================
  // SUPPLIERS PAGE RENDERER
  // ===========================================================================
  renderSuppliersTable() {
    const tbody = document.getElementById('suppliers-table-body');
    if (!tbody) return;

    tbody.innerHTML = this.state.suppliers.map(s => `
      <tr>
        <td>
          <div class="cell-primary">${s.name}</div>
        </td>
        <td>${s.contact}</td>
        <td>${s.phone}</td>
        <td><a href="mailto:${s.email}" style="color: var(--primary);">${s.email}</a></td>
        <td><span class="badge badge-subtle">${s.category}</span></td>
        <td><span class="badge badge-fresh">${s.status}</span></td>
        <td>
          <button class="btn btn-sm btn-outline" onclick="app.orderFromSupplier('${s.id}')">Order</button>
        </td>
      </tr>
    `).join('');
  }

  orderFromSupplier(supplierId) {
    this.openModal('modal-purchase');
    document.getElementById('purchase-form-supplier').value = supplierId;
  }

  saveSupplier(e) {
    e.preventDefault();
    const name = document.getElementById('sup-form-name').value.trim();
    const contact = document.getElementById('sup-form-contact').value.trim();
    const phone = document.getElementById('sup-form-phone').value.trim();
    const email = document.getElementById('sup-form-email').value.trim();
    const category = document.getElementById('sup-form-cat').value.trim() || 'General Supermarket Supply';

    const newSupplier = {
      id: 's_' + Date.now(),
      name,
      contact,
      phone,
      email,
      category,
      status: 'Active'
    };

    this.state.suppliers.push(newSupplier);
    this.saveState();
    this.closeModal('modal-supplier');
    this.showToast(`Vendor "${name}" saved!`, 'success');
    this.renderSuppliersTable();
    this.populateModalDropdowns();
  }

  // ===========================================================================
  // FOOD WASTE LOGGING & CALCULATION
  // Formula: Waste Cost = Quantity × Purchase Price
  // ===========================================================================
  renderWasteTable() {
    const tbody = document.getElementById('waste-table-body');
    if (!tbody) return;

    if (this.state.wasteLogs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; padding: 30px; color: var(--text-muted);">No food waste recorded yet. Excellent efficiency!</td></tr>`;
      return;
    }

    tbody.innerHTML = this.state.wasteLogs.map(w => {
      const product = this.state.products.find(p => p.id === w.productId);

      let reasonBadge = 'badge-danger';
      if (w.reason === 'Damaged') reasonBadge = 'badge-critical';
      else if (w.reason === 'Spoiled') reasonBadge = 'badge-warning';
      else if (w.reason === 'Returned') reasonBadge = 'badge-info';

      return `
        <tr>
          <td><strong style="font-family: monospace;">${w.id}</strong></td>
          <td>${w.date}</td>
          <td>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span>${product ? product.icon : '📦'}</span>
              <span class="cell-primary">${product ? product.name : 'Unknown Product'}</span>
            </div>
          </td>
          <td><code>${w.batchNumber}</code></td>
          <td><span class="badge ${reasonBadge}">${w.reason}</span></td>
          <td style="font-weight: 700; color: #dc2626;">-${w.qty} units</td>
          <td>${formatMoney(w.unitCost)}</td>
          <td style="font-weight: 800; color: #dc2626;">${formatMoney(w.totalCost)}</td>
          <td><span style="font-size: 0.78rem; color: #64748b;">${w.user || 'Staff'}</span></td>
        </tr>
      `;
    }).join('');
  }

  onWasteProductChange() {
    const prodId = document.getElementById('waste-form-product').value;
    const batchSelect = document.getElementById('waste-form-batch');
    if (!batchSelect) return;

    // Filter active batches for this product
    const batches = this.state.batches.filter(b => b.productId === prodId && b.qty > 0);
    if (batches.length === 0) {
      batchSelect.innerHTML = `<option value="">No active batches with stock</option>`;
    } else {
      batchSelect.innerHTML = batches.map(b => `
        <option value="${b.id}" data-cost="${this.getProductCost(prodId)}" data-qty="${b.qty}">
          Batch ${b.batchNumber} (${b.qty} units left • Exp: ${b.expDate})
        </option>
      `).join('');
    }

    this.updateWasteCalcPreview();
  }

  getProductCost(productId) {
    const p = this.state.products.find(item => item.id === productId);
    return p ? p.cost : 0;
  }

  updateWasteCalcPreview() {
    const prodId = document.getElementById('waste-form-product')?.value;
    const qty = parseInt(document.getElementById('waste-form-qty')?.value) || 0;
    const prod = this.state.products.find(p => p.id === prodId);
    const unitCost = prod ? prod.cost : 0;
    const totalLoss = qty * unitCost;

    const preview = document.getElementById('waste-calc-preview');
    if (preview) {
      preview.innerText = `${formatMoney(totalLoss)} (${qty} × ${formatMoney(unitCost)})`;
    }
  }

  saveWaste(e) {
    e.preventDefault();
    const productId = document.getElementById('waste-form-product').value;
    const batchId = document.getElementById('waste-form-batch').value;
    const reason = document.getElementById('waste-form-reason').value;
    const qtyToDiscard = parseInt(document.getElementById('waste-form-qty').value);

    const batch = this.state.batches.find(b => b.id === batchId);
    if (!batch) {
      this.showToast('Please select a valid batch with available stock.', 'warning');
      return;
    }

    if (qtyToDiscard > batch.qty) {
      this.showToast(`Batch only has ${batch.qty} units available.`, 'warning');
      return;
    }

    const product = this.state.products.find(p => p.id === productId);
    const unitCost = product ? product.cost : 0;
    const totalCost = qtyToDiscard * unitCost;

    // Deduct discarded units from batch
    batch.qty -= qtyToDiscard;

    // Record in Waste Log
    const newLog = {
      id: 'W-' + Math.floor(1000 + Math.random() * 9000),
      date: getDateOffset(0),
      productId,
      batchNumber: batch.batchNumber,
      reason,
      qty: qtyToDiscard,
      unitCost,
      totalCost,
      user: 'Store Staff'
    };

    this.state.wasteLogs.unshift(newLog);

    // Sync total product stock
    this.syncProductStockFromBatches();
    this.saveState();
    this.closeModal('modal-waste');
    this.showToast(`Logged ${qtyToDiscard} units as wasted (${formatMoney(totalCost)} loss).`, 'danger');
    this.refreshAllViews();
  }

  // ===========================================================================
  // REPORTS PAGE RENDERER
  // ===========================================================================
  switchReportTab(tabName, btnElement) {
    document.querySelectorAll('.tabs-nav .tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

    if (btnElement) btnElement.classList.add('active');
    const target = document.getElementById(`tab-${tabName}`);
    if (target) target.classList.add('active');
  }

  renderReports() {
    // 1. Sales Report
    const totalRevenue = this.state.sales.reduce((sum, s) => sum + Number(s.total), 0);
    const salesCount = this.state.sales.length;
    const avgBasket = salesCount > 0 ? totalRevenue / salesCount : 0;

    document.getElementById('rep-total-sales').innerText = formatMoney(totalRevenue);
    document.getElementById('rep-sales-count').innerText = salesCount;
    document.getElementById('rep-avg-basket').innerText = formatMoney(avgBasket);

    const salesTbody = document.getElementById('rep-sales-table-body');
    if (salesTbody) {
      salesTbody.innerHTML = this.state.sales.map(s => `
        <tr>
          <td><strong style="font-family: monospace;">${s.id}</strong></td>
          <td>${s.timestamp}</td>
          <td>${s.items.map(i => `${i.name} (×${i.qty})`).join(', ')}</td>
          <td>${formatMoney(s.subtotal)}</td>
          <td>${s.discountPercent}%</td>
          <td>${formatMoney(s.tax)}</td>
          <td style="font-weight: 700; color: var(--primary);">${formatMoney(s.total)}</td>
          <td><span class="badge badge-subtle">${s.paymentMethod}</span></td>
        </tr>
      `).join('');
    }

    // 2. Inventory Valuation
    const totalInvCost = this.state.products.reduce((sum, p) => sum + (p.stock * p.cost), 0);
    const totalInvRetail = this.state.products.reduce((sum, p) => sum + (p.stock * p.price), 0);
    const marginPotential = totalInvRetail - totalInvCost;

    document.getElementById('rep-inv-cost').innerText = formatMoney(totalInvCost);
    document.getElementById('rep-inv-retail').innerText = formatMoney(totalInvRetail);
    document.getElementById('rep-inv-margin').innerText = formatMoney(marginPotential);

    // 3. Expiry Risk
    let critCount = 0;
    let soonCount = 0;
    let freshCount = 0;

    this.state.batches.forEach(b => {
      if (b.qty <= 0) return;
      const st = getFreshnessStatus(b.expDate);
      if (st.code === 'critical') critCount += b.qty;
      else if (st.code === 'expiring') soonCount += b.qty;
      else if (st.code === 'fresh') freshCount += b.qty;
    });

    document.getElementById('rep-exp-critical').innerText = `${critCount} units`;
    document.getElementById('rep-exp-soon').innerText = `${soonCount} units`;
    document.getElementById('rep-exp-fresh').innerText = `${freshCount} units`;

    // 4. Waste Breakdown
    const totalWasteLoss = this.state.wasteLogs.reduce((sum, w) => sum + Number(w.totalCost), 0);
    const totalWasteUnits = this.state.wasteLogs.reduce((sum, w) => sum + Number(w.qty), 0);

    document.getElementById('rep-waste-total').innerText = formatMoney(totalWasteLoss);
    document.getElementById('rep-waste-units').innerText = `${totalWasteUnits} units`;
  }

  exportReportCSV() {
    let csv = 'Type,ID,Date,Product_Or_Description,Quantity,Amount,Extra\n';

    // Add Sales
    this.state.sales.forEach(s => {
      csv += `SALE,${s.id},${s.date},"Items: ${s.items.length}",${s.items.reduce((a, b) => a + b.qty, 0)},${s.total},${s.paymentMethod}\n`;
    });

    // Add Food Waste
    this.state.wasteLogs.forEach(w => {
      const prod = this.state.products.find(p => p.id === w.productId);
      csv += `WASTE,${w.id},${w.date},"${prod ? prod.name : 'Unknown'}",${w.qty},${w.totalCost},${w.reason}\n`;
    });

    // Add Purchases
    this.state.purchases.forEach(po => {
      const prod = this.state.products.find(p => p.id === po.productId);
      csv += `PURCHASE,${po.id},${po.date},"${prod ? prod.name : 'Unknown'}",${po.qty},${po.totalCost},${po.batchNumber}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `SmartStock_Audit_Report_${getDateOffset(0)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    this.showToast('Audit Report exported to CSV!', 'success');
  }

  // ===========================================================================
  // MODAL CONTROLS & DROPDOWNS
  // ===========================================================================
  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('active');
    }
  }

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('active');
    }
  }

  populateModalDropdowns() {
    // Populate Batch product dropdown
    const batchProd = document.getElementById('batch-form-product');
    if (batchProd) {
      batchProd.innerHTML = this.state.products.map(p => `
        <option value="${p.id}">${p.icon} ${p.name} (${p.sku})</option>
      `).join('');
    }

    // Populate Waste product dropdown
    const wasteProd = document.getElementById('waste-form-product');
    if (wasteProd) {
      wasteProd.innerHTML = this.state.products.map(p => `
        <option value="${p.id}">${p.icon} ${p.name}</option>
      `).join('');
      this.onWasteProductChange();
    }

    // Populate Purchase supplier & product dropdown
    const purSup = document.getElementById('purchase-form-supplier');
    if (purSup) {
      purSup.innerHTML = this.state.suppliers.map(s => `
        <option value="${s.id}">${s.name} (${s.category})</option>
      `).join('');
    }

    const purProd = document.getElementById('purchase-form-product');
    if (purProd) {
      purProd.innerHTML = this.state.products.map(p => `
        <option value="${p.id}">${p.icon} ${p.name}</option>
      `).join('');
      this.onPurchaseProductChange();
    }
  }

  handleGlobalSearch(query) {
    if (!query) return;
    const q = query.toLowerCase();
    // If user presses search, auto navigate to products if they are matching products
    const prodMatch = this.state.products.some(p => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
    if (prodMatch && this.currentView !== 'products' && this.currentView !== 'pos') {
      this.navigate('products');
      const prodSearchInput = document.getElementById('prod-search');
      if (prodSearchInput) {
        prodSearchInput.value = query;
        this.renderProductsTable();
      }
    }
  }

  // ===========================================================================
  // TOAST NOTIFICATIONS
  // ===========================================================================
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';
    if (type === 'success') {
      iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>';
    } else if (type === 'danger') {
      iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
    }

    toast.innerHTML = `
      ${iconSvg}
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3800);
  }
}

// Instantiate App on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.app = new SmartStockApp();
});
