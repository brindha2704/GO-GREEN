"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";

const products = [
  {
    name: "Doormats",
    description: "Natural coir mats for entrances and everyday use.",
    image: "/images/products/Elephant Coir Doormat with Ornate Saddle.png",
  },
  {
    name: "Coir Rolls",
    description: "Natural coir rolls for a variety of applications.",
    image: "/images/products/Rolled Natural Coir Fiber Mat.png",
  },
  {
    name: "Pots",
    description: "Coconut coir products for gardening and growing.",
    image: "/images/products/Natural Coir Fiber Plant Pot.png",
  },
  {
    name: "Printed Doormats",
    description: "Natural coir mats with attractive printed designs.",
    image: "/images/products/Watermelon Slice Coir Doormat.png",
  },
  {
    name: "Puppy Doormat",
    description: "A welcoming printed mat for your entrance.",
    image: "/images/products/Cheerful Puppy Coir Doormat.png",
  },
  {
    name: "Garden Products",
    description: "Natural coir products for your home and garden.",
    image: "/images/products/Hanging Coconut Coir Planter Cluster.png",
  },
];

const processSteps = [
  {
    title: "Husks Collected",
    description: "Coconut husks are collected as the raw material.",
  },
  {
    title: "Fibre Extracted",
    description: "The husks are processed to extract coir fibre.",
  },
  {
    title: "Products Manufactured",
    description: "Coir fibre is transformed into useful natural products.",
  },
  {
    title: "Quality Checked",
    description: "Finished products are checked before dispatch.",
  },
];

const categories = [
  "Doormats",
  "Shape Mats",
  "Printed Doormats",
  "Coir Rolls",
  "Pots",
  "Garden Mats",
];

export default function HomePage() {
  return (
    <main className="relative isolate min-h-screen overflow-x-clip bg-[#061810] text-[#f4f0e5]">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <Image
          src="/images/hero/Golden Coconut Palm Canopy.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#031810]/75" />
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#061810]/90 backdrop-blur-xl">
        <nav className="mx-auto flex min-h-[80px] max-w-[1400px] items-center justify-between gap-4 px-5 lg:px-10">
          <Link href="/" className="flex shrink-0 items-center gap-3">
            <Image
              src="/images/logo.png.jpeg"
              alt="GoGreen logo"
              width={48}
              height={48}
              priority
              className="h-12 w-12 object-contain"
            />
            <span className="text-xl font-bold tracking-wide text-[#dfbd6b]">
              GoGreen
            </span>
          </Link>

          <div className="hidden items-center gap-6 rounded-full border border-white/10 bg-[#061810]/50 px-6 py-4 text-sm text-white/85 md:flex">
            <Link href="/" className="text-[#dfbd6b]">
              Home
            </Link>

            <Link
              href="/about"
              className="transition hover:text-[#dfbd6b]"
            >
              About Us
            </Link>

            <Link
              href="/facilities"
              className="transition hover:text-[#dfbd6b]"
            >
              Facilities
            </Link>

            <Link
              href="/shop"
              className="transition hover:text-[#dfbd6b]"
            >
              Shop
            </Link>

            <Link
              href="/contact"
              className="transition hover:text-[#dfbd6b]"
            >
              Contact
            </Link>
          </div>

          <Link
            href="/shop"
            className="shrink-0 rounded-full bg-[#dfbd6b] px-5 py-3 text-sm font-semibold text-[#061810] transition hover:bg-[#f0d58e]"
          >
            Shop Now
          </Link>
        </nav>

        {/* Mobile navigation */}
        <nav className="flex flex-wrap justify-center gap-x-5 gap-y-3 border-t border-white/10 px-4 py-3 md:hidden">
          <Link href="/" className="text-sm text-[#dfbd6b]">
            Home
          </Link>
          <Link href="/about" className="text-sm text-white/80">
            About Us
          </Link>
          <Link href="/facilities" className="text-sm text-white/80">
            Facilities
          </Link>
          <Link href="/shop" className="text-sm text-white/80">
            Shop
          </Link>
          <Link href="/contact" className="text-sm text-white/80">
            Contact
          </Link>
        </nav>
      </header>

      {/* Hero section */}
      <section className="border-b border-white/10 bg-[#031810]/20">
        <div className="mx-auto grid min-h-[520px] max-w-6xl items-center gap-10 px-5 py-14 md:grid-cols-2 md:py-16">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-flex rounded-full border border-[#dfbd6b]/30 bg-[#061810]/60 px-4 py-2 text-xs tracking-wide text-[#dfbd6b]">
              Natural coir, made in India
            </span>

            <h1 className="mt-6 max-w-xl text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
              Coconut husk,
              <br />
              turned into
              <br />
              <span className="text-[#dfbd6b]">
                products that last.
              </span>
            </h1>

            <p className="mt-6 max-w-md text-sm leading-7 text-white/85 sm:text-base">
              Discover GO-GREEN&apos;s natural coir products, from
              doormats and coir rolls to gardening solutions made
              from coconut fibre.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="rounded-full bg-[#dfbd6b] px-6 py-3.5 text-sm font-semibold text-[#061810] transition hover:-translate-y-0.5 hover:bg-[#f0d58e]"
              >
                Explore Products →
              </Link>

              <Link
                href="/contact"
                className="rounded-full border border-[#dfbd6b]/60 bg-[#061810]/50 px-6 py-3.5 text-sm font-semibold text-[#dfbd6b] transition hover:bg-[#dfbd6b]/10"
              >
                Send an Enquiry →
              </Link>
            </div>

            <div className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-white/15 pt-6">
              <div>
                <p className="text-sm font-semibold">Natural</p>
                <p className="mt-1 text-xs text-white/70">
                  Coir fibre
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold">Versatile</p>
                <p className="mt-1 text-xs text-white/70">
                  Many uses
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold">Bulk &amp; retail</p>
                <p className="mt-1 text-xs text-white/70">
                  Enquiries
                </p>
              </div>
            </div>
          </motion.div>

          {/* Hero image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.12 }}
            className="relative"
          >
            <div className="relative h-[320px] overflow-hidden rounded-3xl border border-white/15 sm:h-[400px]">
              <Image
                src="/images/Coconut Coir and Fresh Coconut Still Life.png"
                alt="Coconut husks and natural coir"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#061810]/80 via-transparent to-[#061810]/10" />

              <div className="absolute bottom-5 left-5 rounded-xl border border-white/10 bg-[#061810]/90 px-5 py-4">
                <p className="text-xs text-[#dfbd6b]">
                  From farm to floor
                </p>
                <p className="mt-1 text-sm text-white">
                  Making more from nature.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Featured products */}
      <section className="border-b border-white/10 bg-[#061810]/35">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#dfbd6b]">
                Our Collection
              </p>
              <h2 className="text-2xl font-bold sm:text-3xl">
                What We Make
              </h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-white/75">
                Discover our range of natural coconut coir products.
              </p>
            </div>

            <Link
              href="/shop"
              className="shrink-0 text-sm text-[#dfbd6b] underline underline-offset-4 hover:text-[#f0d58e]"
            >
              View Shop →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product, index) => (
              <motion.article
                key={`${product.name}-${index}`}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
                className="group overflow-hidden rounded-2xl border border-white/10 bg-[#061810]/80 backdrop-blur-sm transition hover:-translate-y-1 hover:border-[#dfbd6b]/50"
              >
                <Link href="/shop" className="block">
                  <div className="relative h-60 overflow-hidden bg-[#14291b]">
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>

                  <div className="p-6">
                    <h3 className="text-lg font-semibold">
                      {product.name}
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-white/70">
                      {product.description}
                    </p>
                    <span className="mt-5 inline-block text-sm font-medium text-[#dfbd6b]">
                      Explore Shop →
                    </span>
                  </div>
                </Link>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="border-b border-white/10 bg-[#061810]/45">
        <div className="mx-auto max-w-6xl px-5 py-14 md:py-16">
          <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#dfbd6b]">
            Find What You Need
          </p>

          <h2 className="mb-7 text-2xl font-bold sm:text-3xl">
            Explore Our Categories
          </h2>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category}
                href="/shop"
                className="group flex min-h-12 items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#061810]/80 px-4 py-3 text-sm text-white/85 transition hover:border-[#dfbd6b]/50 hover:text-[#dfbd6b]"
              >
                <span>{category}</span>
                <span className="text-[#dfbd6b] transition group-hover:translate-x-1">
                  →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Production process */}
      <section className="border-b border-white/10 bg-[#061810]/30">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <div className="mb-10 text-center">
            <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#dfbd6b]">
              Our Process
            </p>
            <h2 className="text-2xl font-bold sm:text-3xl">
              How a Husk Becomes a Product
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/75">
              From natural coconut husks to finished coir products,
              every stage transforms the raw material into useful products.
            </p>
          </div>

          <div className="grid items-center gap-8 md:grid-cols-2">
            <div className="relative h-[280px] overflow-hidden rounded-2xl border border-white/15 sm:h-[340px]">
              <Image
                src="/images/facilities/Crafting Coir Mats by Hand.png"
                alt="Crafting natural coir mats by hand"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#061810]/70 via-transparent to-transparent" />

              <div className="absolute bottom-5 left-5 rounded-xl border border-white/10 bg-[#061810]/90 px-5 py-4">
                <p className="text-sm font-medium text-[#dfbd6b]">
                  Crafted with Care
                </p>
                <p className="mt-1 text-xs text-white/80">
                  From fibre to finished products.
                </p>
              </div>
            </div>

            <div>
              {processSteps.map((step, index) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, x: 12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: index * 0.08 }}
                  className="flex gap-4 border-b border-white/10 py-5 first:pt-0 last:border-b-0"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#dfbd6b] text-sm font-bold text-[#061810]">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-white/75">
                      {step.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bulk enquiry */}
      <section className="bg-[#061810]/40 px-5 py-14 md:py-16">
        <div className="mx-auto max-w-6xl rounded-3xl border border-white/10 bg-[#0c2419]/90 px-6 py-12 text-center backdrop-blur-sm sm:px-10 sm:py-16">
          <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#dfbd6b]">
            Let&apos;s Work Together
          </p>
          <h2 className="text-2xl font-bold sm:text-3xl">
            Need Coir in Bulk?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-white/75">
            Tell us your product requirements, quantity, and delivery
            location to discuss your enquiry with our team.
          </p>
          <Link
            href="/contact"
            className="mt-7 inline-flex rounded-full bg-[#dfbd6b] px-7 py-3.5 text-sm font-semibold text-[#061810] transition hover:-translate-y-0.5 hover:bg-[#f0d58e]"
          >
            Send an Enquiry →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#04130d]/90 backdrop-blur-sm">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="flex items-center gap-3">
              <Image
                src="/images/logo.png.jpeg"
                alt="GoGreen logo"
                width={42}
                height={42}
                className="h-10 w-10 object-contain"
              />
              <span className="text-lg font-bold text-[#dfbd6b]">
                GoGreen
              </span>
            </Link>
            <p className="mt-4 text-sm leading-6 text-white/60">
              Natural coir products for a greener tomorrow.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#dfbd6b]">
              Quick Links
            </h3>
            <div className="mt-4 flex flex-col gap-3 text-sm text-white/70">
              <Link href="/" className="hover:text-[#dfbd6b]">
                Home
              </Link>
              <Link href="/about" className="hover:text-[#dfbd6b]">
                About Us
              </Link>
              <Link href="/facilities" className="hover:text-[#dfbd6b]">
                Facilities
              </Link>
              <Link href="/shop" className="hover:text-[#dfbd6b]">
                Shop
              </Link>
              <Link href="/contact" className="hover:text-[#dfbd6b]">
                Contact
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#dfbd6b]">
              Our Collection
            </h3>
            <div className="mt-4 flex flex-col gap-3 text-sm text-white/70">
              <Link href="/shop" className="hover:text-[#dfbd6b]">
                Doormats
              </Link>
              <Link href="/shop" className="hover:text-[#dfbd6b]">
                Coir Rolls
              </Link>
              <Link href="/shop" className="hover:text-[#dfbd6b]">
                Pots
              </Link>
              <Link href="/shop" className="hover:text-[#dfbd6b]">
                View Shop
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#dfbd6b]">
              Contact
            </h3>
            <div className="mt-4 space-y-3 text-sm leading-6 text-white/70">
              <p>
                Flat No:168/4, Sree Towers, Palani Road, South Indian
                Bank - Upstairs, Udumalpet, Tamil Nadu 642154
              </p>
              <a
                href="tel:+919943399656"
                className="block hover:text-[#dfbd6b]"
              >
                +91 99433 99656
              </a>
              <a
                href="mailto:info@gogreencoir.com"
                className="block break-all hover:text-[#dfbd6b]"
              >
                info@gogreencoir.com
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 px-5 py-4 text-center text-xs text-white/50">
          © GoGreen. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
