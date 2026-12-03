# Inventory and Data Management System

REST API built with Node.js, Express, MongoDB, Mongoose, and dotenv.

## Setup

```bash
npm install
```

Make sure MongoDB is running locally, or update `MONGODB_URI` in `.env`.

```bash
npm start
```

The server runs at `http://localhost:5000`.

To add 12 sample products for testing Postman (without deleting existing products), run:

```bash
npm run seed
```

Then send `GET http://localhost:5000/api/products?page=1&limit=10`.

## Test CRUD in Postman

1. Start the server with `npm run dev`.
2. In Postman, choose **Import** and select `postman/Inventory_Data_Management.postman_collection.json`.
3. Run the collection requests in order: **Create product**, **Read all products**, **Read created product**, **Update product**, **Delete product**.

The create request saves the new product ID automatically for the read, update, and delete requests. It uses a timestamp in the SKU so it can be run again without a duplicate-SKU conflict.

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/products` | Create a product |
| GET | `/api/products` | List/filter/sort/paginate products |
| GET | `/api/products/:id` | Get one product |
| PUT/PATCH | `/api/products/:id` | Update product details |
| PATCH | `/api/products/:id/stock` | Adjust stock with a positive or negative `change` |
| POST | `/api/products/:id/restock` | Add stock using `{ "amount": 10 }` |
| POST | `/api/products/:id/sale` | Remove stock using `{ "amount": 2 }` |
| DELETE | `/api/products/:id` | Delete a product |
| GET | `/api/products/low-stock` | Get low-stock and out-of-stock products |
| GET | `/api/products/summary` | Get category-wise inventory totals |

Example list query:

```text
GET /api/products?category=Furniture&sort=-price&search=table&page=1&limit=10
```

Example stock adjustment:

```json
{ "change": 10 }
```

Use a negative number to record a sale.
