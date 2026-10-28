ALTER TABLE public.order_payments
  DROP CONSTRAINT IF EXISTS order_payments_payment_method_check;

ALTER TABLE public.order_payments
  ADD CONSTRAINT order_payments_payment_method_check
  CHECK (
    payment_method IN (
      'Cash on Delivery',
      'Cash on delivery',
      'COD',
      'UPI',
      'Razorpay'
    )
  );

NOTIFY pgrst, 'reload schema';
