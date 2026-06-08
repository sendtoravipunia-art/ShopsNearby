// Customer JavaScript - handles all customer page functionality

// ===== DASHBOARD =====
async function loadCustomerDashboard() {
    if (!requireAuth('CUSTOMER')) return;
    setUserNameInNav();

    try {
        const resp = await apiCall('/api/customer/dashboard');
        const data = resp.data;

        document.getElementById('orderCount').textContent = data.recentOrdersCount || 0;
        document.getElementById('shopsCount').textContent = data.nearbyShopsCount || 0;
        if (data.village) {
            document.getElementById('villageText').textContent = 'in ' + data.village;
        }
    } catch (e) {
        showToast('Failed to load dashboard: ' + e.message, 'error');
    }

    await loadMyOrders();
}

async function loadMyOrders() {
    const tbody = document.getElementById('ordersTableBody');
    if (!tbody) return;

    try {
        const resp = await apiCall('/api/customer/orders');
        const orders = resp.data || [];

        if (orders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4"><i class="bi bi-bag-x me-2"></i>No orders yet</td></tr>';
            return;
        }

        tbody.innerHTML = orders.map(o => `
            <tr>
                <td><strong>#${o.id}</strong></td>
                <td>${o.shopName}</td>
                <td>${formatCurrency(o.totalAmount)}</td>
                <td>${getStatusBadge(o.status)}</td>
                <td>${formatDateTime(o.createdAt)}</td>
                <td>
                    ${o.status === 'PENDING' ?
                        `<button class="btn btn-sm btn-outline-danger" onclick="cancelOrder(${o.id})">
                            <i class="bi bi-x-circle me-1"></i>Cancel
                        </button>` : ''
                    }
                </td>
            </tr>
        `).join('');
    } catch (e) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="text-center text-danger">Failed to load orders</td></tr>';
    }
}

async function cancelOrder(orderId) {
    if (!confirm('Cancel this order?')) return;
    try {
        await apiCall(`/api/customer/orders/${orderId}`, 'DELETE');
        showToast('Order cancelled successfully');
        await loadMyOrders();
        await loadCustomerDashboard();
    } catch (e) {
        showToast(e.message, 'error');
    }
}

// ===== SEARCH =====
async function searchProducts() {
    const q = document.getElementById('searchQuery').value.trim();
    const village = document.getElementById('searchVillage').value.trim();
    const resultsDiv = document.getElementById('searchResults');
    const resultsSection = document.getElementById('resultsSection');

    if (!q) {
        showToast('Please enter a product name to search', 'warning');
        return;
    }

    resultsDiv.innerHTML = '<div class="text-center py-4"><div class="spinner-border text-success" role="status"></div></div>';
    resultsSection.style.display = 'block';

    try {
        let url = `/api/customer/search?q=${encodeURIComponent(q)}`;
        if (village) url += `&village=${encodeURIComponent(village)}`;

        const resp = await apiCall(url);
        const products = resp.data || [];

        if (products.length === 0) {
            resultsDiv.innerHTML = `
                <div class="empty-state">
                    <i class="bi bi-search d-block"></i>
                    <p>No products found for "<strong>${q}</strong>"${village ? ' in ' + village : ''}</p>
                </div>`;
            return;
        }

        resultsDiv.innerHTML = `
            <p class="text-muted mb-3">${products.length} product(s) found</p>
            <div class="row g-3">
                ${products.map(p => `
                    <div class="col-md-6 col-lg-4">
                        <div class="product-card">
                            <div class="product-name">${p.name}</div>
                            <div class="product-price">${formatCurrency(p.price)} <small class="text-muted fs-6">per ${p.unit || 'piece'}</small></div>
                            ${p.description ? `<div class="product-meta mt-1">${p.description}</div>` : ''}
                            <div class="product-meta mt-2">
                                <span class="badge bg-light text-dark">${p.categoryName || 'General'}</span>
                                <span class="ms-2">Stock: ${p.stock || 0} ${p.unit || ''}</span>
                            </div>
                            <div class="shop-info mt-2">
                                <div class="fw-semibold">${p.shopName}</div>
                                <div class="d-flex gap-2 mt-2 flex-wrap">
                                    <button class="btn-call" onclick="searchShopDetail(${p.shopId})">
                                        <i class="bi bi-shop"></i> View Shop
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>`;
    } catch (e) {
        resultsDiv.innerHTML = `<div class="alert alert-danger">Search failed: ${e.message}</div>`;
    }
}

async function searchShopDetail(shopId) {
    const modal = new bootstrap.Modal(document.getElementById('shopDetailModal'));
    const body = document.getElementById('shopDetailBody');
    body.innerHTML = '<div class="text-center py-4"><div class="spinner-border text-success" role="status"></div></div>';
    modal.show();

    try {
        const resp = await apiCall(`/api/customer/shops/detail/${shopId}`);
        const { shop, products } = resp.data;

        const whatsappNum = shop.whatsapp ? shop.whatsapp.replace(/\D/g, '') : null;
        const phoneNum = shop.phone ? shop.phone.replace(/\D/g, '') : null;

        body.innerHTML = `
            <div class="mb-3">
                <h5 class="text-success fw-bold">${shop.name}</h5>
                ${shop.description ? `<p class="text-muted">${shop.description}</p>` : ''}
                <div class="row g-2 mb-3">
                    <div class="col-auto"><span class="badge bg-light text-dark"><i class="bi bi-geo-alt me-1"></i>${shop.village || 'N/A'}</span></div>
                    ${shop.isDeliveryAvailable ? '<div class="col-auto"><span class="badge bg-success"><i class="bi bi-truck me-1"></i>Delivery Available</span></div>' : ''}
                </div>
                <div class="d-flex gap-2 flex-wrap">
                    ${phoneNum ? `<a href="tel:${phoneNum}" class="btn-call"><i class="bi bi-telephone"></i> Call</a>` : ''}
                    ${whatsappNum ? `<a href="https://wa.me/${whatsappNum}" target="_blank" class="btn-whatsapp"><i class="bi bi-whatsapp"></i> WhatsApp</a>` : ''}
                </div>
            </div>
            <hr>
            <h6 class="fw-bold mb-3">Available Products (${products.length})</h6>
            ${products.length === 0 ? '<p class="text-muted">No products listed</p>' :
                products.map(p => `
                    <div class="d-flex justify-content-between align-items-center border-bottom py-2">
                        <div>
                            <div class="fw-semibold">${p.name}</div>
                            <small class="text-muted">${p.categoryName || ''} | Stock: ${p.stock} ${p.unit || ''}</small>
                        </div>
                        <div class="fw-bold text-success">${formatCurrency(p.price)}</div>
                    </div>`
                ).join('')
            }`;
    } catch (e) {
        body.innerHTML = `<div class="alert alert-danger">${e.message}</div>`;
    }
}

// ===== ORDER PLACEMENT =====
let currentShopForOrder = null;
let currentCartItems = [];

function openOrderModal(shopId, shopName) {
    currentShopForOrder = { id: shopId, name: shopName };
    currentCartItems = [];
    document.getElementById('orderShopName').textContent = shopName;
    document.getElementById('cartItemsDiv').innerHTML = '<p class="text-muted">No items added yet</p>';
    document.getElementById('cartTotal').textContent = '₹0.00';
    const modal = new bootstrap.Modal(document.getElementById('placeOrderModal'));
    modal.show();
    loadShopProductsForOrder(shopId);
}

async function loadShopProductsForOrder(shopId) {
    const select = document.getElementById('productSelect');
    try {
        const resp = await apiCall(`/api/customer/shops/detail/${shopId}`);
        const products = resp.data.products || [];
        select.innerHTML = '<option value="">Select product...</option>' +
            products.map(p => `<option value="${p.id}" data-price="${p.price}" data-name="${p.name}" data-unit="${p.unit}">${p.name} - ${formatCurrency(p.price)}/${p.unit}</option>`).join('');
    } catch (e) {
        select.innerHTML = '<option value="">Failed to load products</option>';
    }
}

function addToCart() {
    const select = document.getElementById('productSelect');
    const qty = parseInt(document.getElementById('productQty').value) || 1;
    const opt = select.options[select.selectedIndex];

    if (!opt.value) { showToast('Please select a product', 'warning'); return; }

    const item = {
        productId: parseInt(opt.value),
        productName: opt.dataset.name,
        price: parseFloat(opt.dataset.price),
        unit: opt.dataset.unit,
        quantity: qty
    };

    const existing = currentCartItems.find(i => i.productId === item.productId);
    if (existing) { existing.quantity += qty; }
    else { currentCartItems.push(item); }

    renderCart();
}

function renderCart() {
    const div = document.getElementById('cartItemsDiv');
    const totalEl = document.getElementById('cartTotal');

    if (currentCartItems.length === 0) {
        div.innerHTML = '<p class="text-muted">No items added yet</p>';
        totalEl.textContent = '₹0.00';
        return;
    }

    let total = 0;
    div.innerHTML = '<div class="list-group list-group-flush">' +
        currentCartItems.map((item, idx) => {
            const subtotal = item.price * item.quantity;
            total += subtotal;
            return `<div class="list-group-item d-flex justify-content-between align-items-center px-0">
                <div>
                    <div class="fw-semibold">${item.productName}</div>
                    <small class="text-muted">${formatCurrency(item.price)} x ${item.quantity} ${item.unit}</small>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <span class="fw-bold">${formatCurrency(subtotal)}</span>
                    <button class="btn btn-sm btn-outline-danger" onclick="removeFromCart(${idx})">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>`;
        }).join('') + '</div>';

    totalEl.textContent = formatCurrency(total);
}

function removeFromCart(idx) {
    currentCartItems.splice(idx, 1);
    renderCart();
}

async function submitOrder() {
    if (!currentShopForOrder) return;
    if (currentCartItems.length === 0) { showToast('Add at least one item', 'warning'); return; }

    const deliveryAddress = document.getElementById('deliveryAddress').value.trim();
    const notes = document.getElementById('orderNotes').value.trim();

    const orderDto = {
        shopId: currentShopForOrder.id,
        deliveryAddress,
        notes,
        items: currentCartItems.map(i => ({ productId: i.productId, quantity: i.quantity }))
    };

    try {
        await apiCall('/api/customer/orders', 'POST', orderDto);
        showToast('Order placed successfully!');
        bootstrap.Modal.getInstance(document.getElementById('placeOrderModal')).hide();
        await loadMyOrders();
    } catch (e) {
        showToast(e.message, 'error');
    }
}
