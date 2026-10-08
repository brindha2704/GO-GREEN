const pool = require("../config/db");

const createProduct = async (req, res) => {
    try {
        const {
            name,
            category,
            price,
            length,
            breadth,
            size,
            type,
            shape,
            image,
            stock,
            description,
            available
        } = req.body;

        if (!name || !category || price === undefined) {
            return res.status(400).json({
                message: "Name, category and price are required"
            });
        }

        if (Number(price) < 0) {
            return res.status(400).json({
                message: "Price cannot be negative"
            });
        }

        if (stock !== undefined && Number(stock) < 0) {
            return res.status(400).json({
                message: "Stock cannot be negative"
            });
        }

        const result = await pool.query(
            `INSERT INTO products
            (
                name,
                category,
                price,
                length,
                breadth,
                size,
                type,
                shape,
                image,
                stock,
                description,
                available
            )
            VALUES
            ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            RETURNING *`,
            [
                name,
                category,
                Number(price),
                length || null,
                breadth || null,
                size || null,
                type || null,
                shape || null,
                image || null,
                stock !== undefined ? Number(stock) : 0,
                description || null,
                available !== undefined ? Boolean(available) : true
            ]
        );

        res.status(201).json({
            message: "Product created successfully",
            product: result.rows[0]
        });

    } catch (error) {
        console.error("Create product error:", error);

        res.status(500).json({
            message: "Failed to create product",
            error: error.message
        });
    }
};


const getProducts = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT *
             FROM products
             ORDER BY created_at DESC`
        );

        res.json(result.rows);

    } catch (error) {
        console.error("Get products error:", error);

        res.status(500).json({
            message: "Failed to get products",
            error: error.message
        });
    }
};


module.exports = {
    createProduct,
    getProducts
};