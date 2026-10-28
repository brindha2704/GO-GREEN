
"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";

const facilities = [
  {
    number: "01",
    title: "Coir Fiber Processing",
    description:
      "Coconut husks are processed to obtain natural coir fibers, an important raw material for our coir product range.",
    image: "/images/facilities/Coconut Coir Fiber Processing Line.png",
    imageAlt: "Coconut coir fiber processing",
  },
  {
    number: "02",
    title: "Handcrafted Coir Mats",
    description:
      "Coir fibers are transformed into practical mat products with attention to craftsmanship, appearance, and usability.",
    image: "/images/facilities/Crafting Coir Mats by Hand.png",
    imageAlt: "Crafting coconut coir mats by hand",
  },
  {
    number: "03",
    title: "Quality Inspection",
    description:
      "Products are checked for their appearance, finish, and overall quality before being prepared for dispatch.",
    image: "/images/facilities/Coir Mat Quality Inspection.png",
    imageAlt: "Quality inspection of coir mats",
  },
  {
    number: "04",
    title: "Storage and Dispatch",
    description:
      "Finished products are organized and prepared for packing, storage, and shipment to customers.",
    image: "/images/facilities/Warehouse Coir Mats Ready for Shipment.png",
    imageAlt: "Coir mats prepared for shipment",
  },
];

const processSteps = [
  {
    number: "01",
    title: "Raw Materials",
    description: "Selecting coconut husks and natural coir materials.",
  },
  {
    number: "02",
    title: "Processing",
    description: "Preparing coir fibers for different product applications.",
  },
  {
    number: "03",
    title: "Manufacturing",
    description: "Creating useful coir products with care and attention.",
  },
  {
    number: "04",
    title: "Final Inspection",
    description: "Checking finished products before dispatch.",
  },
];

export default function FacilitiesPage() {
  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#061810] text-[#f4f0e5]">
      {/* Fixed background */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <Image
          src="/images/hero/Golden Coconut Palm Canopy.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#031810]/80" />
      </div>

      <div className="relative z-10">
        {/* Navigation */}
        <header className="sticky top-0 z-[100] w-full border-b border-white/10 bg-[#061810]/95 backdrop-blur-md">
          <div className="mx-auto flex min-h-[80px] max-w-[1400px] items-center justify-between gap-4 px-5 lg:px-10">
            <Link
              href="/"
              aria-label="GoGreen Home"
              className="flex shrink-0 items-center gap-3"
            >
              <Image
                src="/images/logo.png.jpeg"
                alt="GoGreen Logo"
                width={48}
                height={48}
                priority
                className="h-12 w-12 object-contain"
              />

              <span className="text-xl font-bold tracking-wide text-[#dfbd6b]">
                GoGreen
              </span>
            </Link>

            {/* Desktop navigation */}
            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-6 rounded-full border border-white/10 bg-[#061810]/70 px-6 py-4 md:flex"
            >
              <Link
                href="/"
                className="text-sm text-white/80 transition hover:text-[#dfbd6b]"
              >
                Home
              </Link>

              <Link
                href="/about"
                className="text-sm text-white/80 transition hover:text-[#dfbd6b]"
              >
                About Us
              </Link>

              <Link
                href="/facilities"
                aria-current="page"
                className="text-sm text-[#dfbd6b]"
              >
                Facilities
              </Link>

              <Link
                href="/shop"
                className="text-sm text-white/80 transition hover:text-[#dfbd6b]"
              >
                Shop
              </Link>

              <Link
                href="/contact"
                className="text-sm text-white/80 transition hover:text-[#dfbd6b]"
              >
                Contact
              </Link>
            </nav>

            <Link
              href="/shop"
              className="hidden shrink-0 rounded-full bg-[#dfbd6b] px-7 py-3 text-sm font-semibold text-[#061810] transition hover:bg-[#f0d58b] sm:inline-flex"
            >
              Shop Now
            </Link>
          </div>

          {/* Mobile navigation */}
          <nav
            aria-label="Mobile navigation"
            className="flex flex-wrap justify-center gap-x-5 gap-y-3 border-t border-white/10 px-4 py-3 md:hidden"
          >
            <Link href="/" className="text-sm text-white/80">
              Home
            </Link>

            <Link href="/about" className="text-sm text-white/80">
              About Us
            </Link>

            <Link href="/facilities" className="text-sm text-[#dfbd6b]">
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
        <section className="relative flex min-h-[430px] items-center justify-center border-b border-white/10 px-6 py-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="mx-auto max-w-4xl"
          >
            <p className="mb-6 text-xs font-semibold uppercase tracking-[0.35em] text-[#dfbd6b]">
              Inside GoGreen
            </p>

            <h1 className="text-4xl font-bold leading-tight sm:text-5xl md:text-6xl">
              Our Facilities
              <span className="mt-2 block text-[#dfbd6b]">
                From Fiber to Finish
              </span>
            </h1>

            <div className="mx-auto mt-7 h-1 w-16 rounded-full bg-[#dfbd6b]" />

            <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-white/80 sm:text-base">
              Discover the processes behind our natural coconut coir products,
              from raw material preparation to finished products ready for
              delivery.
            </p>

            <Link
              href="#our-facilities"
              className="mt-8 inline-flex rounded-full bg-[#dfbd6b] px-8 py-3.5 font-semibold text-[#061810] transition hover:bg-[#f0d58b]"
            >
              Explore Our Facilities
            </Link>
          </motion.div>

          <p
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-0 hidden w-full select-none overflow-hidden whitespace-nowrap text-center text-5xl font-bold tracking-[0.15em] text-white/[0.08] lg:block xl:text-7xl"
          >
            NATURE MEETS CRAFTSMANSHIP
          </p>
        </section>

        {/* Introduction */}
        <section className="px-6 py-16 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#dfbd6b]">
              How We Work
            </p>

            <h2 className="text-3xl font-bold sm:text-4xl">
              Every Fiber Has a Purpose
            </h2>

            <p className="mt-6 text-sm leading-8 text-white/75 sm:text-base">
              Our facilities represent the different stages involved in
              preparing and producing coconut coir products. We focus on
              practical processes, careful handling, and product quality
              throughout the journey from natural materials to finished goods.
            </p>
          </div>
        </section>

        {/* Facility cards */}
        <section id="our-facilities" className="scroll-mt-32 px-6 pb-20">
          <div className="mx-auto max-w-6xl">
            <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#dfbd6b]">
                  Our Operations
                </p>

                <h2 className="text-3xl font-bold sm:text-4xl">
                  Explore Our Facilities
                </h2>
              </div>

              <p className="max-w-md text-sm leading-7 text-white/65">
                A closer look at the activities that support our coir product
                range.
              </p>
            </div>

            <div className="grid gap-7 sm:grid-cols-2">
              {facilities.map((facility, index) => (
                <motion.article
                  key={facility.number}
                  initial={{ opacity: 0, y: 25 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ y: -5 }}
                  className="group overflow-hidden rounded-2xl border border-white/10 bg-[#061810]/85 backdrop-blur-sm"
                >
                  <div className="relative h-64 overflow-hidden sm:h-72">
                    <Image
                      src={facility.image}
                      alt={facility.imageAlt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 600px"
                      className="object-cover transition duration-700 group-hover:scale-105"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-[#031810]/75 via-transparent to-transparent" />

                    <span className="absolute left-5 top-5 rounded-full border border-white/20 bg-[#061810]/80 px-4 py-2 text-xs font-semibold tracking-widest text-[#dfbd6b] backdrop-blur-sm">
                      FACILITY {facility.number}
                    </span>
                  </div>

                  <div className="p-6 sm:p-8">
                    <h3 className="text-xl font-bold transition group-hover:text-[#dfbd6b] sm:text-2xl">
                      {facility.title}
                    </h3>

                    <p className="mt-4 text-sm leading-7 text-white/70">
                      {facility.description}
                    </p>

                    <div className="mt-6 h-px w-full bg-white/10" />

                    <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#dfbd6b]">
                      GoGreen Manufacturing
                    </span>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {/* Production process */}
        <section className="border-y border-white/10 bg-[#061810]/65 px-6 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto mb-14 max-w-2xl text-center">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#dfbd6b]">
                Our Workflow
              </p>

              <h2 className="text-3xl font-bold sm:text-4xl">
                From Raw Material to Finished Product
              </h2>

              <p className="mt-5 text-sm leading-7 text-white/70 sm:text-base">
                An overview of the key stages involved in creating natural coir
                products.
              </p>
            </div>

            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {processSteps.map((step, index) => (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: index * 0.1 }}
                  className="relative rounded-2xl border border-white/10 bg-[#0b2418]/90 p-7"
                >
                  <span className="text-3xl font-bold text-[#dfbd6b]/70">
                    {step.number}
                  </span>

                  <h3 className="mt-5 text-lg font-bold">{step.title}</h3>

                  <p className="mt-3 text-sm leading-7 text-white/70">
                    {step.description}
                  </p>

                  {index < processSteps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-5 top-10 hidden text-xl text-[#dfbd6b] lg:block"
                    >
                      →
                    </span>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Quality commitment */}
        <section className="px-6 py-16 sm:py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-8 rounded-3xl border border-[#dfbd6b]/20 bg-[#0b2418]/90 p-8 sm:p-12 md:grid-cols-[1fr_auto] md:gap-12">
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#dfbd6b]">
                Our Commitment
              </p>

              <h2 className="text-3xl font-bold sm:text-4xl">
                Quality in Every Detail
              </h2>

              <p className="mt-5 max-w-2xl text-sm leading-8 text-white/70 sm:text-base">
                We recognize that every stage matters. From handling natural
                fibers to preparing finished products, our goal is to maintain
                attention to detail and deliver products that meet customer
                expectations.
              </p>
            </div>

            <Link
              href="/shop"
              className="inline-flex w-fit items-center justify-center rounded-full bg-[#dfbd6b] px-8 py-3.5 text-sm font-semibold text-[#061810] transition hover:bg-[#f0d58b]"
            >
              Visit Our Shop
            </Link>
          </div>
        </section>

        {/* Call to action */}
        <section className="px-6 pb-16 sm:pb-20">
          <div className="mx-auto max-w-6xl rounded-3xl border border-white/10 bg-[#061810]/80 px-6 py-12 text-center sm:px-12 sm:py-16">
            <h2 className="text-3xl font-bold sm:text-4xl">
              Interested in Our Coir Products?
            </h2>

            <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-white/70 sm:text-base">
              Explore our product collection or get in touch with our team to
              discuss your requirements.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                href="/shop"
                className="rounded-full bg-[#dfbd6b] px-8 py-3.5 font-semibold text-[#061810] transition hover:bg-[#f0d58b]"
              >
                Explore Shop
              </Link>

              <Link
                href="/contact"
                className="rounded-full border border-white/25 px-8 py-3.5 font-semibold text-white transition hover:border-[#dfbd6b] hover:text-[#dfbd6b]"
              >
                Contact Us
              </Link>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/10 bg-[#03130d]/95 px-6 py-8">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
            <Link href="/" className="flex items-center gap-3">
              <Image
                src="/images/logo.png.jpeg"
                alt="GoGreen Logo"
                width={40}
                height={40}
                className="h-10 w-10 object-contain"
              />

              <span className="text-lg font-bold text-[#dfbd6b]">
                GoGreen
              </span>
            </Link>

            <p className="text-sm text-white/60">
              Natural coir products for a greener tomorrow.
            </p>

            <p className="text-sm text-white/45">
              © GoGreen. All rights reserved.
            </p>
          </div>
        </footer>
      </div>
    </main>
  );
}
