
import Link from "next/link";
import { connection } from "next/server";
import { auth } from "@/auth";

interface HomeActionsProps {
  variant: "hero" | "bottom";
}

export function HomeActionLinks({
  variant,
  signedIn = false,
}: HomeActionsProps & { signedIn?: boolean }) {
  if (variant === "hero") {
    return (
      <div className="mt-8 flex flex-wrap gap-4">
        <Link
          href="/items"
          className="rounded-lg bg-brand px-6 py-3 font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          Browse Items
        </Link>

        <Link
          href={signedIn ? "/dashboard" : "/register"}
          className="rounded-lg border-2 border-brand px-6 py-3 font-semibold text-brand-dark transition-colors hover:bg-white"
        >
          {signedIn ? "My Dashboard" : "Join ShelfShare"}
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 flex flex-wrap justify-center gap-4">
      <Link
        href={signedIn ? "/dashboard/lending/new" : "/register"}
        className="rounded-lg bg-white px-6 py-3 font-bold text-brand-dark transition-colors hover:bg-brand-light"
      >
        {signedIn ? "Lend an Item" : "Get Started Today"}
      </Link>

      <Link
        href="/items"
        className="rounded-lg border-2 border-white px-6 py-3 font-bold text-white transition-colors hover:bg-white hover:text-brand-dark"
      >
        Explore Listings
      </Link>
    </div>
  );
}

export default async function HomeActions({
  variant,
}: HomeActionsProps) {
  await connection();

  const session = await auth();
  const signedIn = Boolean(session?.user?.id);

  return (
    <HomeActionLinks variant={variant} signedIn={signedIn} />
  );
}
