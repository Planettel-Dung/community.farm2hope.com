import { getAuthSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { SitePageLayout } from "@/components/layout/site-page-layout";

export const dynamic = "force-dynamic";

type LoginPageProps = {
  searchParams: Promise<{ error?: string; signedOut?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [{ error, signedOut }, session] = await Promise.all([
    searchParams,
    getAuthSession(),
  ]);
  if (session) redirect("/my-account");

  return (
    <SitePageLayout contentClassName="site-page__content--narrow">
      <div className="rounded-xl border bg-card p-8 shadow-sm">
        <h1 className="text-2xl font-semibold">Sign in</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in with your WordPress account.
        </p>

        {error === "setup" && (
          <p role="alert" className="mt-5 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            Sign-in is not configured. Please contact the administrator.
          </p>
        )}
        {error === "signin" && (
          <p role="alert" className="mt-5 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            The username or password is incorrect, or WordPress is temporarily unavailable.
            Please try again.
          </p>
        )}
        {signedOut && (
          <p role="status" className="mt-5 rounded-md bg-muted p-3 text-sm">
            You have signed out.
          </p>
        )}

        <form
            action="/api/auth/password-login"
            method="post"
            className="mt-6 space-y-4"
          >
            <div className="space-y-2">
              <label htmlFor="username" className="text-sm font-medium">
                Username or email
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                maxLength={100}
                className="h-11 w-full rounded-md border bg-background px-3 text-sm"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={1024}
                className="h-11 w-full rounded-md border bg-background px-3 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Sign in
            </button>
          </form>
      </div>
    </SitePageLayout>
  );
}
