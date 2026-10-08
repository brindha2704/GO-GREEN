const pool = require("../config/db");

const createPayment = async (req, res) => {
    try {
        const {
            order_id,
            amount,
            payment_method,
            transaction_id
        } = req.body;

        if (!order_id || !amount || !payment_method) {
            return res.status(400).json({
                message: "Missing required payment information"
            });
        }

        const result = await pool.query(
            `INSERT INTO payments
            (order_id, amount, payment_method, payment_status, transaction_id)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *`,
            [
                order_id,
                amount,
                payment_method,
                "SUCCESS",
                transaction_id || null
            ]
        );

        // Update the order payment status
        await pool.query(
            `UPDATE orders
             SET payment_status = $1
             WHERE id = $2`,
            ["SUCCESS", order_id]
        );

        res.status(201).json({
            message: "Payment recorded successfully",
            payment: result.rows[0]
        });

    } catch (error) {
        console.error("Create payment error:", error);

        res.status(500).json({
            message: "Failed to record payment",
            error: error.message
        });
    }
};

module.exports = {
    createPayment
};