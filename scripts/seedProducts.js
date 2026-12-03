require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("../models/Product");

const sampleProducts = [
  {
    name: "Study Table",
    sku: "FURN-TB-812",
    category: "Furniture",
    price: 3999,
    quantity: 2,
    reorderLevel: 4,
    supplier: "IKEA India"
  },
  {
    name: "Office Chair",
    sku: "FURN-CH-301",
    category: "Furniture",
    price: 2499,
    quantity: 15,
    reorderLevel: 5,
    supplier: "IKEA India"
  },
  {
    name: "Wooden Bookshelf",
    sku: "FURN-BS-204",
    category: "Furniture",
    price: 5499,
    quantity: 7,
    reorderLevel: 3,
    supplier: "Urban Ladder"
  },
  {
    name: "Desk Lamp",
    sku: "ELEC-LP-105",
    category: "Electronics",
    price: 899,
    quantity: 24,
    reorderLevel: 6,
    supplier: "Philips India"
  },
  {
    name: "Wireless Mouse",
    sku: "ELEC-MS-410",
    category: "Electronics",
    price: 1299,
    quantity: 18,
    reorderLevel: 5,
    supplier: "Logitech"
  },
  {
    name: "USB Keyboard",
    sku: "ELEC-KB-212",
    category: "Electronics",
    price: 799,
    quantity: 3,
    reorderLevel: 5,
    supplier: "Logitech"
  },
  {
    name: "A4 Notebook Pack",
    sku: "STAT-NB-501",
    category: "Stationery",
    price: 250,
    quantity: 40,
    reorderLevel: 10,
    supplier: "Classmate"
  },
  {
    name: "Blue Ball Pen Pack",
    sku: "STAT-PN-115",
    category: "Stationery",
    price: 120,
    quantity: 55,
    reorderLevel: 15,
    supplier: "Cello"
  },
  {
    name: "Whiteboard Marker Set",
    sku: "STAT-MK-330",
    category: "Stationery",
    price: 180,
    quantity: 9,
    reorderLevel: 10,
    supplier: "Camlin"
  },
  {
    name: "Water Bottle",
    sku: "OFFC-BT-620",
    category: "Office Supplies",
    price: 399,
    quantity: 32,
    reorderLevel: 8,
    supplier: "Milton"
  },
  {
    name: "Storage Organizer",
    sku: "OFFC-OR-714",
    category: "Office Supplies",
    price: 650,
    quantity: 6,
    reorderLevel: 4,
    supplier: "Amazon Basics"
  },
  {
    name: "Power Strip",
    sku: "ELEC-PS-825",
    category: "Electronics",
    price: 1199,
    quantity: 11,
    reorderLevel: 4,
    supplier: "Anchor"
  }
];

async function seedProducts() {
  try {
    const databaseUrl =
      process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/inventory";
    await mongoose.connect(databaseUrl);

    let added = 0;
    for (const product of sampleProducts) {
      const alreadyExists = await Product.findOne({ sku: product.sku });
      if (!alreadyExists) {
        await Product.create(product);
        added += 1;
      }
    }

    console.log(`Sample inventory ready. Added ${added} new products.`);
  } catch (error) {
    console.error("Could not seed sample products:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedProducts();
