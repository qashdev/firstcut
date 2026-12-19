import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-6 py-20">
      <h1 className="text-xl font-semibold">We couldn&apos;t find that page</h1>
      <p className="mt-2 text-sm text-muted">
        The role may have been deleted (roles are removed after 7 days), the share link may have been turned off, or it
        belongs to another browser. Each browser has its own private workspace.
      </p>
      <Link href="/" className="btn btn-primary mt-6">
        Go to the start page
      </Link>
    </div>
  );
}
