import { Suspense } from "react";
import { CallOrders } from "@/components/call-orders/call-orders";
export default function CallOrderPage() {
  return (
    <Suspense fallback={<p>Loading telephone orders…</p>}>
      <CallOrders portal="customer" />
    </Suspense>
  );
}
