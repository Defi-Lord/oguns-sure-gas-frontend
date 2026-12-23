import Link from "next/link";
import { Phone } from "lucide-react";
import { callOrderNotificationHref, type CallPortal } from "./call-order-links";
export function CallOrderNotificationLink({
  data,
  portal,
}: {
  data: unknown;
  portal: CallPortal;
}) {
  const href = callOrderNotificationHref(data, portal);
  return href ? (
    <Link
      className="mt-3 inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800"
      href={href}
    >
      <Phone size={14} />
      Open telephone order
    </Link>
  ) : null;
}
