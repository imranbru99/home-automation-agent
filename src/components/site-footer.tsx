import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <p className="font-semibold">Latchwell</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            A household desk for rooms, devices, and scenes. The coordinator writes target states only when house rules allow it. Nothing here talks to a lock, a lamp, or a thermostat on the network.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold">Product</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><Link href="/features">Coordinator and queue</Link></li>
            <li><Link href="/pricing">Plans</Link></li>
            <li><Link href="/blog">House notes</Link></li>
            <li><Link href="/contact">Contact</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">Legal and status</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><Link href="/privacy">Privacy</Link></li>
            <li><Link href="/terms">Terms</Link></li>
            <li><Link href="/forbidden">Access denied</Link></li>
            <li><Link href="/server-error">Desk error</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
