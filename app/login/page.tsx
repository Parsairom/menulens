import { sendMagicLink, verifyCode } from "./actions";

export default async function LoginPage(props: PageProps<"/login">) {
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : null;
  const sentTo = typeof searchParams.sent === "string" ? searchParams.sent : null;

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-16">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="font-display text-2xl text-mist">Log in</h1>
        <p className="text-sm text-mist-dim">
          {sentTo
            ? "Enter the 6-digit code from the email — or click the link in it."
            : "We'll email you a sign-in code — no password needed."}
        </p>
      </div>

      {sentTo ? (
        <form action={verifyCode} className="flex flex-col gap-3">
          <div className="rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-center text-sm text-accent">
            Sent to <strong>{sentTo}</strong>
          </div>
          <input type="hidden" name="email" value={sentTo} />
          <input
            type="text"
            name="token"
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            className="rounded-xl border border-white/10 bg-ink-raised px-4 py-3 text-center text-lg tracking-[0.3em] text-mist outline-none placeholder:text-mist-dim/60 focus:border-accent/50"
          />
          {error && <p className="text-sm text-amber">{error}</p>}
          <button
            type="submit"
            className="rounded-full bg-accent px-6 py-3 text-sm font-medium text-ink transition-transform hover:scale-[1.02]"
          >
            Verify code
          </button>
        </form>
      ) : (
        <form action={sendMagicLink} className="flex flex-col gap-3">
          <input
            type="email"
            name="email"
            required
            placeholder="you@example.com"
            className="rounded-xl border border-white/10 bg-ink-raised px-4 py-3 text-mist outline-none placeholder:text-mist-dim/60 focus:border-accent/50"
          />
          {error && <p className="text-sm text-amber">{error}</p>}
          <button
            type="submit"
            className="rounded-full bg-accent px-6 py-3 text-sm font-medium text-ink transition-transform hover:scale-[1.02]"
          >
            Send sign-in code
          </button>
        </form>
      )}
    </div>
  );
}
