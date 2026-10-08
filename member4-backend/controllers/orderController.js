const pool = require("../config/db");

const createOrder = async (req, res) => {
    try {
        const {
            user_id,
            shipping_address,
            items
        } = req.body;

        if (!user_id || !shipping_address || !items || items.length === 0) {
            return res.status(400).json({
                message: "Missing required order information"
            });
        }

        let totalAmount = 0;

        for (const item of items) {
            totalAmount += item.price * item.quantity;
        }

        const orderResult = await pool.query(
            `INSERT INTO orders
            (user_id, total_amount, shipping_address)
            VALUES ($1, $2, $3)
            RETURNING *`,
            [user_id, totalAmount, shipping_address]
        );

        const order = orderResult.rows[0];

        for (const item of items) {
            await pool.query(
                `INSERT INTO order_items
                (order_id, product_id, product_name, quantity, price, size)
                VALUES ($1, $2, $3, $4, $5, $6)`,
                [
                    order.id,
                    item.product_id,
                    item.product_name,
                    item.quantity,
                    item.price,
                    item.size
                ]
            );
        }

        res.status(201).json({
            message: "Order created successfully",
            order: order
        });

    } catch (error) {
        console.error("Create order error:", error);

        res.status(500).json({
            message: "Failed to create order",
            error: error.message
        });
    }
};
const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { order_status } = req.body;

        const allowedStatuses = [
            "PLACED",
            "SHIPPED",
            "DELIVERED",
            "CANCELLED"
        ];

        if (!allowedStatuses.includes(order_status)) {
            return res.status(400).json({
                message: "Invalid order status"
            });
        }

        const result = await pool.query(
            `UPDATE orders
             SET order_status = $1
             WHERE id = $2
             RETURNING *`,
            [order_status, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.json({
            message: "Order status updated successfully",
            order: result.rows[0]
        });

    } catch (error) {
        console.error("Update order status error:", error);

        res.status(500).json({
            message: "Failed to update order status",
            error: error.message
        });
    }
};


const getOrders = async (req, res) => {
    try {

        const result = await pool.query(
            `SELECT * FROM orders
             ORDER BY created_at DESC`
        );

        res.json(result.rows);

    } catch (error) {

        console.error("Get orders error:", error);

        res.status(500).json({
            message: "Failed to get orders",
            error: error.message
        });
    }
};


const getOrderById = async (req, res) => {
    try {

        const { id } = req.params;

        const orderResult = await pool.query(
            `SELECT * FROM orders
             WHERE id = $1`,
            [id]
        );

        if (orderResult.rows.length === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const itemsResult = await pool.query(
            `SELECT * FROM order_items
             WHERE order_id = $1`,
            [id]
        );

        res.json({
            order: orderResult.rows[0],
            items: itemsResult.rows
        });

    } catch (error) {

        console.error("Get order error:", error);

        res.status(500).json({
            message: "Failed to get order",
            error: error.message
        });
    }
};


module.exports = {
    createOrder,
    getOrders,
    getOrderById,
    updateOrderStatus
};