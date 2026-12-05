// Pure Quantity & Multi-Godown Inventory Data Model (v2.0)
// Zero financial/pricing fields — focused 100% on stock quantities, locations, compound units, and worker accountability.

export const STORAGE_KEYS = {
  ITEMS: 'bdb_v2_items',
  LOCATIONS: 'bdb_v2_locations',
  MOVEMENTS: 'bdb_v2_movements',
  CATEGORIES: 'bdb_v2_categories',
  WORKERS: 'bdb_v2_workers',
  COMPANY_INFO: 'bdb_v2_company',
};

export const INITIAL_LOCATIONS = [
  {
    id: 'loc-store',
    name: 'Main Store',
    type: 'STORE',
    description: 'Front Store & Dispatch Counter',
  },
  {
    id: 'loc-gd1',
    name: 'Godown 1',
    type: 'GODOWN',
    description: 'Primary Bulk Storage Godown',
  },
  {
    id: 'loc-gd2',
    name: 'Godown 2',
    type: 'GODOWN',
    description: 'Secondary Godown / Overflow',
  },
];

export const INITIAL_CATEGORIES = [
  'All Categories',
  'Namkeen & Sev',
  'Bhujia & Mixture',
  'Raw Materials',
  'Packaging & Pouches',
];

export const INITIAL_WORKERS = [
  'Ramesh',
  'Suresh',
  'Mukesh',
  'Bablu',
];

export const INITIAL_ITEMS = [
  {
    id: 'ITEM-01',
    name: 'Royal Bikaneri Bhujia (400g)',
    category: 'Bhujia & Mixture',
    bulkUnit: 'Katta',
    subUnit: 'Packet',
    subUnitsPerBulk: 25,
    minStockSubUnits: 100, // 4 Katta
    stockByLocation: {
      'loc-store': 35,  // 1 Katta + 10 Packet
      'loc-gd1': 250,   // 10 Katta
      'loc-gd2': 100,   // 4 Katta
    },
  },
  {
    id: 'ITEM-02',
    name: 'Special Ratlami Laung Sev (200g)',
    category: 'Namkeen & Sev',
    bulkUnit: 'Katta',
    subUnit: 'Packet',
    subUnitsPerBulk: 25,
    minStockSubUnits: 75, // 3 Katta
    stockByLocation: {
      'loc-store': 60,  // 2 Katta + 10 Packet
      'loc-gd1': 175,   // 7 Katta
      'loc-gd2': 0,
    },
  },
  {
    id: 'ITEM-03',
    name: 'All-In-One Mixture (500g)',
    category: 'Bhujia & Mixture',
    bulkUnit: 'Carton',
    subUnit: 'Packet',
    subUnitsPerBulk: 20,
    minStockSubUnits: 60, // 3 Carton
    stockByLocation: {
      'loc-store': 25,  // 1 Carton + 5 Packet
      'loc-gd1': 120,   // 6 Carton
      'loc-gd2': 40,    // 2 Carton
    },
  },
  {
    id: 'ITEM-04',
    name: 'Pure Groundnut Oil (Tin)',
    category: 'Raw Materials',
    bulkUnit: 'Tin',
    subUnit: 'Litre',
    subUnitsPerBulk: 15,
    minStockSubUnits: 150, // 10 Tin
    stockByLocation: {
      'loc-store': 15,  // 1 Tin
      'loc-gd1': 300,   // 20 Tin
      'loc-gd2': 150,   // 10 Tin
    },
  },
  {
    id: 'ITEM-05',
    name: 'Chana Dal Besan (Fine)',
    category: 'Raw Materials',
    bulkUnit: 'Bag',
    subUnit: 'Kg',
    subUnitsPerBulk: 50,
    minStockSubUnits: 250, // 5 Bag
    stockByLocation: {
      'loc-store': 100, // 2 Bag
      'loc-gd1': 1000,  // 20 Bag
      'loc-gd2': 500,   // 10 Bag
    },
  },
  {
    id: 'ITEM-06',
    name: 'Printed Nitrogen Pouches (400g)',
    category: 'Packaging & Pouches',
    bulkUnit: 'Bundle',
    subUnit: 'Piece',
    subUnitsPerBulk: 100,
    minStockSubUnits: 500,
    stockByLocation: {
      'loc-store': 250, // 2 Bundle + 50 Piece
      'loc-gd1': 1500,  // 15 Bundle
      'loc-gd2': 0,
    },
  },
];

const todayStr = new Date().toISOString().split('T')[0];

export const INITIAL_MOVEMENTS = [
  {
    id: 'MOV-1002',
    orderNo: 'ORD-1002',
    receiptNo: 'RCPT-1002',
    type: 'TRANSFER',
    status: 'CONFIRMED',
    date: todayStr,
    createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    confirmedAt: new Date(Date.now() - 1000 * 60 * 150).toISOString(),
    workerName: 'Ramesh',
    fromLocationId: 'loc-gd1',
    fromLocationName: 'Godown 1',
    toLocationId: 'loc-store',
    toLocationName: 'Main Store',
    items: [
      {
        itemId: 'ITEM-01',
        itemName: 'Royal Bikaneri Bhujia (400g)',
        bulkUnit: 'Katta',
        subUnit: 'Packet',
        subUnitsPerBulk: 25,
        bulkQty: 1,
        subQty: 10,
        totalSubUnits: 35,
      },
    ],
    notes: 'Shifted to Main Store for counter packing',
  },
  {
    id: 'MOV-1001',
    orderNo: 'IN-1001',
    receiptNo: null,
    type: 'INWARD',
    status: 'CONFIRMED',
    date: todayStr,
    createdAt: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
    confirmedAt: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
    source: 'In-House Packing Unit / Mill',
    workerName: 'Suresh',
    fromLocationId: null,
    fromLocationName: 'In-House Packing Unit / Mill',
    toLocationId: 'loc-gd1',
    toLocationName: 'Godown 1',
    items: [
      {
        itemId: 'ITEM-02',
        itemName: 'Special Ratlami Laung Sev (200g)',
        bulkUnit: 'Katta',
        subUnit: 'Packet',
        subUnitsPerBulk: 25,
        bulkQty: 7,
        subQty: 0,
        totalSubUnits: 175,
      },
    ],
    notes: 'Morning fresh stock received into Godown 1',
  },
];

export const DEFAULT_COMPANY = {
  name: 'Bhanwarlal Dhanraj Bhatia',
  tagline: 'Godown, Stock & Worker Movement System',
  address: 'Industrial Area Phase 2, Bikaner Mandi Road',
  phone: '+91 98290 12345',
};
