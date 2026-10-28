
import Image from "next/image";
import Link from "next/link";

const values = [
  {
    number: "01",
    title: "Our Mission",
    description:
      "To transform natural coconut coir into useful, reliable products while promoting responsible use of natural resources.",
  },
  {
    number: "02",
    title: "Our Vision",
    description:
      "To make natural coir products a preferred choice for homes, gardens, and businesses seeking practical alternatives.",
  },
  {
    number: "03",
    title: "Sustainability",
    description:
      "To give coconut husk a valuable purpose by turning a natural resource into products designed for everyday use.",
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-[#061810] text-[#f4f0e5]">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 -z-0">
        <Image
          src="/images/hero/Golden Coconut Palm Canopy.png"
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#031810]/85" />
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#061810]/90 backdrop-blur-xl">
        <nav className="mx-auto flex min-h-[80px] max-w-7xl items-center justify-between gap-4 px-5 lg:px-10">
          <Link href="/" className="flex shrink-0 items-center gap-3">
            <Image
              src="/images/logo.png.jpeg"
              alt="GoGreen logo"
              width={48}
              height={48}
              className="h-12 w-12 object-contain"
            />
            <span className="text-xl font-bold tracking-wide text-[#dfbd6b]">
              GoGreen
            </span>
          </Link>

          <div className="hidden items-center gap-6 rounded-full border border-white/10 px-6 py-4 text-sm md:flex">
            <Link href="/" className="transition hover:text-[#dfbd6b]">
              Home
            </Link>
            <Link href="/about" className="text-[#dfbd6b]">
              About Us
            </Link>
            <Link
              href="/facilities"
              className="transition hover:text-[#dfbd6b]"
            >
              Facilities
            </Link>
            <Link href="/shop" className="transition hover:text-[#dfbd6b]">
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
          <Link href="/" className="text-sm hover:text-[#dfbd6b]">
            Home
          </Link>
          <Link href="/about" className="text-sm text-[#dfbd6b]">
            About Us
          </Link>
          <Link href="/facilities" className="text-sm hover:text-[#dfbd6b]">
            Facilities
          </Link>
          <Link href="/shop" className="text-sm hover:text-[#dfbd6b]">
            Shop
          </Link>
          <Link href="/contact" className="text-sm hover:text-[#dfbd6b]">
            Contact
          </Link>
        </nav>
      </header>

      {/* About hero */}
      <section className="relative z-10">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 md:grid-cols-2 md:py-24 lg:px-10">
          <div>
            <p className="inline-block rounded-full border border-[#dfbd6b]/40 px-4 py-2 text-xs tracking-wide text-[#dfbd6b]">
              OUR STORY · ROOTED IN NATURE
            </p>

            <h1 className="mt-6 text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
              Nature&apos;s Resource,
              <span className="block text-[#dfbd6b]">
                Our Responsibility.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-sm leading-8 text-white/80 sm:text-base">
              At GO-GREEN, we believe coconut husk can be transformed
              into valuable products for everyday life. Our focus is on
              natural coir products that bring together practical use,
              thoughtful manufacturing, and a connection to nature.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/shop"
                className="rounded-full bg-[#dfbd6b] px-6 py-3.5 text-sm font-semibold text-[#061810] transition hover:bg-[#f0d58e]"
              >
                Explore Our Shop →
              </Link>

              <Link
                href="/contact"
                className="rounded-full border border-[#dfbd6b]/60 px-6 py-3.5 text-sm font-semibold text-[#dfbd6b] transition hover:bg-[#dfbd6b]/10"
              >
                Contact Us
              </Link>
            </div>
          </div>

          <div className="relative h-[320px] overflow-hidden rounded-3xl border border-white/15 sm:h-[420px]">
            <Image
              src="/images/facilities/Coconut Coir Fiber Processing Line.png"
              alt="Coconut coir fibre processing"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#031810]/75 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 rounded-xl border border-white/10 bg-[#061810]/90 p-4 backdrop-blur-sm">
              <p className="text-xs uppercase tracking-widest text-[#dfbd6b]">
                Inspired by Nature
              </p>
              <p className="mt-1 text-sm font-medium">
                Giving coconut coir a useful purpose.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Company story */}
      <section className="relative z-10 border-y border-white/10 bg-[#061810]/65">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-20 lg:px-10">
          <div className="relative h-[280px] overflow-hidden rounded-2xl border border-white/10 sm:h-[360px]">
            <Image
              src="/images/facilities/Crafting Coir Mats by Hand.png"
              alt="Crafting coir mats by hand"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#dfbd6b]">
              Who We Are
            </p>

            <h2 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">
              From Coconut Husk
              <span className="block text-[#dfbd6b]">
                to Everyday Products
              </span>
            </h2>

            <p className="mt-5 text-sm leading-8 text-white/75">
              Coconut coir is a natural fibre obtained from the outer
              husk of coconuts. It can be used to create a variety of
              products for homes, gardens, and other applications.
            </p>

            <p className="mt-4 text-sm leading-8 text-white/75">
              GO-GREEN focuses on coir-based products such as doormats,
              coir rolls, and gardening products. We aim to make these
              products useful, accessible, and suitable for a range of
              everyday needs.
            </p>
          </div>
        </div>
      </section>

      {/* Mission, vision and sustainability */}
      <section className="relative z-10">
        <div className="mx-auto max-w-7xl px-5 py-16 md:py-20 lg:px-10">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-xs uppercase tracking-[0.25em] text-[#dfbd6b]">
              What Guides Us
            </p>

            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
              Our Purpose and Values
            </h2>

            <p className="mt-4 text-sm leading-7 text-white/75">
              Our work is guided by the value of natural materials,
              practical products, and responsible resource use.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {values.map((value) => (
              <article
                key={value.number}
                className="rounded-2xl border border-white/10 bg-[#071b12]/90 p-7 transition hover:-translate-y-1 hover:border-[#dfbd6b]/50"
              >
                <span className="text-sm font-semibold text-[#dfbd6b]">
                  {value.number}
                </span>

                <h3 className="mt-5 text-xl font-bold">
                  {value.title}
                </h3>

                <p className="mt-4 text-sm leading-7 text-white/75">
                  {value.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Product focus */}
      <section className="relative z-10 border-y border-white/10 bg-[#061810]/70">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-14 md:grid-cols-2 md:py-16 lg:px-10">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#dfbd6b]">
              Our Collection
            </p>

            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
              Natural Coir for
              <span className="block text-[#dfbd6b]">
                Home and Garden
              </span>
            </h2>

            <p className="mt-5 text-sm leading-8 text-white/75">
              Discover coir doormats, printed mats, coir rolls, pots,
              and gardening products in our Shop. Browse the collection
              and contact our team to discuss your requirements.
            </p>

            <Link
              href="/shop"
              className="mt-7 inline-flex rounded-full bg-[#dfbd6b] px-6 py-3.5 text-sm font-semibold text-[#061810] transition hover:bg-[#f0d58e]"
            >
              View Our Collection →
            </Link>
          </div>

          <div className="relative h-[280px] overflow-hidden rounded-2xl border border-white/10 sm:h-[340px]">
            <Image
              src="/images/facilities/Sunlit Tropical Coconut Harvest.png"
              alt="Coconut harvest"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Contact call to action */}
      <section className="relative z-10 px-5 py-16 md:py-20">
        <div className="mx-auto max-w-5xl rounded-3xl border border-[#dfbd6b]/25 bg-[#0b2418]/95 px-6 py-12 text-center sm:px-12 sm:py-16">
          <p className="text-xs uppercase tracking-[0.25em] text-[#dfbd6b]">
            Let&apos;s Connect
          </p>

          <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
            Looking for Natural Coir Products?
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/75">
            Get in touch with GO-GREEN to discuss our products and
            your requirements.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-4">
            <Link
              href="/contact"
              className="rounded-full bg-[#dfbd6b] px-6 py-3.5 text-sm font-semibold text-[#061810] transition hover:bg-[#f0d58e]"
            >
              Contact Our Team
            </Link>

            <Link
              href="/shop"
              className="rounded-full border border-[#dfbd6b]/60 px-6 py-3.5 text-sm font-semibold text-[#dfbd6b] transition hover:bg-[#dfbd6b]/10"
            >
              Visit Shop
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#04130d]/95">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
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
              Natural coir products for homes, gardens, and everyday
              applications.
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
              Our Products
            </h3>
            <div className="mt-4 flex flex-col gap-3 text-sm text-white/70">
              <Link href="/shop" className="hover:text-[#dfbd6b]">
                Doormats
              </Link>
              <Link href="/shop" className="hover:text-[#dfbd6b]">
                Coir Rolls
              </Link>
              <Link href="/shop" className="hover:text-[#dfbd6b]">
                Pots and Garden Products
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
