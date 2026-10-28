
"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");

  const orderDate = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <main className="order-success-page min-h-screen bg-[#061810] px-4 py-8 font-sans text-[#f5f3e9] sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-[1000px]">
        {/* Brand */}
        <header className="success-header mb-8 flex items-center justify-between border-b border-[#e4c56e]/20 pb-5 print:hidden">
          <Link
            href="/"
            className="text-lg font-bold tracking-[0.28em] text-[#e4c56e]"
          >
            GO GREEN
          </Link>

          <Link
            href="/shop"
            className="text-sm font-normal text-[#e4c56e] transition-colors hover:text-white"
          >
            Continue Shopping
          </Link>
        </header>

        <div className="success-card-shell grid grid-cols-1">
          {/* Success heading */}
          <section className="success-card flex flex-col justify-center border border-[#e4c56e]/20 bg-[#0b2118] p-7 text-center shadow-lg shadow-black/20 sm:p-10">
            <div className="mx-auto mb-5 flex h-[54px] w-[54px] items-center justify-center rounded-full bg-[#e4c56e] text-[29px] font-normal text-[#061810]">
              ✓
            </div>

            <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.4px] text-[#e4c56e] sm:text-[24px]">
              Order placed successfully
            </h1>

            <p className="mt-2 text-[15px] font-normal leading-6 text-white/75">
              Thank you for shopping with Go Green.
              <br className="hidden sm:block" /> Your order has been received.
            </p>

          </section>

          {/* Receipt */}
          <section
            id="go-green-receipt"
            className="success-card receipt-card overflow-hidden border border-[#e4c56e]/20 bg-[#0b2118] shadow-lg shadow-black/20"
          >
            <div className="space-y-[18px] p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <span className="text-[15px] font-normal text-white/80">
                  Order ID
                </span>

                <span className="max-w-[65%] break-all text-right text-[15px] font-medium leading-6 text-[#e4c56e]">
                  {orderId || "Not available"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-[15px] font-normal text-white/80">
                  Order Status
                </span>

                <span className="text-[15px] font-medium text-[#e4c56e]">
                  Confirmed
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-[15px] font-normal text-white/80">
                  Payment Method
                </span>

                <span className="text-right text-[15px] font-medium text-white">
                  Cash on Delivery
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-[15px] font-normal text-white/80">
                  Payment Status
                </span>

                <span className="text-right text-[15px] font-medium text-[#e4c56e]">
                  Pay on delivery
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-[15px] font-normal text-white/80">
                  Order Date
                </span>

                <span className="text-right text-[15px] font-normal text-white">
                  {orderDate}
                </span>
              </div>

              <div className="border-t border-dashed border-[#e4c56e]/30 !mb-5 !mt-6" />

              <div>
                <p className="text-[16px] font-semibold text-white">
                  Thank you for your order
                </p>

                <p className="mt-2 text-[14px] font-normal leading-6 text-white/65">
                  Please pay when your order arrives at your delivery address.
                  You can view your order details from the My Orders page.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Actions */}
        <div className="success-actions mt-5 grid gap-3 print:hidden sm:grid-cols-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[#e4c56e] px-5 py-[13px] text-[15px] font-semibold text-[#061810] transition-colors hover:bg-[#f0d991]"
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <path d="m7 10 5 5 5-5" />
              <path d="M12 15V3" />
            </svg>
            Download Receipt
          </button>

          <Link
            href="/orders"
            className="flex w-full items-center justify-center rounded-md border border-[#e4c56e]/35 bg-[#0b2118] px-5 py-[13px] text-[15px] font-medium text-[#e4c56e] transition-colors hover:bg-[#e4c56e]/10"
          >
            View My Orders
          </Link>

          <Link
            href="/shop"
            className="flex w-full items-center justify-center rounded-md px-5 py-3 text-[14px] font-normal text-white/75 transition-colors hover:text-[#e4c56e] sm:col-span-3"
          >
            ← Back to Shopping
          </Link>
        </div>

        <p className="mt-6 text-center text-[12px] font-normal leading-5 text-white/40 print:hidden">
          Thank you for supporting a greener future.
        </p>
      </div>

      <style jsx>{`
        main.order-success-page {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          background-color: #071b12;
          background-image:
            linear-gradient(115deg, rgba(3, 24, 16, .86), rgba(3, 35, 23, .76)),
            url("/images/hero/Golden%20Coconut%20Palm%20Canopy.png");
          background-position: center;
          background-size: cover;
          background-attachment: fixed;
        }
        main.order-success-page::before,
        main.order-success-page::after {
          position: absolute;
          z-index: -1;
          content: "";
          pointer-events: none;
        }
        main.order-success-page::before {
          inset: -18%;
          background:
            radial-gradient(ellipse at 18% 28%, rgba(231, 197, 99, .15), transparent 25%),
            radial-gradient(ellipse at 82% 72%, rgba(29, 128, 79, .22), transparent 30%);
          animation: canopy-light-drift 14s ease-in-out infinite alternate;
        }
        main.order-success-page::after {
          top: 0;
          left: -45%;
          width: 35%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, .035), transparent);
          transform: skewX(-18deg);
          animation: canopy-light-sweep 12s ease-in-out 1s infinite;
        }
        main.order-success-page > div {
          animation: success-page-enter .7s cubic-bezier(.2, .75, .25, 1) both;
        }
        .success-header {
          border-color: rgba(234, 201, 109, .24);
          padding-top: 12px;
          padding-bottom: 18px;
          animation: success-header-enter .55s ease-out both;
        }
        .success-header a {
          text-decoration: none;
          transition: color .2s ease, letter-spacing .2s ease, transform .2s ease;
        }
        .success-header a:hover { transform: translateY(-2px); }
        .success-header a:first-child { font-size: 19px; }
        .success-card {
          position: relative;
          overflow: hidden;
          border-color: rgba(234, 201, 109, .24);
          border-radius: 22px;
          background: linear-gradient(145deg, rgba(5, 31, 21, .91), rgba(5, 25, 18, .94));
          box-shadow: 0 22px 54px rgba(0, 0, 0, .3), inset 0 1px rgba(255, 255, 255, .04);
          animation: success-card-enter .7s cubic-bezier(.2, .75, .25, 1) both;
          transition: border-color .25s ease, box-shadow .25s ease, transform .25s ease;
        }
        .success-card-shell {
          position: relative;
          overflow: hidden;
          border: 1px solid rgba(234, 201, 109, .26);
          border-radius: 22px;
          background: linear-gradient(145deg, rgba(5, 31, 21, .94), rgba(5, 25, 18, .96));
          box-shadow: 0 22px 54px rgba(0, 0, 0, .3), inset 0 1px rgba(255, 255, 255, .04);
          animation: success-card-enter .7s cubic-bezier(.2, .75, .25, 1) .12s both;
          transition: border-color .25s ease, box-shadow .25s ease, transform .25s ease;
        }
        .success-card-shell::before {
          position: absolute;
          inset: 0;
          background: radial-gradient(ellipse at 18% 0%, rgba(234, 201, 109, .12), transparent 46%);
          content: "";
          pointer-events: none;
        }
        .success-card-shell:hover {
          transform: translateY(-3px);
          border-color: rgba(234, 201, 109, .48);
          box-shadow: 0 28px 62px rgba(0, 0, 0, .38), inset 0 1px rgba(255, 255, 255, .06);
        }
        .success-card-shell > .success-card {
          z-index: 1;
          overflow: visible;
          border: 0;
          border-radius: 0;
          background: transparent;
          box-shadow: none;
          animation: none;
          transition: none;
        }
        .success-card-shell > .success-card:hover {
          transform: none;
          border-color: transparent;
          box-shadow: none;
        }
        .success-card-shell > .success-card:first-child {
          min-height: 280px;
          border-bottom: 1px solid rgba(234, 201, 109, .18);
        }
        .success-card::before {
          position: absolute;
          inset: 0;
          background: radial-gradient(ellipse at 50% 0%, rgba(234, 201, 109, .13), transparent 58%);
          content: "";
          pointer-events: none;
        }
        .success-card-shell > .success-card::before { content: none; }
        .success-card-shell > .success-card > * { position: relative; z-index: 1; }
        .success-card:first-child > div:first-child {
          position: relative;
          z-index: 1;
          box-shadow: 0 0 0 9px rgba(234, 201, 109, .1), 0 10px 28px rgba(234, 201, 109, .2);
          animation: success-check-pulse 3s ease-in-out .8s infinite;
        }
        .success-card h1 {
          color: #f1cf6b;
          text-shadow: 0 4px 24px rgba(241, 207, 107, .16);
        }
        .receipt-card {
          color: #f5f7f3;
          background: linear-gradient(145deg, rgba(7, 37, 25, .95), rgba(4, 25, 18, .97));
        }
        .receipt-card .space-y-\[18px\] { position: relative; }
        .receipt-card .space-y-\[18px\] > div {
          animation: receipt-row-enter .45s ease-out both;
        }
        .receipt-card .space-y-\[18px\] > div:nth-child(-n+5) {
          padding-bottom: 12px;
          border-bottom: 1px solid rgba(218, 231, 216, .09);
        }
        .receipt-card .space-y-\[18px\] > div:nth-child(2) > span:last-child,
        .receipt-card .space-y-\[18px\] > div:nth-child(4) > span:last-child {
          padding: 4px 10px;
          border: 1px solid rgba(234, 201, 109, .19);
          border-radius: 999px;
          background: rgba(234, 201, 109, .08);
        }
        .receipt-card .space-y-\[18px\] > div:nth-child(7) {
          margin-top: 20px !important;
          padding: 16px 0 0;
          border: 0;
          border-top: 1px solid rgba(234, 201, 109, .12);
          border-radius: 0;
          background: transparent;
        }
        .receipt-card .space-y-\[18px\] > div:nth-child(1) { animation-delay: .3s; }
        .receipt-card .space-y-\[18px\] > div:nth-child(2) { animation-delay: .36s; }
        .receipt-card .space-y-\[18px\] > div:nth-child(3) { animation-delay: .42s; }
        .receipt-card .space-y-\[18px\] > div:nth-child(4) { animation-delay: .48s; }
        .receipt-card .space-y-\[18px\] > div:nth-child(5) { animation-delay: .54s; }
        .receipt-card .space-y-\[18px\] > div:nth-child(6) { animation-delay: .6s; }
        .receipt-card .space-y-\[18px\] > div:nth-child(7) { animation-delay: .66s; }
        .success-actions button {
          min-height: 48px;
          border-radius: 10px;
          background: linear-gradient(135deg, #f1d478, #e5bf51);
          color: #102719;
          box-shadow: 0 8px 18px rgba(0, 0, 0, .18);
          transition: box-shadow .2s ease, filter .2s ease, transform .2s ease;
          animation: success-action-enter .5s ease-out .42s both;
        }
        .success-actions button:hover {
          filter: brightness(1.06);
          transform: translateY(-2px);
          box-shadow: 0 12px 24px rgba(0, 0, 0, .25);
        }
        .success-actions a:nth-child(2) {
          min-height: 48px;
          border-color: rgba(234, 201, 109, .35);
          border-radius: 10px;
          background: rgba(8, 34, 24, .9);
          transition: background .2s ease, border-color .2s ease, transform .2s ease;
          animation: success-action-enter .5s ease-out .52s both;
        }
        .success-actions a:nth-child(2):hover {
          transform: translateY(-2px);
          border-color: rgba(234, 201, 109, .7);
          background: rgba(234, 201, 109, .12);
        }
        .success-actions a:last-child {
          min-height: 42px;
          transition: color .2s ease, transform .2s ease;
          animation: success-action-enter .5s ease-out .62s both;
        }
        .success-actions a:last-child:hover { transform: translateX(-3px); }
        @keyframes success-page-enter {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes canopy-light-drift {
          from { transform: translate3d(-1.5%, -1%, 0) scale(1); }
          to { transform: translate3d(1.5%, 1%, 0) scale(1.04); }
        }
        @keyframes canopy-light-sweep {
          0%, 20% { left: -45%; opacity: 0; }
          30% { opacity: 1; }
          55%, 100% { left: 120%; opacity: 0; }
        }
        @keyframes success-header-enter {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes success-card-enter {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes receipt-row-enter {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes success-action-enter {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes success-check-pulse {
          0%, 100% { box-shadow: 0 0 0 8px rgba(228, 197, 110, .1), 0 10px 28px rgba(234, 201, 109, .18); }
          50% { box-shadow: 0 0 0 18px rgba(228, 197, 110, 0), 0 12px 34px rgba(234, 201, 109, .28); }
        }
        @media (max-width: 640px) {
          main.order-success-page { background-attachment: scroll; }
          .success-card-shell > .success-card:first-child {
            min-height: 250px;
          }
          .receipt-card .space-y-\[18px\] > div:nth-child(7) { padding-top: 15px; }
        }
        @media (prefers-reduced-motion: reduce) {
          main.order-success-page > div,
          .success-header,
          .success-card-shell,
          .success-card,
          .receipt-card .space-y-\[18px\] > div,
          .success-actions button,
          .success-actions a,
          main.order-success-page::before,
          main.order-success-page::after {
            animation: none;
            transition: none;
          }
          .success-card-shell:hover,
          .success-card:hover,
          .success-actions button:hover,
          .success-actions a:nth-child(2):hover,
          .success-actions a:last-child:hover {
            transform: none;
          }
        }
        @media print {
          main.order-success-page { background: #fff !important; }
        }
      `}</style>

      {/* Receipt print styling */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 18mm;
          }

          body {
            background: #ffffff !important;
          }

          body * {
            visibility: hidden;
          }

          #go-green-receipt,
          #go-green-receipt * {
            visibility: visible;
          }

          #go-green-receipt {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            border: 1px solid #d5c27f !important;
            background: #0b2118 !important;
            color: #f5f3e9 !important;
            box-shadow: none !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>
    </main>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#061810] font-sans text-[15px] text-[#e4c56e]">
          Loading receipt...
        </main>
      }
    >
      <OrderSuccessContent />
    </Suspense>
  );
}
