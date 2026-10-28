ALTER TABLE public.order_payments
  ADD COLUMN IF NOT EXISTS razorpay_order_id text,
  ADD COLUMN IF NOT EXISTS razorpay_payment_id text;

NOTIFY pgrst, 'reload schema';
