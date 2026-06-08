// Shopkeeper JavaScript - handles all shopkeeper page functionality

let allCategories = [];
let editingProductId = null;
let allOrders = [];

// ===== DASHBOARD =====
async function loadShopkeeperDashboard() {
    if (!requireAuth('SHOPKEEPER')) return;
    setUserNameInNav();

    try {
        const resp = await apiCall('/api/shopkeeper/dashboard');
        const data = resp.data;

        const el = id => document.getElementById(id);
        if (el('totalProducts')) el('totalProducts').textContent = data.totalProducts || 0;
        if (el('pendingOrders')) el('pendingOrders').textContent = data.pendingOrders || 0;
        if (el('totalOrders')) el('totalOrders').textContent = data.totalOrders || 0;

        if (!data.hasShop) {
            const alertEl = document.getElementById('noShopAlert');
            if (alertEl) alertEl.style.display = 'block';
        }

        await loadRecentOrders();
    } catch (e) {
        showToast('Failed to load dashboard: ' + e.message, 'error');
    }
}

async function loadRecentOrders() {
    const tbody = document.getElementById('recentOrdersBody');
    if (!tbody) return;

    try {
        const resp = await apiCall('/api/shopkeeper/orders');
        const orders = (resp.data || []).slice(0, 5);
        allOrders = resp.data || [];

        if (orders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">No orders yet</td></tr>';
            return;
        }

        tbody.innerHTML = orders.map(o => `
            <tr>
                <td><strong>#${o.id}</strong></td>
                <td>${o.customerName}</td>
                <td>${formatCurrency(o.totalAmount)}</td>
                <td>${getStatusBadge(o.status)}</td>
                <td>${formatDateTime(o.createdAt)}</td>
                <td>${getOrderActionButtons(o)}</td>
            </tr>
        `).join('');
    } catch (e) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="text-center text-danger">Failed to load orders</td></tr>';
    }
}

function getOrderActionButtons(order) {
    if (order.status === 'DELIVERED' || order.status === 'CANCELLED') {
        return `<span class="text-muted small">-</span>`;
    }
    const actions = [];
    if (order.status === 'PENDING') {
        actions.push(`<button class="btn btn-sm btn-primary me-1" onclick="updateOrderStatus(${order.id},'CONFIRMED')">Confirm</button>`);
        actions.push(`<button class="btn btn-sm btn-outline-danger" onclick="updateOrderStatus(${order.id},'CANCELLED')">Cancel</button>`);
    }
    if (order.status === 'CONFIRMED') {
        actions.push(`<button class="btn btn-sm btn-success me-1" onclick="updateOrderStatus(${order.id},'DELIVERED')">Delivered</button>`);
        actions.push(`<button class="btn btn-sm btn-outline-danger" onclick="updateOrderStatus(${order.id},'CANCELLED')">Cancel</button>`);
    }
    return actions.join('');
}

async function updateOrderStatus(orderId, status) {
    try {
        await apiCall(`/api/shopkeeper/orders/${orderId}/status`, 'PUT', { status });
        showToast(`Order ${status.toLowerCase()} successfully`);
        await loadRecentOrders();
        await loadShopkeeperDashboard();
        if (typeof loadAllOrders === 'function') await loadAllOrders();
    } catch (e) {
        showToast(e.message, 'error');
    }
}

// ===== SHOP SETUP =====
async function loadShopSetup() {
    if (!requireAuth('SHOPKEEPER')) return;
    setUserNameInNav();

    try {
        const resp = await apiCall('/api/shopkeeper/shop');
        const shop = resp.data;
        fillShopForm(shop);
        document.getElementById('formTitle').textContent = 'Update Your Shop';
        document.getElementById('saveBtn').textContent = 'Update Shop';
    } catch (e) {
        // No shop yet - that's okay
    }
}

function fillShopForm(shop) {
    const f = id => document.getElementById(id);
    if (!shop) return;
    if (f('shopName')) f('shopName').value = shop.name || '';
    if (f('shopDesc')) f('shopDesc').value = shop.description || '';
    if (f('shopVillage')) f('shopVillage').value = shop.village || '';
    if (f('shopAddress')) f('shopAddress').value = shop.address || '';
    if (f('shopPhone')) f('shopPhone').value = shop.phone || '';
    if (f('shopWhatsapp')) f('shopWhatsapp').value = shop.whatsapp || '';
    if (f('shopDelivery')) f('shopDelivery').checked = shop.isDeliveryAvailable || false;
}

async function saveShop(event) {
    event.preventDefault();
    const f = id => document.getElementById(id);

    const shopData = {
        name: f('shopName').value.trim(),
        description: f('shopDesc').value.trim(),
        village: f('shopVillage').value.trim(),
        address: f('shopAddress').value.trim(),
        phone: f('shopPhone').value.trim(),
        whatsapp: f('shopWhatsapp').value.trim(),
        isDeliveryAvailable: f('shopDelivery').checked
    };

    if (!shopData.name || !shopData.village) {
        showToast('Shop name and village are required', 'warning');
        return;
    }

    const saveBtn = f('saveBtn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';

    try {
        let resp;
        try {
            await apiCall('/api/shopkeeper/shop');
            resp = await apiCall('/api/shopkeeper/shop', 'PUT', shopData);
            showToast('Shop updated successfully!');
        } catch (e) {
            resp = await apiCall('/api/shopkeeper/shop', 'POST', shopData);
            showToast('Shop created successfully!');
        }

        setTimeout(() => window.location.href = '/shopkeeper/dashboard.html', 1000);
    } catch (e) {
        showToast(e.message, 'error');
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Shop';
    }
}

// ===== PRODUCTS =====
async function loadProducts() {
    if (!requireAuth('SHOPKEEPER')) return;
    setUserNameInNav();

    await loadCategoriesForSelect();

    const tbody = document.getElementById('productsTableBody');
    try {
        const resp = await apiCall('/api/shopkeeper/products');
        const products = resp.data || [];

        if (products.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-5"><i class="bi bi-box-seam d-block fs-1 mb-2 opacity-50"></i>No products yet. Add your first product!</td></tr>';
            return;
        }

        tbody.innerHTML = products.map(p => `
            <tr>
                <td><strong>${p.name}</strong>${p.description ? `<br><small class="text-muted">${p.description.substring(0, 50)}</small>` : ''}</td>
                <td><span class="badge bg-light text-dark">${p.categoryName || '-'}</span></td>
                <td class="fw-bold text-success">${formatCurrency(p.price)}</td>
                <td>${p.stock || 0} ${p.unit || ''}</td>
                <td>
                    <div class="form-check form-switch">
                        <input class="form-check-input" type="checkbox" ${p.isAvailable ? 'checked' : ''}
                               onchange="toggleProduct(${p.id}, this)">
                    </div>
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="openEditProduct(${p.id})">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteProduct(${p.id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (e) {
        showToast('Failed to load products: ' + e.message, 'error');
    }
}

async function loadCategoriesForSelect() {
    try {
        const resp = await apiCall('/api/public/categories');
        allCategories = resp.data || [];
        const select = document.getElementById('productCategory');
        if (select) {
            select.innerHTML = '<option value="">Select category...</option>' +
                allCategories.map(c => `<option value="${c.id}" data-name="${c.name}">${c.name}</option>`).join('');
        }
    } catch (e) {
        console.error('Failed to load categories', e);
    }
}

function openAddProduct() {
    editingProductId = null;
    document.getElementById('productModalTitle').textContent = 'Add New Product';
    document.getElementById('productForm').reset();
    const modal = new bootstrap.Modal(document.getElementById('productModal'));
    modal.show();
}

async function openEditProduct(productId) {
    editingProductId = productId;
    document.getElementById('productModalTitle').textContent = 'Edit Product';

    try {
        const resp = await apiCall('/api/shopkeeper/products');
        const products = resp.data || [];
        const product = products.find(p => p.id === productId);

        if (!product) { showToast('Product not found', 'error'); return; }

        const f = id => document.getElementById(id);
        f('productName').value = product.name || '';
        f('productDesc').value = product.description || '';
        f('productCategory').value = product.categoryId || '';
        f('productPrice').value = product.price || '';
        f('productStock').value = product.stock || '';
        f('productUnit').value = product.unit || 'piece';
        f('productAvailable').checked = product.isAvailable;

        const modal = new bootstrap.Modal(document.getElementById('productModal'));
        modal.show();
    } catch (e) {
        showToast(e.message, 'error');
    }
}

async function saveProduct(event) {
    event.preventDefault();
    const f = id => document.getElementById(id);

    const catSelect = f('productCategory');
    const catOpt = catSelect.options[catSelect.selectedIndex];

    const productData = {
        name: f('productName').value.trim(),
        description: f('productDesc').value.trim(),
        categoryId: catSelect.value ? parseInt(catSelect.value) : null,
        categoryName: catOpt && catOpt.dataset.name ? catOpt.dataset.name : '',
        price: parseFloat(f('productPrice').value) || 0,
        stock: parseInt(f('productStock').value) || 0,
        unit: f('productUnit').value,
        isAvailable: f('productAvailable').checked
    };

    if (!productData.name) { showToast('Product name is required', 'warning'); return; }

    const saveBtn = f('saveProductBtn');
    saveBtn.disabled = true;

    try {
        if (editingProductId) {
            await apiCall(`/api/shopkeeper/products/${editingProductId}`, 'PUT', productData);
            showToast('Product updated successfully!');
        } else {
            await apiCall('/api/shopkeeper/products', 'POST', productData);
            showToast('Product added successfully!');
        }
        bootstrap.Modal.getInstance(document.getElementById('productModal')).hide();
        await loadProducts();
    } catch (e) {
        showToast(e.message, 'error');
    } finally {
        saveBtn.disabled = false;
    }
}

async function toggleProduct(productId, checkbox) {
    try {
        await apiCall(`/api/shopkeeper/products/${productId}/toggle`, 'PUT');
        showToast('Product availability updated');
    } catch (e) {
        checkbox.checked = !checkbox.checked;
        showToast(e.message, 'error');
    }
}

async function deleteProduct(productId) {
    if (!confirm('Delete this product? This cannot be undone.')) return;
    try {
        await apiCall(`/api/shopkeeper/products/${productId}`, 'DELETE');
        showToast('Product deleted');
        await loadProducts();
    } catch (e) {
        showToast(e.message, 'error');
    }
}

// ===== ORDERS =====
async function loadAllOrders() {
    if (!requireAuth('SHOPKEEPER')) return;
    setUserNameInNav();

    try {
        const resp = await apiCall('/api/shopkeeper/orders');
        allOrders = resp.data || [];
        renderOrdersTable(allOrders);
    } catch (e) {
        showToast('Failed to load orders: ' + e.message, 'error');
    }
}

function renderOrdersTable(orders) {
    const tbody = document.getElementById('ordersTableBody');
    if (!tbody) return;

    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-5"><i class="bi bi-bag-x d-block fs-1 mb-2 opacity-50"></i>No orders found</td></tr>';
        return;
    }

    tbody.innerHTML = orders.map(o => `
        <tr>
            <td><strong>#${o.id}</strong></td>
            <td>${o.customerName}</td>
            <td>${formatCurrency(o.totalAmount)}</td>
            <td>${getStatusBadge(o.status)}</td>
            <td>${o.deliveryAddress || '-'}</td>
            <td>${formatDateTime(o.createdAt)}</td>
            <td>${getOrderActionButtons(o)}</td>
        </tr>
    `).join('');
}

function filterOrders(status) {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    event.target.classList.add('active');

    if (!status) {
        renderOrdersTable(allOrders);
    } else {
        renderOrdersTable(allOrders.filter(o => o.status === status));
    }
}
