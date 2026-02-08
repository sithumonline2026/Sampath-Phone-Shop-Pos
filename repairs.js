// Repair Management Logic

async function loadRepairs() {
    const tbody = document.getElementById('repair-table-body');
    const search = document.getElementById('repair-search').value.toLowerCase();
    const filterStatus = document.getElementById('repair-filter-status').value;

    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4"><i class="fa-solid fa-spinner fa-spin text-primary"></i> Loading...</td></tr>';

    let items = await db.repairs.reverse().toArray(); // Newest first

    if (filterStatus !== 'all') {
        items = items.filter(i => i.status === filterStatus);
    }

    if (search) {
        items = items.filter(i =>
            i.id.toString().includes(search) ||
            i.customer_name.toLowerCase().includes(search) ||
            i.customer_phone.includes(search)
        );
    }

    tbody.innerHTML = '';
    const emptyState = document.getElementById('repair-empty-state');

    if (items.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    } else {
        emptyState.classList.add('hidden');
    }

    const statusColors = {
        'Received': 'bg-gray-100 text-gray-600',
        'Checking': 'bg-yellow-100 text-yellow-700',
        'Waiting for Parts': 'bg-orange-100 text-orange-700',
        'Repaired': 'bg-blue-100 text-blue-700',
        'Delivered': 'bg-green-100 text-green-700',
        'Cancelled': 'bg-red-100 text-red-700'
    };

    items.forEach(job => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50 transition-colors border-b border-gray-50';

        const badgeClass = statusColors[job.status] || 'bg-gray-100';

        row.innerHTML = `
            <td class="px-6 py-4 font-mono text-xs text-primary font-bold">#${job.id}</td>
            <td class="px-6 py-4">
                <div class="text-sm font-medium text-gray-900">${job.customer_name}</div>
                <div class="text-xs text-gray-500">${job.customer_phone}</div>
            </td>
            <td class="px-6 py-4">
                <div class="text-sm text-gray-800">${job.device_model}</div>
                <div class="text-xs text-gray-400 font-mono">${job.device_imei}</div>
            </td>
            <td class="px-6 py-4 text-sm text-gray-600 max-w-xs truncate" title="${job.issue}">${job.issue}</td>
            <td class="px-6 py-4">
                 <span class="px-2 py-1 rounded-full text-xs font-semibold ${badgeClass}">${job.status}</span>
            </td>
            <td class="px-6 py-4 text-xs text-gray-500">
                ${new Date(job.created_at).toLocaleDateString()}
            </td>
            <td class="px-6 py-4 text-right">
                <button onclick="viewRepairDetails(${job.id})" class="text-gray-500 hover:text-primary transition-colors p-2 rounded-full hover:bg-gray-100">
                    <i class="fa-solid fa-chevron-right"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

document.getElementById('repair-search').addEventListener('keyup', loadRepairs);
document.getElementById('repair-filter-status').addEventListener('change', loadRepairs);

function openNewRepairModal() {
    document.getElementById('modal-repair').classList.remove('hidden');
    document.getElementById('modal-repair-content').classList.remove('translate-x-full');
}

// Close Animation override
const originalCloseModal = closeModal; // Backup
closeModal = function (id) { // Override
    if (id === 'modal-repair') {
        document.getElementById('modal-repair-content').classList.add('translate-x-full');
        setTimeout(() => {
            document.getElementById(id).classList.add('hidden');
        }, 300);
    } else {
        const modal = document.getElementById(id);
        if (modal) modal.classList.add('hidden');
    }
}

async function saveRepair() {
    const name = document.getElementById('r-name').value;
    const phone = document.getElementById('r-phone').value;
    const model = document.getElementById('r-model').value;
    const imei = document.getElementById('r-imei').value;
    const color = document.getElementById('r-color').value;
    const passcode = document.getElementById('r-passcode').value;
    const issue = document.getElementById('r-issue').value;
    const cost = parseFloat(document.getElementById('r-cost').value) || 0;
    const advance = parseFloat(document.getElementById('r-advance').value) || 0;

    // Accessories
    const accessories = [];
    document.querySelectorAll('.acc-check:checked').forEach(cb => accessories.push(cb.value));

    if (!name || !phone || !model) {
        Swal.fire('Error', 'Name, Phone and Model are mandatory', 'error');
        return;
    }

    try {
        const id = await db.repairs.add({
            customer_name: name,
            customer_phone: phone,
            device_model: model,
            device_imei: imei,
            device_color: color,
            security_lock: passcode,
            issue: issue,
            accessories: accessories,
            cost: cost,
            advance: advance,
            status: 'Received',
            created_at: new Date().toISOString()
        });

        // Also add/update customer
        // Simplified upsert logic logic
        const existingCust = await db.customers.where('phone').equals(phone).first();
        if (!existingCust) {
            await db.customers.add({ name, phone, email: '', history: [id] });
        } else {
            // Update history
            existingCust.history = existingCust.history || [];
            existingCust.history.push(id);
            await db.customers.put(existingCust);
        }

        Swal.fire({
            title: 'Job Created!',
            text: `Ticket #${id} generated successfully.`,
            icon: 'success'
        });

        closeModal('modal-repair');
        loadRepairs();
        loadDashboardStats();
    } catch (e) {
        console.error(e);
        Swal.fire('Error', 'Failed to save repair job', 'error');
    }
}

async function viewRepairDetails(id) {
    const job = await db.repairs.get(id);

    // Quick Status Update Alert for MVP (Can be a detailed modal later)
    const { value: status } = await Swal.fire({
        title: `Manage Job #${id}`,
        html: `
            <p class="text-sm text-gray-500 mb-2">${job.device_model} - ${job.customer_name}</p>
            <p class="text-left bg-gray-50 p-2 rounded text-xs mb-4">${job.issue}</p>
            <label class="block text-left text-xs font-bold mb-1">Update Status</label>
            <select id="swal-status" class="w-full border p-2 rounded">
                <option value="Received" ${job.status === 'Received' ? 'selected' : ''}>Received</option>
                <option value="Checking" ${job.status === 'Checking' ? 'selected' : ''}>Checking</option>
                <option value="Waiting for Parts" ${job.status === 'Waiting for Parts' ? 'selected' : ''}>Waiting for Parts</option>
                <option value="Repaired" ${job.status === 'Repaired' ? 'selected' : ''}>Repaired</option>
                <option value="Delivered" ${job.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
                <option value="Cancelled" ${job.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Update',
        preConfirm: () => {
            return document.getElementById('swal-status').value;
        }
    });

    if (status && status !== job.status) {
        await db.repairs.update(id, { status: status });

        // If delivered, maybe prompt to add to POS? (Refinement for later)

        loadRepairs();
        loadDashboardStats();
        Swal.fire('Updated', `Job status changed to ${status}`, 'success');
    }
}
