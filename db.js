// Initialize Dexie Database
const db = new Dexie('SampathPOS_DB');

// Define Schema
db.version(1).stores({
    products: '++id, &sku, name, category, stock', // &sku is unique index
    repairs: '++id, customer_name, customer_phone, status, created_at',
    sales: '++id, date, type',
    customers: '++id, &phone, name'
});

// Seed some initial data if empty
db.on('populate', () => {
    db.products.bulkAdd([
        { sku: 'BAT-IP11', name: 'iPhone 11 Battery (Org)', category: 'part', cost: 3500, price: 6500, stock: 10 },
        { sku: 'SC-SAM-A12', name: 'Samsung A12 Screen', category: 'part', cost: 4000, price: 8500, stock: 5 },
        { sku: 'CH-20W', name: '20W Adapter USB-C', category: 'retail', cost: 1500, price: 3500, stock: 20 },
        { sku: 'TG-GEN', name: 'Tempered Glass (Universal)', category: 'accessory', cost: 100, price: 500, stock: 100 },
    ]);
});

// Helper to format currency
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-LK', {
        style: 'currency',
        currency: 'LKR',
        minimumFractionDigits: 0
    }).format(amount);
};

// Log generic errors
db.on('versionchange', function(event) {
    console.log("Database version changed");
});
