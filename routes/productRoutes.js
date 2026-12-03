const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");

const router = express.Router();

function parsePositiveInteger(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

async function adjustStock(productId, change) {
  if (!mongoose.isValidObjectId(productId)) {
    const error = new Error("Invalid product ID");
    error.statusCode = 400;
    throw error;
  }
  if (!Number.isInteger(change)) {
    const error = new Error("Stock change must be a whole number");
    error.statusCode = 400;
    throw error;
  }

  const product = await Product.findById(productId);
  if (!product) {
    const error = new Error("Product not found");
    error.statusCode = 404;
    throw error;
  }

  const newQuantity = product.quantity + change;
  if (newQuantity < 0) {
    const error = new Error("Insufficient stock");
    error.statusCode = 400;
    throw error;
  }

  product.quantity = newQuantity;
  await product.save();
  return product;
}

// Reports must be declared before /:id.
router.get("/low-stock", async (req, res, next) => {
  try {
    const products = await Product.find({
      $expr: { $lte: ["$quantity", "$reorderLevel"] }
    }).sort({ quantity: 1 });

    res.status(200).json({
      count: products.length,
      lowStockItems: products
    });
  } catch (error) {
    next(error);
  }
});

router.get("/summary", async (req, res, next) => {
  try {
    const summary = await Product.aggregate([
      {
        $group: {
          _id: "$category",
          totalItems: { $sum: 1 },
          totalQuantity: { $sum: "$quantity" },
          totalStockValue: { $sum: { $multiply: ["$price", "$quantity"] } },
          averagePrice: { $avg: "$price" }
        }
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          category: "$_id",
          totalItems: 1,
          totalQuantity: 1,
          totalStockValue: { $round: ["$totalStockValue", 2] },
          averagePrice: { $round: ["$averagePrice", 2] }
        }
      }
    ]);

    const totals = summary.reduce(
      (acc, item) => {
        acc.categories += 1;
        acc.totalItems += item.totalItems;
        acc.totalQuantity += item.totalQuantity;
        acc.totalStockValue += item.totalStockValue;
        return acc;
      },
      { categories: 0, totalItems: 0, totalQuantity: 0, totalStockValue: 0 }
    );
    totals.totalStockValue = Number(totals.totalStockValue.toFixed(2));

    res.status(200).json({ categories: summary.length, summary, totals });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const {
      category,
      supplier,
      search,
      minPrice,
      maxPrice,
      minQuantity,
      maxQuantity,
      sort,
      page = 1,
      limit = 10
    } = req.query;

    const filter = {};
    if (category) filter.category = new RegExp(`^${category}$`, "i");
    if (supplier) filter.supplier = new RegExp(`^${supplier}$`, "i");
    if (search) {
      filter.$or = [
        { name: new RegExp(search, "i") },
        { sku: new RegExp(search, "i") },
        { category: new RegExp(search, "i") }
      ];
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
      if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
    }
    if (minQuantity !== undefined || maxQuantity !== undefined) {
      filter.quantity = {};
      if (minQuantity !== undefined) filter.quantity.$gte = Number(minQuantity);
      if (maxQuantity !== undefined) filter.quantity.$lte = Number(maxQuantity);
    }

    const sortOptions = {};
    if (sort) {
      for (const field of sort.split(",")) {
        if (field.startsWith("-")) sortOptions[field.slice(1)] = -1;
        else if (field) sortOptions[field] = 1;
      }
    } else {
      sortOptions.createdAt = -1;
    }

    const pageNumber = parsePositiveInteger(page, 1);
    const limitNumber = parsePositiveInteger(limit, 10);
    const skip = (pageNumber - 1) * limitNumber;
    const [products, total] = await Promise.all([
      Product.find(filter).sort(sortOptions).skip(skip).limit(limitNumber),
      Product.countDocuments(filter)
    ]);

    res.status(200).json({
      total,
      page: pageNumber,
      totalPages: Math.ceil(total / limitNumber),
      count: products.length,
      products
    });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.status(200).json(product);
  } catch (error) {
    next(error);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.status(200).json(product);
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/stock", async (req, res, next) => {
  try {
    if (req.body.change === undefined && req.body.quantityChange === undefined) {
      return res.status(400).json({ message: "change or quantityChange is required" });
    }
    const change = Number(req.body.change ?? req.body.quantityChange);
    const product = await adjustStock(req.params.id, change);
    res.status(200).json({
      message: "Stock updated",
      product
    });
  } catch (error) {
    next(error);
  }
});

router.post("/:id/restock", async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    if (!Number.isInteger(amount) || amount <= 0) {
      return res.status(400).json({ message: "Restock amount must be a positive whole number" });
    }
    const product = await adjustStock(req.params.id, amount);
    res.status(200).json({ message: "Product restocked", product });
  } catch (error) {
    next(error);
  }
});

router.post("/:id/sale", async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    if (!Number.isInteger(amount) || amount <= 0) {
      return res.status(400).json({ message: "Sale amount must be a positive whole number" });
    }
    const product = await adjustStock(req.params.id, -amount);
    res.status(200).json({ message: "Sale recorded", product });
  } catch (error) {
    next(error);
  }
});

// Stock adjustment alias commonly used in inventory assignments.
router.patch("/:id", async (req, res, next) => {
  try {
    if (Object.prototype.hasOwnProperty.call(req.body, "change") ||
        Object.prototype.hasOwnProperty.call(req.body, "quantityChange")) {
      const change = Number(req.body.change ?? req.body.quantityChange);
      const product = await adjustStock(req.params.id, change);
      return res.status(200).json({ message: "Stock updated", product });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.status(200).json(product);
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.status(200).json({ message: "Product deleted", id: product._id });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
