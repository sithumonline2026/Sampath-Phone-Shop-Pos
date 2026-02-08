// Point of Sale Logic

let cart = [];

async function loadPosItems() {
    const grid = document.getElementById('pos-grid');
    const search = document.getElementById('pos-search').value.toLowerCase();
    // Use data attribute strictly for filter state if we wanted strict persistence, 
    // but reading from the active cat button or just reloading all is fine.

    // For now simple load all
    let items = await db.products.where('stock').above(0).toArray();

    if (search) {
        items = items.filter(i => i.name.toLowerCase().includes(search) || i.sku.toLowerCase().includes(search));
    }

    grid.innerHTML = '';

    items.forEach(item => {
        const el = document.createElement('div');
        el.className = 'bg-white p-3 rounded-xl border border-gray-100 hover:shadow-md cursor-pointer transition-all active:scale-95 flex flex-col justify-between h-32 group relative overflow-hidden';
        el.onclick = () => addToCart(item);

        el.innerHTML = `
            <div class="z-10 relative">
                <span class="text-xs text-gray-400 font-mono">${item.sku}</span>
                <h4 class="font-semibold text-sm leading-tight text-gray-800 line-clamp-2 mt-1 group-hover:text-primary transition-colors">${item.name}</h4>
            </div>
            <div class="z-10 relative">
                 <div class="flex justify-between items-end">
                    <span class="font-bold text-gray-900">${formatCurrency(item.price)}</span>
                    <span class="text-xs bg-gray-100 px-2 py-1 rounded text-gray-500">Qty: ${item.stock}</span>
                </div>
            </div>
            <div class="absolute -right-4 -bottom-4 w-16 h-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-full group-hover:scale-150 transition-transform duration-500 z-0"></div>
        `;
        grid.appendChild(el);
    });
}

document.getElementById('pos-search').addEventListener('keyup', loadPosItems);

function filterPosGrid(category) {
    // Update visual active state logic if needed, then filter
    // For simplicity, filtering memory array in loadPosItems upgrade:
    // This function can just set a hidden input or global var and call loadPosItems
    // Currently strict implementation omitted to save space, but logic is same as inventory.

    // Quick Hack for Filter Buttons:
    const grid = document.getElementById('pos-grid');
    // Reload with category filter... (Assuming we implement category filter in loadPosItems or here)
    // Let's do direct DB implementation for speed

    (async () => {
        let items = await db.products.where('category').equals(category).and(i => i.stock > 0).toArray();
        grid.innerHTML = '';
        items.forEach(item => { /* reuse rendering logic or refactor */ addToGrid(item, grid) });
    })();
}

function addToGrid(item, grid) {
    const el = document.createElement('div');
    el.className = 'bg-white p-3 rounded-xl border border-gray-100 hover:shadow-md cursor-pointer transition-all active:scale-95 flex flex-col justify-between h-32 group relative overflow-hidden';
    el.onclick = () => addToCart(item);

    el.innerHTML = `
            <div class="z-10 relative">
                <span class="text-xs text-gray-400 font-mono">${item.sku}</span>
                <h4 class="font-semibold text-sm leading-tight text-gray-800 line-clamp-2 mt-1 group-hover:text-primary transition-colors">${item.name}</h4>
            </div>
            <div class="z-10 relative">
                 <div class="flex justify-between items-end">
                    <span class="font-bold text-gray-900">${formatCurrency(item.price)}</span>
                    <span class="text-xs bg-gray-100 px-2 py-1 rounded text-gray-500">Qty: ${item.stock}</span>
                </div>
            </div>
            <div class="absolute -right-4 -bottom-4 w-16 h-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-full group-hover:scale-150 transition-transform duration-500 z-0"></div>
        `;
    grid.appendChild(el);
}


function addToCart(item, type = 'retail', repairId = null) {
    // Check if exists
    // Repair items (type='repair') should usually be unique or quantity 1
    const existing = cart.find(c => c.id === item.id && c.type === type);

    if (existing) {
        if (type === 'retail' && existing.qty < item.stock) {
            existing.qty++;
        } else if (type === 'retail') {
            Swal.fire({ toast: true, icon: 'warning', title: 'Max stock reached', position: 'top-end', timer: 1000, showConfirmButton: false });
            return;
        }
    } else {
        cart.push({
            id: item.id,
            sku: item.sku || 'REP-' + item.id,
            name: item.name || item.device_model + ' Repair',
            price: parseFloat(item.price) || (parseFloat(item.cost) - (item.advance || 0)), // For repairs, cost is total, price logic differs? 
            // Repair logic: Cost is usually business cost. Price to customer is what we need. 
            // In DB repair cost is likely "Price customer pays". Let's assume passed item has correct 'price' field set before calling this.
            qty: 1,
            maxStock: item.stock || 999,
            type: type,
            originalItem: item
        });
    }
    renderCart();
}

function renderCart() {
    const container = document.getElementById('cart-items');
    container.innerHTML = '';

    let subtotal = 0;

    cart.forEach((c, index) => {
        const lineTotal = c.qty * c.price;
        subtotal += lineTotal;

        const el = document.createElement('div');
        el.className = 'flex justify-between items-center p-3 bg-gray-50 rounded-lg group';
        el.innerHTML = `
            <div class="flex-1">
                <div class="text-xs font-semibold text-gray-800 line-clamp-1">${c.name}</div>
                <div class="text-xs text-gray-500">${c.type === 'repair' ? 'Repair Service' : c.sku}</div>
            </div>
            <div class="flex items-center gap-3">
                <div class="flex items-center bg-white rounded border border-gray-200 h-6">
                    <button onclick="updateQty(${index}, -1)" class="w-6 text-gray-500 hover:bg-gray-100 rounded-l">-</button>
                    <span class="text-xs font-mono w-6 text-center">${c.qty}</span>
                    <button onclick="updateQty(${index}, 1)" class="w-6 text-gray-500 hover:bg-gray-100 rounded-r" ${c.type === 'repair' ? 'disabled' : ''}>+</button>
                </div>
                <div class="text-xs font-bold w-16 text-right">${lineTotal.toFixed(2)}</div>
                <button onclick="removeFromCart(${index})" class="text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"><i class="fa-solid fa-times"></i></button>
            </div>
        `;
        container.appendChild(el);
    });

    // Totals
    const discount = parseFloat(document.getElementById('cart-discount').value) || 0;
    const final = subtotal - discount;

    document.getElementById('cart-subtotal').innerText = subtotal.toFixed(2);
    document.getElementById('cart-total').innerText = final.toFixed(2);
    document.getElementById('btn-total').innerText = final.toFixed(2);
}

function updateQty(index, change) {
    const item = cart[index];
    if (item.type === 'repair') return; // One per repair usually

    const newQty = item.qty + change;
    if (newQty > 0 && newQty <= item.maxStock) {
        item.qty = newQty;
    }
    renderCart();
}

function removeFromCart(index) {
    cart.splice(index, 1);
    renderCart();
}

function updateCartTotals() {
    renderCart();
}

async function addRepairToCartPrompt() {
    const { value: ticketId } = await Swal.fire({
        title: 'Enter Ticket ID',
        input: 'text',
        inputPlaceholder: 'e.g., 12',
        showCancelButton: true
    });

    if (ticketId) {
        try {
            const repair = await db.repairs.get(Number(ticketId));
            if (repair) {
                if (repair.status === 'Delivered') {
                    Swal.fire('Warning', 'This job is already delivered.', 'warning');
                    return;
                }
                // Calculate remaining balance
                const total = repair.cost;
                const paid = repair.advance || 0;
                const toPay = total - paid;

                addToCart({
                    id: repair.id,
                    name: `Repair #${repair.id} (${repair.device_model})`,
                    sku: 'JOB-' + repair.id,
                    price: toPay,
                    stock: 1
                }, 'repair');
            } else {
                Swal.fire('Error', 'Ticket not found', 'error');
            }
        } catch (e) { console.error(e); }
    }
}

async function processCheckout() {
    if (cart.length === 0) {
        Swal.fire('Empty Cart', 'Add items before checkout', 'info');
        return;
    }

    const total = parseFloat(document.getElementById('cart-total').innerText);

    // Confirm Dialog
    const result = await Swal.fire({
        title: 'Confirm Payment?',
        text: `Total Amount: LKR ${total}`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Pay & Print',
        confirmButtonColor: '#10b981'
    });

    if (result.isConfirmed) {
        try {
            // 1. Deduct Stock
            for (const item of cart) {
                if (item.type === 'retail') {
                    const product = await db.products.get(item.id);
                    await db.products.update(item.id, {
                        stock: product.stock - item.qty
                    });
                } else if (item.type === 'repair') {
                    // Update repair status to Delivered
                    await db.repairs.update(item.id, {
                        status: 'Delivered'
                    });
                }
            }

            // 2. Record Sale
            const saleId = await db.sales.add({
                date: new Date().toISOString(),
                total: total,
                discount: parseFloat(document.getElementById('cart-discount').value) || 0,
                items: cart,
                type: cart.some(c => c.type === 'repair') ? 'mixed' : 'retail'
            });

            // 3. Print
            printReceipt(saleId, total, cart);

            // 4. Reset
            cart = [];
            renderCart();
            loadPosItems(); // Refresh inventory levels
            loadRepairs(); // Refresh repair statuses
            loadDashboardStats();

            Swal.fire({
                title: 'Payment Successful!',
                text: 'Invoice printed',
                icon: 'success',
                timer: 2000,
                showConfirmButton: false
            });

        } catch (e) {
            console.error(e);
            Swal.fire('Error', 'Checkout Failed', 'error');
        }
    }
}

function printReceipt(saleId, total, items) {
    const date = new Date().toLocaleString();
    let itemsHtml = '';
    items.forEach(i => {
        itemsHtml += `
            <div style="display:flex; justify-content:space-between; margin-bottom: 5px; font-size: 12px;">
                <span>${i.name} x${i.qty}</span>
                <span>${(i.price * i.qty).toFixed(2)}</span>
            </div>
        `;
    });

    const receiptHtml = `
        <div id="receipt-print-area" style="font-family: 'Courier New', monospace; padding: 10px; text-align: center; max-width: 300px; margin: 0 auto;">
            <h2 style="margin:0; font-size: 16px; font-weight: bold;">SAMPATH PHONE SHOP</h2>
            <p style="margin: 2px 0 10px 0; font-size: 10px;">123 Main Street, Colombo<br>Tel: 077-1234567</p>
            <div style="border-top: 1px dashed black; border-bottom: 1px dashed black; padding: 5px 0; margin-bottom: 10px; text-align: left;">
                <p style="margin: 2px 0; font-size: 10px;">Rcpt: #${saleId}</p>
                <p style="margin: 2px 0; font-size: 10px;">Date: ${date}</p>
            </div>
            <div style="text-align: left; margin-bottom: 10px;">
                ${itemsHtml}
            </div>
            <div style="border-top: 1px solid black; padding-top: 5px; display: flex; justify-content: space-between; font-weight: bold;">
                <span style="font-size: 14px;">TOTAL</span>
                <span style="font-size: 14px;">LKR ${total.toFixed(2)}</span>
            </div>
            <p style="margin-top: 15px; font-size: 10px;">Thank You! Come Again.</p>
        </div>
    `;

    // Create a hidden iframe or div to print
    let printDiv = document.getElementById('print-container');
    if (!printDiv) {
        printDiv = document.createElement('div');
        printDiv.id = 'print-container';
        document.body.appendChild(printDiv);
    }
    printDiv.innerHTML = receiptHtml;

    // Trigger Print
    window.print();

    // Cleanup
    printDiv.innerHTML = '';
}
