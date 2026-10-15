
const crypto = require('crypto');
const Razorpay = require('razorpay');
const { pool } = require('../config/db');

function getRazorpay() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    const error = new Error(
      'Razorpay credentials are not configured on the server.'
    );
    error.status = 500;
    throw error;
  }

  return {
    key_id,
    key_secret,
    instance: new Razorpay({ key_id, key_secret }),
  };
}

// POST /api/payments/create-order
// Creates a Razorpay order for an existing GoGreen order.
async function createRazorpayOrder(req, res, next) {
  let client;
  let transactionStarted = false;

  try {
    const orderId = Number(req.body?.order_id);
    const userId = req.user?.id;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        error: 'A valid order_id is required.',
      });
    }

    const razorpay = getRazorpay();

    client = await pool.connect();
    await client.query('BEGIN');
    transactionStarted = true;

    const result = await client.query(
      `SELECT id, total_amount, payment_status
       FROM public.orders
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [orderId, userId]
    );

    if (!result.rows.length) {
      await client.query('ROLLBACK');
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        error: 'Order not found.',
      });
    }

    const order = result.rows[0];

    if (
      String(order.payment_status).toUpperCase() === 'SUCCESS'
    ) {
      await client.query('ROLLBACK');
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        error: 'This order is already marked as paid.',
      });
    }

    const amountPaise = Math.round(
      Number(order.total_amount) * 100
    );

    if (
      !Number.isSafeInteger(amountPaise) ||
      amountPaise <= 0
    ) {
      await client.query('ROLLBACK');
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        error: 'The order amount is invalid.',
      });
    }

    const gatewayOrder = await razorpay.instance.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `gg_order_${order.id}`,
      notes: {
        gogreen_order_id: String(order.id),
        gogreen_user_id: String(userId),
      },
    });

    await client.query(
      `INSERT INTO public.payments
         (order_id, amount, payment_method, payment_status,
          transaction_id, gateway_order_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        order.id,
        order.total_amount,
        'Razorpay',
        'PENDING',
        gatewayOrder.id,
        gatewayOrder.id,
      ]
    );

    await client.query('COMMIT');
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      keyId: razorpay.key_id,
      orderId: gatewayOrder.id,
      amount: gatewayOrder.amount,
      currency: gatewayOrder.currency,
      gogreenOrderId: order.id,
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error(
          'Payment rollback failed:',
          rollbackError.message
        );
      }
    }

    return next(error);
  } finally {
    if (client) client.release();
  }
}

// POST /api/payments/verify
// Verifies the genuine Razorpay Checkout response.
async function verifyRazorpayPayment(req, res, next) {
  let client;
  let transactionStarted = false;

  try {
    const userId = req.user?.id;

    const {
      order_id,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body || {};

    const gogreenOrderId = Number(order_id);

    if (
      !Number.isInteger(gogreenOrderId) ||
      gogreenOrderId <= 0 ||
      typeof razorpay_order_id !== 'string' ||
      typeof razorpay_payment_id !== 'string' ||
      typeof razorpay_signature !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        error: 'Required payment verification details are missing.',
      });
    }

    const { key_secret, instance } = getRazorpay();

    client = await pool.connect();
    await client.query('BEGIN');
    transactionStarted = true;

    const result = await client.query(
      `SELECT
         o.id,
         o.total_amount,
         o.payment_status,
         p.id AS payment_record_id,
         p.gateway_order_id
       FROM public.orders o
       JOIN public.payments p ON p.order_id = o.id
       WHERE o.id = $1
         AND o.user_id = $2
         AND p.gateway_order_id = $3
       ORDER BY p.id DESC
       LIMIT 1
       FOR UPDATE OF o, p`,
      [gogreenOrderId, userId, razorpay_order_id]
    );

    if (!result.rows.length) {
      await client.query('ROLLBACK');
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        error: 'Matching payment order not found.',
      });
    }

    const order = result.rows[0];

    // Validate Razorpay's signature.
    const expectedSignature = crypto
      .createHmac('sha256', key_secret)
      .update(
        `${order.gateway_order_id}|${razorpay_payment_id}`
      )
      .digest();

    let receivedSignature;

    try {
      receivedSignature = Buffer.from(
        razorpay_signature,
        'hex'
      );
    } catch {
      receivedSignature = Buffer.alloc(0);
    }

    if (
      receivedSignature.length !== expectedSignature.length ||
      !crypto.timingSafeEqual(
        receivedSignature,
        expectedSignature
      )
    ) {
      await client.query('ROLLBACK');
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        error: 'Payment signature verification failed.',
      });
    }

    // Confirm the payment directly with Razorpay.
    const gatewayPayment = await instance.payments.fetch(
      razorpay_payment_id
    );

    if (
      gatewayPayment.order_id !== order.gateway_order_id ||
      Number(gatewayPayment.amount) !==
        Math.round(Number(order.total_amount) * 100) ||
      gatewayPayment.currency !== 'INR'
    ) {
      await client.query('ROLLBACK');
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        error: 'Payment details do not match this order.',
      });
    }

    // Do not mark the order as paid unless Razorpay confirms capture.
    if (gatewayPayment.status !== 'captured') {
      await client.query(
        `UPDATE public.payments
         SET gateway_payment_id = $1,
             transaction_id = $1,
             payment_status = $2
         WHERE id = $3`,
        [
          razorpay_payment_id,
          String(
            gatewayPayment.status || 'PENDING'
          ).toUpperCase(),
          order.payment_record_id,
        ]
      );

      await client.query('COMMIT');
      transactionStarted = false;

      return res.status(202).json({
        success: false,
        pending: true,
        error:
          'Payment has not been captured yet. The order remains unpaid.',
      });
    }

    // Mark the payment record as successful.
    await client.query(
      `UPDATE public.payments
       SET gateway_payment_id = $1,
           transaction_id = $1,
           payment_status = 'SUCCESS'
       WHERE id = $2`,
      [razorpay_payment_id, order.payment_record_id]
    );

    // Mark the GoGreen order as paid.
    await client.query(
      `UPDATE public.orders
       SET payment_status = 'SUCCESS'
       WHERE id = $1 AND user_id = $2`,
      [gogreenOrderId, userId]
    );

    // Clear the cart only after successful payment verification.
    await client.query(
      'DELETE FROM public.cart_items WHERE user_id = $1',
      [userId]
    );

    await client.query('COMMIT');
    transactionStarted = false;

    return res.status(200).json({
      success: true,
      message: 'Razorpay payment verified and captured.',
      order_id: gogreenOrderId,
      payment_id: razorpay_payment_id,
      payment_status: 'SUCCESS',
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error(
          'Payment rollback failed:',
          rollbackError.message
        );
      }
    }

    return next(error);
  } finally {
    if (client) client.release();
  }
}

module.exports = {
  createRazorpayOrder,
  verifyRazorpayPayment,
};
