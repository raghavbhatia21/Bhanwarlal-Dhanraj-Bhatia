# Bhanwarlal Dhanraj Bhatia — FMCG Namkeen & Savories Manufacturing Inventory System

An enterprise inventory and production management system built specifically for **Bhanwarlal Dhanraj Bhatia (Namkeen, Bhujia & Savories Manufacturers)** in a modern, crisp **Light Theme**.

---

## 🌟 Key Capabilities for Namkeen Manufacturers

### 1. Dual Inventory Architecture (Raw Materials vs. Finished Goods)
- **Raw Materials & Ingredients**:
  - Edible Oils (Groundnut, Cottonseed, Palm Oil in 15L Tins / Drums)
  - Flours & Pulses (Chana Dal Besan, Moth Flour for Bikaneri Bhujia, Moong Flour in 50kg Bags)
  - Spices & Condiments (Deggi Mirch, Hing, Black Pepper, Clove, Rock Salt)
  - Nuts (Singdana / Peanuts Grade A)
- **Packaging Materials**:
  - Nitrogen Metallic Printed Pouches (400g, 200g, 500g)
  - 5-Ply Corrugated Outer Master Boxes (Holds 24, 30, or 40 packs)
- **Finished Goods (Packed & Ready for Sale)**:
  - Royal Bikaneri Bhujia (400g Pouch / Master Carton 24 Packs)
  - Special Ratlami Laung Sev (200g Pouch / Master Carton 30 Packs)
  - All-In-One Mixture, Khatta Meetha, Roasted Singdana

### 2. Production Run (Batch Frying & Nitrogen Packing)
- Convert raw ingredients (Oil, Flours, Spices) and packaging (Pouches, Master Cartons) into Finished Goods.
- Auto-deducts the consumed ingredients and packaging from raw stock.
- Auto-calculates unit production cost based on ingredient prices.
- Creates new Finished Good batches with Manufacturing Dates, Best Before/Expiry Dates, Wholesale Rates, and MRP.

### 3. Stock In (Purchases & Inward Goods)
- Record supplier shipments from oil mills, mandi dal mills, and spice merchants.
- Generates batch entries and calculates total inward investment.

### 4. Stock Out (Wholesale Sales & Dispatch)
- **FIFO (First-In, First-Out) Priority**: Automatically dispatches oldest/earliest expiring batches first.
- Records wholesale dispatches to sweet shop chains, distributors, and kirana stores.

### 5. Audit Ledger & Factory Reporting
- Chronological transaction log recording `PRODUCTION`, `IN`, `OUT`, and `ADJUSTMENT` events.
- **CSV Export** and clean **Print Layout** for physical audits.

### 6. Modern Light Theme
- High-contrast, clean visual design with warm amber accents, crisp emerald badges, and readable slate typography.

---

## ⚡ One-Click Start (For Owner / Factory Counter)

Simply double-click:
- **`start.bat`** (inside the project folder)
- OR **`Start_Bhanwarlal_Inventory.bat`** (in the root directory)

This will:
1. Verify Node.js and packages automatically.
2. Launch the local server.
3. Automatically open your browser to **http://localhost:5173**.

---

## 🚀 Running via Terminal

### Development Server
```bash
npm install
npm run dev -- --port 5173
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### Production Build
```bash
npm run build
npm run preview
```
