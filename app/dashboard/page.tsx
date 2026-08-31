import { redirect } from "next/navigation";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { signOut } from "./actions";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const restaurants = await prisma.restaurant.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { menus: { orderBy: { createdAt: "desc" }, take: 1 } },
  });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-16">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-mist">Your restaurants</h1>
          <p className="text-sm text-mist-dim">{user.email}</p>
        </div>
        <form action={signOut}>
          <button className="text-sm text-mist-dim hover:text-mist">Sign out</button>
        </form>
      </div>

      <Link
        href="/new"
        className="w-fit rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-ink transition-transform hover:scale-[1.02]"
      >
        + Digitize a new menu
      </Link>

      {restaurants.length === 0 ? (
        <p className="text-mist-dim">No menus yet — digitize your first one above.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {restaurants.map((r) => {
            const menu = r.menus[0];
            return (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-ink-raised p-4"
              >
                <div>
                  <p className="font-medium text-mist">{r.name}</p>
                  <p className="text-xs text-mist-dim">
                    {menu?.status === "PUBLISHED" ? "Published" : "Draft"} · {menu?.viewCount ?? 0} views ·{" "}
                    {menu?.qrScanCount ?? 0} QR scans
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/edit/${r.editToken}`}
                    className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-mist hover:border-accent/50"
                  >
                    Edit
                  </Link>
                  {menu?.status === "PUBLISHED" && (
                    <Link
                      href={`/m/${r.slug}`}
                      target="_blank"
                      className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-mist hover:border-accent/50"
                    >
                      View
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
