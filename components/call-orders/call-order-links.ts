export type CallPortal = "customer" | "staff" | "admin";
export const callOrderRoot = (portal: CallPortal) =>
  portal === "customer"
    ? "/shop/call-to-order"
    : portal === "staff"
      ? "/staff/call-orders"
      : "/admin/call-orders";
export function callOrderNotificationHref(data: unknown, portal: CallPortal) {
  const record =
    data && typeof data === "object" && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : null;
  return typeof record?.event === "string" &&
    record.event.startsWith("CALL_ORDER_") &&
    typeof record.callOrderId === "string" &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
      record.callOrderId,
    )
    ? `${callOrderRoot(portal)}?request=${encodeURIComponent(record.callOrderId)}`
    : null;
}
