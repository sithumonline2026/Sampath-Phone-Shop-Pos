// Customer Management Logic

async function loadCustomers() {
    // Check if we are on the customers section
    const container = document.getElementById('customers');
    if (container.querySelector('.fa-person-digging')) {
        // Replace construction placeholder with actual content if it hasn't been done
        container.innerHTML = `
            <div class="bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col h-[calc(100vh-140px)]">
                 <div class="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-2xl">
                    <input type="text" id="customer-search" placeholder="Search Name or Phone..." class="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 w-64 text-sm">
                </div>
                <div class="flex-1 overflow-auto p-0">
                    <table class="w-full text-left border-collapse">
                        <thead class="bg-gray-50 sticky top-0 z-10 text-xs uppercase text-gray-500 font-semibold tracking-wider">
                            <tr>
                                <th class="px-6 py-4 border-b border-gray-100">Name</th>
                                <th class="px-6 py-4 border-b border-gray-100">Phone</th>
                                <th class="px-6 py-4 border-b border-gray-100">History</th>
                                <th class="px-6 py-4 border-b border-gray-100 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody id="customer-table-body" class="text-sm divide-y divide-gray-100"></tbody>
                    </table>
                </div>
            </div>
            
            <!-- Customer History Modal -->
             <div id="modal-cust-history" class="fixed inset-0 z-50 hidden">
                <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" onclick="closeModal('modal-cust-history')"></div>
                <div class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden max-h-[80vh] flex flex-col">
                    <div class="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                        <h3 class="font-bold text-lg text-gray-800" id="hist-title">Customer History</h3>
                        <button onclick="closeModal('modal-cust-history')" class="text-gray-400 hover:text-red-500"><i class="fa-solid fa-xmark text-xl"></i></button>
                    </div>
                    <div class="p-6 overflow-y-auto" id="hist-content">
                        <!-- History Data -->
                    </div>
                </div>
            </div>
        `;
        // Re-attach listener
        document.getElementById('customer-search').addEventListener('keyup', loadCustomers);
    }

    // logic
    const tbody = document.getElementById('customer-table-body');
    const search = document.getElementById('customer-search').value.toLowerCase();

    tbody.innerHTML = '<tr><td colspan="4" class="text-center py-4">Loading...</td></tr>';

    let customers = await db.customers.toArray();

    if (search) {
        customers = customers.filter(c => c.name.toLowerCase().includes(search) || c.phone.includes(search));
    }

    tbody.innerHTML = '';

    if (customers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center py-8 text-gray-400">No customers found. Add repairs to create customers.</td></tr>';
        return;
    }

    customers.forEach(c => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50 transition-colors';
        const historyCount = c.history ? c.history.length : 0;

        row.innerHTML = `
            <td class="px-6 py-4 font-medium text-gray-800">${c.name}</td>
            <td class="px-6 py-4 text-gray-500">${c.phone}</td>
            <td class="px-6 py-4">
                <span class="bg-blue-50 text-blue-600 py-1 px-2 rounded text-xs font-bold">${historyCount} Repairs</span>
            </td>
            <td class="px-6 py-4 text-right">
                <button onclick="viewCustomerHistory(${c.id})" class="text-primary hover:text-blue-700">View Details</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

async function viewCustomerHistory(id) {
    const cust = await db.customers.get(id);
    document.getElementById('hist-title').innerText = `${cust.name} - History`;
    const content = document.getElementById('hist-content');
    content.innerHTML = '<p class="text-gray-500 text-center">Loading...</p>';

    document.getElementById('modal-cust-history').classList.remove('hidden');

    let html = '';

    if (cust.history && cust.history.length > 0) {
        html += '<h4 class="font-bold text-sm text-gray-500 uppercase mb-2">Repair Jobs</h4>';
        for (const repairId of cust.history) {
            const job = await db.repairs.get(repairId);
            if (job) {
                html += `
                    <div class="mb-3 p-3 border rounded-lg bg-gray-50">
                        <div class="flex justify-between items-start">
                             <div class="font-bold text-sm text-primary">#${job.id} - ${job.device_model}</div>
                             <span class="text-xs px-2 py-1 bg-white border rounded">${job.status}</span>
                        </div>
                        <div class="text-xs text-gray-600 mt-1">${job.issue}</div>
                        <div class="text-xs text-gray-400 mt-1">${new Date(job.created_at).toLocaleDateString()}</div>
                    </div>
                `;
            }
        }
    } else {
        html += '<p class="text-gray-400 text-sm">No repair history found.</p>';
    }

    content.innerHTML = html;
}
