// Reports Module

let salesChart = null;

async function loadReports() {
    // 1. Load Transaction History
    const tbody = document.getElementById('transaction-history');
    tbody.innerHTML = '<tr><td colspan="4" class="text-center py-4">Loading...</td></tr>';

    // Get last 20 sales
    const sales = await db.sales.reverse().limit(20).toArray();

    tbody.innerHTML = '';
    sales.forEach(s => {
        const row = document.createElement('tr');
        row.className = 'border-b hover:bg-gray-50';
        row.innerHTML = `
            <td class="p-3 text-xs font-mono">#${s.id}</td>
            <td class="p-3 text-xs text-gray-500">${new Date(s.date).toLocaleString()}</td>
            <td class="p-3 font-bold text-green-600">${s.total.toFixed(2)}</td>
            <td class="p-3 text-xs">${s.items.length} items (${s.type})</td>
        `;
        tbody.appendChild(row);
    });

    // 2. Render Chart for Last 7 days
    renderSalesChart();
}

// Hook into navigation
const originalNavigate = window.navigateTo; // Careful with overriding if global exposure issues
// We exposed navigateTo in global scope in app.js
// Ideally, add this to the navigateTo logic in app.js or simply listen to click events if we assigned ids.
// But since I used onclick="navigateTo('reports', this)", I can just ensure loadReports is called.
// I'll modify app.js slightly to call a global function if exists, OR I just expose this function globally and app.js calls it.
// In app.js I had: if(sectionId === 'reports') ... which was empty? No, I added it in the list but didn't add the `if` block.
// Wait, looking back at app.js content...
/*
    if(sectionId === 'dashboard') loadDashboardStats();
    if(sectionId === 'repairs') loadRepairs();
    if(sectionId === 'inventory') loadInventory();
    if(sectionId === 'pos') loadPosItems();
*/
// It's missing 'reports'.

// So I need to update app.js to include reports loading. Or I can just overwrite the file/inject this logic.
// I will just overwrite `js/app.js` to include the `loadReports()` call and also just append this file to the index.html scripts.

async function renderSalesChart() {
    const ctx = document.getElementById('salesChart').getContext('2d');

    // Get last 7 days sales
    const labels = [];
    const dataPoints = [];

    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        labels.push(d.toLocaleDateString('en-US', { weekday: 'short' }));

        // Query DB (naive approach for MVP)
        const daySales = await db.sales.toArray();
        const total = daySales
            .filter(s => s.date.startsWith(dateStr))
            .reduce((sum, current) => sum + current.total, 0);

        dataPoints.push(total);
    }

    if (salesChart) {
        salesChart.destroy();
    }

    salesChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Daily Sales (LKR)',
                data: dataPoints,
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}
