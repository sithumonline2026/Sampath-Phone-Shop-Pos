// Main Application Logic

// Navigation Handler
function navigateTo(sectionId, element) {
    // Hide all sections
    document.querySelectorAll('.page-section').forEach(sec => sec.classList.add('hidden'));

    // Show target section
    const target = document.getElementById(sectionId);
    if (target) {
        target.classList.remove('hidden');
        // Reset animations
        target.classList.remove('animate-fade-in');
        void target.offsetWidth; // Trigger reflow
        target.classList.add('animate-fade-in');
    }

    // Update Sidebar Active State
    document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active', 'bg-primary/20', 'text-primary'));
    // Depending on if the element is passed (sidebar click) or just ID
    if (element && element.classList) {
        element.classList.add('active', 'bg-primary/20', 'text-primary');
        // Update Title
        const titleMap = {
            'dashboard': 'Dashboard',
            'repairs': 'Repair Management',
            'inventory': 'Inventory',
            'pos': 'Point of Sale',
            'customers': 'Customer Directory',
            'reports': 'Reports & Analytics'
        };
        document.getElementById('page-title').innerText = titleMap[sectionId] || 'Sampath POS';
    }

    // Refresh data based on view
    if (sectionId === 'dashboard') loadDashboardStats();
    if (sectionId === 'repairs') loadRepairs();
    if (sectionId === 'inventory') loadInventory();
    if (sectionId === 'pos') loadPosItems();
    if (sectionId === 'reports') loadReports();
    if (sectionId === 'customers') loadCustomers();
}

// Modal Handlers
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('hidden');
        // Optionally reset forms
        const form = modal.querySelector('input');
        if (form) form.value = ''; // Simple clear, can be more robust
    }
}

// Dashboard Stats Loader
async function loadDashboardStats() {
    try {
        // Today's Sales
        const today = new Date().toISOString().split('T')[0];
        // Note: Dexie filtering by string date comparison is simple but naive. 
        // Ideally store timestamps and range query. stick to simple for now.
        const sales = await db.sales.toArray();
        const todaySales = sales.filter(s => s.date.startsWith(today))
            .reduce((acc, curr) => acc + parseFloat(curr.total), 0);

        document.getElementById('dash-total-sales').innerText = formatCurrency(todaySales);

        // Pending Repairs
        const pendingCount = await db.repairs.where('status').notEqual('Delivered').count();
        document.getElementById('dash-pending-repairs').innerText = pendingCount;

        // Completed Repairs (Ready but not delivered)
        const completedCount = await db.repairs.where('status').equals('Repaired').count();
        document.getElementById('dash-completed-repairs').innerText = completedCount;

        // Low Stock
        const lowStockCount = await db.products.filter(p => p.stock < 5).count();
        document.getElementById('dash-low-stock').innerText = lowStockCount;

    } catch (e) {
        console.error("Error loading stats", e);
    }
}

// Global Init
document.addEventListener('DOMContentLoaded', () => {
    // Initial Load
    navigateTo('dashboard', document.querySelector('.nav-item')); // Activate first item

    // Theme Toggle Not Implemented fully but UI is there
    document.getElementById('theme-toggle').addEventListener('click', () => {
        // Simple alert for now as Tailwind 'class' mode requires more setup in html tag
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'info',
            title: 'Dark Mode coming soon!',
            showConfirmButton: false,
            timer: 1500
        });
    });
});
