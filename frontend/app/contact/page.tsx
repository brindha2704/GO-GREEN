
"use client";

import { useState } from "react";
import Link from "next/link";

export default function ContactPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isSubmitting) return;

    setIsSubmitting(true);
    setNotice("");
    setIsSuccess(false);

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to submit your enquiry."
        );
      }

      setIsSuccess(true);
      setNotice(
        "Thank you! Your enquiry has been submitted successfully."
      );

      setForm({
        name: "",
        email: "",
        phone: "",
        subject: "",
        message: "",
      });
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-white/15 bg-[#061810]/80 px-4 py-3 text-white outline-none placeholder:text-gray-500 focus:border-[#e4c56e]";

  return (
    <main
      className="relative min-h-screen bg-[#061810] bg-cover bg-center bg-fixed text-white"
      style={{
        backgroundImage:
          "linear-gradient(rgba(3,21,14,0.78), rgba(3,21,14,0.84)), url('/images/hero/Golden Coconut Palm Canopy.png')",
      }}
    >
      {/* Offer bar */}
      <div className="relative z-10 bg-[#e4c56e] px-4 py-2 text-center text-xs font-semibold tracking-[0.16em] text-[#061810]">
        NATURAL COIR PRODUCTS · ECO-FRIENDLY LIVING · GO GREEN
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#dfbd6b]/20 bg-[#03150e]/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-3">
            <img
              src="/images/logo.png.jpeg"
              alt="GoGreen logo"
              className="h-12 w-12 rounded-md object-contain"
            />
            <span className="text-xl font-bold text-[#e4c56e] sm:text-2xl">
              GoGreen
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm md:flex">
            <Link href="/" className="transition hover:text-[#e4c56e]">
              Home
            </Link>
            <Link href="/about" className="transition hover:text-[#e4c56e]">
              About
            </Link>
            <Link
              href="/facilities"
              className="transition hover:text-[#e4c56e]"
            >
              Facilities
            </Link>
            <Link href="/shop" className="transition hover:text-[#e4c56e]">
              Shop
            </Link>
            <Link href="/contact" className="text-[#e4c56e]">
              Contact
            </Link>
          </nav>

          <a
            href="tel:04252233565"
            className="rounded-full bg-[#e4c56e] px-4 py-2.5 text-xs font-bold text-[#061810] transition hover:bg-[#f0d78e] sm:px-5 sm:text-sm"
          >
            Call Us
          </a>
        </div>

        {/* Mobile navigation */}
        <nav className="flex justify-center gap-5 overflow-x-auto border-t border-white/10 bg-[#03150e]/40 px-4 py-3 text-xs md:hidden">
          <Link href="/" className="hover:text-[#e4c56e]">
            Home
          </Link>
          <Link href="/about" className="hover:text-[#e4c56e]">
            About
          </Link>
          <Link href="/facilities" className="hover:text-[#e4c56e]">
            Facilities
          </Link>
          <Link href="/shop" className="hover:text-[#e4c56e]">
            Shop
          </Link>
          <Link href="/contact" className="text-[#e4c56e]">
            Contact
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:py-28 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#e4c56e]">
            We would love to hear from you
          </p>

          <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">
            Let's Talk About
            <span className="block text-[#e4c56e]">
              Going Green.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-8 text-gray-200 sm:text-lg">
            Have a question about our natural coconut coir products?
            Contact our team for product information, business enquiries,
            and support.
          </p>
        </div>
      </section>

      {/* Contact information */}
      <section className="relative">
        <div className="mx-auto max-w-7xl px-5 py-14 lg:px-8 lg:py-20">
          <div className="mb-10">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#e4c56e]">
              Contact Information
            </p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
              Get in Touch with GoGreen
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Address */}
            <article className="rounded-2xl border border-[#dfbd6b]/25 bg-[#0b2418]/80 p-7 backdrop-blur-sm transition hover:border-[#dfbd6b]/70">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#e4c56e]/10 text-[#e4c56e]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  className="h-6 w-6"
                  aria-hidden="true"
                >
                  <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
              </div>

              <h3 className="mt-5 text-xl font-bold">Visit Us</h3>
              <p className="mt-3 leading-7 text-gray-300">
                GoGreen, Flat No: 168/4, Sree Towers, Palani Road,
                South Indian Bank - Upstairs, Udumalpet, Tamil Nadu.
              </p>

              <a
                href="https://www.google.com/maps/search/?api=1&query=GoGreen%2C%20Flat%20No%20168%2F4%20Sree%20Towers%2C%20Palani%20Road%2C%20Udumalpet%2C%20Tamil%20Nadu"
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#e4c56e] hover:text-white"
              >
                Get Directions ↗
              </a>
            </article>

            {/* Email */}
            <article className="rounded-2xl border border-[#dfbd6b]/25 bg-[#0b2418]/80 p-7 backdrop-blur-sm transition hover:border-[#dfbd6b]/70">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#e4c56e]/10 text-[#e4c56e]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  className="h-6 w-6"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m4 7 8 6 8-6" />
                </svg>
              </div>

              <h3 className="mt-5 text-xl font-bold">Mail Us</h3>
              <p className="mt-3 text-sm leading-7 text-gray-300">
                Send us your questions and enquiries.
              </p>

              <a
                href="mailto:info@gogreencoir.com"
                className="mt-4 block break-words font-medium text-[#e4c56e] hover:text-white"
              >
                info@gogreencoir.com
              </a>
            </article>

            {/* Phone */}
            <article className="rounded-2xl border border-[#dfbd6b]/25 bg-[#0b2418]/80 p-7 backdrop-blur-sm transition hover:border-[#dfbd6b]/70">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#e4c56e]/10 text-[#e4c56e]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  className="h-6 w-6"
                  aria-hidden="true"
                >
                  <path d="M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4c0 1-1 2-2 2C10 21 3 14 3 5c0-1 1-2 2-2Z" />
                </svg>
              </div>

              <h3 className="mt-5 text-xl font-bold">Call Us</h3>
              <p className="mt-3 text-sm leading-7 text-gray-300">
                Contact us directly for assistance.
              </p>

              <a
                href="tel:04252233565"
                className="mt-4 block font-medium text-[#e4c56e] hover:text-white"
              >
                04252 233565
              </a>
              <a
                href="tel:9943399656"
                className="mt-2 block font-medium text-[#e4c56e] hover:text-white"
              >
                99433 99656
              </a>
            </article>
          </div>
        </div>
      </section>

      {/* Enquiry form */}
      <section className="relative border-y border-[#dfbd6b]/20 bg-[#03150e]/35">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#e4c56e]">
              Contact Our Team
            </p>

            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
              How Can We Help You?
            </h2>

            <p className="mt-5 max-w-lg leading-8 text-gray-200">
              Tell us what you need. Whether you are interested in our
              products or have a general enquiry, we are happy to help.
            </p>

            <div className="mt-8 rounded-2xl border border-[#dfbd6b]/25 bg-[#0b2418]/80 p-6 backdrop-blur-sm">
              <p className="font-semibold text-[#e4c56e]">GoGreen</p>
              <p className="mt-2 text-sm leading-7 text-gray-300">
                Natural coconut coir products for eco-friendly living.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl border border-[#dfbd6b]/25 bg-[#0b2418]/90 p-6 backdrop-blur-md sm:p-8"
          >
            <div>
              <label htmlFor="name" className="mb-2 block text-sm font-medium">
                Full Name
              </label>
              <input
                id="name"
                name="name"
                autoComplete="name"
                maxLength={100}
                required
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="Enter your full name"
                className={inputClass}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium">
                  Email Address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="phone" className="mb-2 block text-sm font-medium">
                  Phone Number
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={30}
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                  placeholder="Your phone number"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="subject" className="mb-2 block text-sm font-medium">
                Subject
              </label>
              <input
                id="subject"
                name="subject"
                maxLength={200}
                required
                value={form.subject}
                onChange={(e) =>
                  setForm({ ...form, subject: e.target.value })
                }
                placeholder="What is your enquiry about?"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="message" className="mb-2 block text-sm font-medium">
                Message
              </label>
              <textarea
                id="message"
                name="message"
                maxLength={5000}
                required
                rows={5}
                value={form.message}
                onChange={(e) =>
                  setForm({ ...form, message: e.target.value })
                }
                placeholder="Write your message here..."
                className={`${inputClass} resize-y`}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full bg-[#e4c56e] px-6 py-4 font-bold text-[#061810] transition hover:bg-[#f0d78e] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Submitting..." : "Submit Enquiry →"}
            </button>

            {notice && (
              <p
                role="status"
                aria-live="polite"
                className={`text-sm leading-6 ${
                  isSuccess ? "text-[#e4c56e]" : "text-red-400"
                }`}
              >
                {notice}
              </p>
            )}
          </form>
        </div>
      </section>

      {/* Location section */}
      <section className="relative">
        <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-20">
          <div className="rounded-2xl border border-[#dfbd6b]/25 bg-[#0b2418]/85 p-8 text-center backdrop-blur-md sm:p-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#e4c56e]/10 text-[#e4c56e]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                className="h-7 w-7"
                aria-hidden="true"
              >
                <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
            </div>

            <h2 className="mt-5 text-2xl font-bold sm:text-3xl">
              Find Our Location
            </h2>

            <p className="mx-auto mt-3 max-w-xl leading-7 text-gray-300">
              Visit GoGreen in Udumalpet, Tamil Nadu. Open the map to
              view directions to our business location.
            </p>

            <a
              href="https://www.google.com/maps/search/?api=1&query=GoGreen%2C%20Flat%20No%20168%2F4%20Sree%20Towers%2C%20Palani%20Road%2C%20Udumalpet%2C%20Tamil%20Nadu"
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex rounded-full border border-[#dfbd6b] px-7 py-3 font-semibold text-[#e4c56e] transition hover:bg-[#e4c56e] hover:text-[#061810]"
            >
              Open Google Maps ↗
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-[#dfbd6b]/20 bg-[#03150e]/75 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-8 text-center sm:flex-row sm:text-left lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/images/logo.png.jpeg"
              alt="GoGreen logo"
              className="h-10 w-10 object-contain"
            />
            <span className="font-bold text-[#e4c56e]">GoGreen</span>
          </Link>

          <p className="text-sm text-gray-300">
            © GoGreen. All rights reserved.
          </p>

          <Link
            href="/shop"
            className="text-sm text-[#e4c56e] transition hover:text-white"
          >
            Explore Shop →
          </Link>
        </div>
      </footer>
    </main>
  );
}
