
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import HomeActions, { HomeActionLinks } from "@/components/HomeActions";

const categories = [
  {
    title: "Tools & DIY",
    image: "/images/home/tools-diy.webp",
    alt: "Power drill, hammer, and hand tools on a workbench",
    description: "Find the right tools for your next home project.",
  },
  {
    title: "Outdoor Gear",
    image: "/images/home/outdoor-gear.webp",
    alt: "Camping tent, folding chairs, and outdoor equipment",
    description: "Get outside without buying all the equipment.",
  },
  {
    title: "Home & Kitchen",
    image: "/images/home/home-kitchen.webp",
    alt: "Stand mixer and baking equipment on a kitchen counter",
    description: "Borrow household essentials for any occasion.",
  },
  {
    title: "Games & Recreation",
    image: "/images/home/games-recreation.webp",
    alt: "Board games, basketball, and tennis equipment",
    description: "Make memories with games and recreational gear.",
  },
];

const steps = [
  {
    number: "1",
    title: "Find an Item",
    description:
      "Browse items shared by your neighbors and find what you need.",
  },
  {
    number: "2",
    title: "Request to Borrow",
    description:
      "Send a borrowing request and arrange pickup with the owner.",
  },
  {
    number: "3",
    title: "Use & Return",
    description:
      "Enjoy the item, take good care of it, and return it when finished.",
  },
];

const benefits = [
  {
    title: "Save Money",
    description:
      "Borrow items you only need occasionally instead of purchasing them.",
  },
  {
    title: "Reduce Waste",
    description:
      "Give everyday items more purpose by sharing and reusing them.",
  },
  {
    title: "Build Community",
    description:
      "Get to know your neighbors and create meaningful connections.",
  },
];

export default function Home() {
  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      {/* Hero Section */}
      <section className="bg-brand-light">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-12 md:grid-cols-2 md:py-20">
          <div>
            <p className="mb-4 text-sm font-bold uppercase tracking-widest text-brand-dark">
              Lake Valley&apos;s Neighborhood Lending Library
            </p>

            <h1 className="text-4xl font-extrabold leading-tight text-brand-dark sm:text-5xl lg:text-6xl">
              Borrow More.
              <br />
              Buy Less.
              <br />
              Share Together.
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              Welcome to ShelfShare! Discover useful items from your
              neighbors, share what you already own, and help build
              a stronger, more connected community.
            </p>

            <Suspense fallback={<HomeActionLinks variant="hero" />}>
              <HomeActions variant="hero" />
            </Suspense>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-lg">
            <Image
              src="/images/home/neighbors-sharing.webp"
              alt="Friendly neighbors sharing a cordless drill outside a home"
              fill
              preload
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Borrowing Categories */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-extrabold text-brand-dark md:text-4xl">
            Explore What You Can Borrow
          </h2>

          <p className="mt-3 text-muted">
            From weekend projects to family adventures, discover
            what your community has to share.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <Link
              key={category.title}
              href="/items"
              className="group overflow-hidden rounded-xl border border-line bg-white shadow-sm transition-shadow hover:shadow-lg"
            >
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image
                  src={category.image}
                  alt={category.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <div className="p-5">
                <h3 className="text-xl font-bold text-brand-dark">
                  {category.title}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {category.description}
                </p>

                <p className="mt-4 text-sm font-semibold text-brand">
                  Browse items &rarr;
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-extrabold text-brand-dark md:text-4xl">
              How ShelfShare Works
            </h2>

            <p className="mt-3 text-muted">
              Sharing with your neighbors is as easy as 1, 2, 3.
            </p>
          </div>

          <div className="grid gap-10 md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.number} className="text-center">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-brand text-2xl font-bold text-white">
                  {step.number}
                </div>

                <h3 className="text-xl font-bold text-brand-dark">
                  {step.title}
                </h3>

                <p className="mx-auto mt-3 max-w-xs leading-relaxed text-muted">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Community Benefits */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-extrabold text-brand-dark md:text-4xl">
            Small Acts. Stronger Communities.
          </h2>

          <p className="mt-3 text-muted">
            Together, we can make a difference through sharing.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {benefits.map((benefit) => (
            <div
              key={benefit.title}
              className="rounded-xl border border-line bg-brand-light p-8 text-center"
            >
              <h3 className="text-2xl font-bold text-brand-dark">
                {benefit.title}
              </h3>

              <p className="mt-4 leading-relaxed text-muted">
                {benefit.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Call to Action */}
      <section className="bg-brand-dark px-6 py-16 text-center text-white">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-extrabold md:text-4xl">
            Be Part of Something Bigger
          </h2>

          <p className="mt-5 text-lg leading-relaxed text-white/90">
            Whether you have something to lend or something you need
            to borrow, ShelfShare brings our Lake Valley community
            together, one shared item at a time.
          </p>

          <Suspense fallback={<HomeActionLinks variant="bottom" />}>
            <HomeActions variant="bottom" />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
