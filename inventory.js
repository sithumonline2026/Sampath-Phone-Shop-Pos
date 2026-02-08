// Inventory Module Logic

let currentEditingId = null;

// Load Inventory Table
async function loadInventory() {
    const tbody = document.getElementById('inventory-table-body');
    const filterCat = document.getElementById('inventory-filter-cat').value;
    const search = document.getElementById('inventory-search').value.toLowerCase();

    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4"><i class="fa-solid fa-spinner fa-spin text-primary"></i> Loading...</td></tr>';

    let query = db.products.toCollection(); // Default all

    if (filterCat !== 'all') {
        query = db.products.where('category').equals(filterCat);
    }

    let items = await query.toArray();

    // In-memory search (Dexie case insensitive search is complex without plugins)
    if (search) {
        items = items.filter(i =>
            i.name.toLowerCase().includes(search) ||
            i.sku.toLowerCase().includes(search)
        );
    }

    tbody.innerHTML = '';

    if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center py-8 text-gray-400">No items found</td></tr>';
        return;
    }

    items.forEach(item => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50 transition-colors group';

        let stockColor = 'text-gray-700';
        let stockBg = 'bg-gray-100';
        if (item.stock < 5) { stockColor = 'text-red-600'; stockBg = 'bg-red-50'; }
        if (item.stock > 20) { stockColor = 'text-green-600'; stockBg = 'bg-green-50'; }

        row.innerHTML = `
            <td class="px-6 py-4 font-mono text-xs text-gray-500">${item.sku}</td>
            <td class="px-6 py-4 font-medium text-gray-800">${item.name}</td>
            <td class="px-6 py-4 capitalize"><span class="px-2 py-1 rounded text-xs bg-gray-100 text-gray-600">${item.category}</span></td>
            <td class="px-6 py-4 text-gray-500">${formatCurrency(item.cost)}</td>
            <td class="px-6 py-4 font-semibold text-gray-800">${formatCurrency(item.price)}</td>
            <td class="px-6 py-4 text-center">
                <span class="px-3 py-1 rounded-full text-xs font-bold ${stockBg} ${stockColor}">${item.stock}</span>
            </td>
            <td class="px-6 py-4 text-right opacity-0 group-hover:opacity-100 transition-opacity">
                <button onclick="editProduct(${item.id})" class="text-blue-500 hover:text-blue-700 mx-1"><i class="fa-solid fa-pen"></i></button>
                <button onclick="deleteProduct(${item.id})" class="text-red-400 hover:text-red-600 mx-1"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Event Listeners for Filters
document.getElementById('inventory-search').addEventListener('keyup', loadInventory);
document.getElementById('inventory-filter-cat').addEventListener('change', loadInventory);

// Open Modal for New Product
function openProductModal() {
    currentEditingId = null;
    document.getElementById('modal-product').classList.remove('hidden');
    // Clear fields
    document.getElementById('p-id').value = '';
    document.getElementById('p-name').value = '';
    document.getElementById('p-sku').value = '';
    document.getElementById('p-cost').value = '';
    document.getElementById('p-price').value = '';
    document.getElementById('p-stock').value = '';
    document.getElementById('p-cat').value = 'retail';
}

// Edit Product
async function editProduct(id) {
    const item = await db.products.get(id);
    if (!item) return;

    currentEditingId = id;
    document.getElementById('p-id').value = item.id;
    document.getElementById('p-name').value = item.name;
    document.getElementById('p-sku').value = item.sku;
    document.getElementById('p-cost').value = item.cost;
    document.getElementById('p-price').value = item.price;
    document.getElementById('p-stock').value = item.stock;
    document.getElementById('p-cat').value = item.category;

    document.getElementById('modal-product').classList.remove('hidden');
}

// Save Product
async function saveProduct() {
    const name = document.getElementById('p-name').value;
    const sku = document.getElementById('p-sku').value;
    const cost = parseFloat(document.getElementById('p-cost').value) || 0;
    const price = parseFloat(document.getElementById('p-price').value) || 0;
    const stock = parseInt(document.getElementById('p-stock').value) || 0;
    const category = document.getElementById('p-cat').value;

    if (!name || !sku) {
        Swal.fire('Error', 'Name and SKU are required', 'error');
        return;
    }

    try {
        if (currentEditingId) {
            await db.products.update(currentEditingId, {
                name, sku, cost, price, stock, category
            });
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Product Updated', showConfirmButton: false, timer: 1500 });
        } else {
            // Check existing
            const existing = await db.products.where('sku').equals(sku).first();
            if (existing) {
                Swal.fire('Error', 'SKU already exists!', 'warning');
                return;
            }
            await db.products.add({
                name, sku, cost, price, stock, category
            });
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Product Added', showConfirmButton: false, timer: 1500 });
        }

        closeModal('modal-product');
        loadInventory();
        loadDashboardStats(); // Update low stock count
    } catch (e) {
        console.error(e);
        Swal.fire('Error', 'Database error occurred', 'error');
    }
}

// Delete Product
function deleteProduct(id) {
    Swal.fire({
        title: 'Are you sure?',
        text: "You won't be able to revert this!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, delete it!'
    }).then(async (result) => {
        if (result.isConfirmed) {
            await db.products.delete(id);
            loadInventory();
            Swal.fire('Deleted!', 'Item has been deleted.', 'success');
        }
    })
}
