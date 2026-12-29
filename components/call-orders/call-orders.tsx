"use client";
import {CylinderPreferenceChoice,CylinderPreferenceNotice,type CylinderPreference} from '@/components/shared/cylinder-preference';
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  CreditCard,
  Loader2,
  Phone,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import {CustomerPromotionPhoneNotice} from '@/components/customer/customer-phone-verification';
import {customerBenefitDevice} from '@/lib/catalogue/benefit-device';
import { api, getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/stores/auth-store";
import {
  useShoppingBranch,
  CustomerBranchSettings,
} from "@/components/customer/customer-branch";
import { CheckoutCylinderPhoto } from "@/components/shared/cylinder-photo";
import { PushAlerts } from "@/components/notifications/push-alerts";
import { callOrderRoot, type CallPortal } from "./call-order-links";
import s from "./call-orders.module.css";
type Envelope<T> = { data: T };
type Address = {
  id: string;
  label: string;
  addressLine: string;
  area: string | null;
  city: string;
  state: string;
  phone: string | null;
  isDefault?: boolean;
};
type Line = { productId: string; quantity: number; colour?: string };
type Request = {
  id: string;
  reference: string;
  status: string;
  version: number;
  createdAt: string;
  expiresAt: string;
  checkoutId: string | null;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string | null;
  };
  branch: { id: string; name: string; phone: string | null; isActive: boolean };
  deliveryAddress: Address;
  draft: { items?: Line[]; notes?: string; cylinderPreference?:CylinderPreference };
};
type Product = {
  colourQuantities?:{colour:string;quantity:number}[];
  id: string;
  name: string;
  type: string;
  unit: string;
  pricePerUnit: number;
  colours: string[];
  quantity: number;
};
type Checkout = { cylinderPreference?:CylinderPreference|null;
  id: string;
  status: string;
  subtotal: number;
  discountAmount: number;
  deliveryDiscount: number;
  deliveryFee: number;
  platformFee: number;
  crossBranchFee: number;
  totalAmount: number;
  notes: string | null;
  expiresAt: string;
  orderId: string | null;
  cylinderPhotoRequired: boolean;
  hasCylinderPhoto: boolean;
  items: {
    id: string;
    quantity: number;
    colour: string | null;
    unitPrice: number;
    totalPrice: number;
    product: { name: string; type: string } | null;
  }[];
  payment: {
    id: string;
    status: string;
    reference: string;
    providerRef: string | null;
  } | null;
};
type Detail = {
  request: Request;
  checkout: Checkout | null;
  products: Product[];
};
type Listing = {
  requests: Request[];
  total: number;
  page: number;
  pageSize: number;
};
const money = (value: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(value);
const stamp = (value: string) =>
  new Date(value).toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  });
const label = (value: string) =>
  value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^./, (v) => v.toUpperCase());
function useCallOrdersAvailable() {
  return useQuery({
    queryKey: ["public-call-order-capability"],
    queryFn: async ({ signal }) =>
      (
        await api.get<Envelope<{ capabilities?: { callOrders?: boolean } }>>(
          "/health",
          { signal },
        )
      ).data.data.capabilities?.callOrders === true,
    staleTime: 30000,
    refetchInterval: 30000,
    retry: false,
  });
}
export function CallToOrderButton({floating=false}:{floating?:boolean}) {
  const available = useCallOrdersAvailable();
  if (!available.data) return null;
  if(floating)return <Link href="/shop/call-to-order" className={s.floatingCallButton} aria-label="Call to order" title="Call to order"><Phone size={25} aria-hidden="true"/><span className="sr-only">Call to order</span></Link>;
  return (
    <Link href="/shop/call-to-order" className={s.callButton}>
      <span>
        <Phone size={22} />
      </span>
      <span>
        <strong>Call to order</strong>
        <small>Talk to your branch. Review and pay here.</small>
      </span>
      <ArrowRight size={20} />
    </Link>
  );
}
export function CallOrders({ portal }: { portal: CallPortal }) {
  const available = useCallOrdersAvailable();
  const auth = useAuthStore();
  const params = useSearchParams();
  const request = params.get("request") ?? "";
  if (!auth.hasHydrated)
    return <p role="status">Preparing telephone orders…</p>;
  const allowed =
    auth.user?.status === "ACTIVE" &&
    (portal === "customer"
      ? auth.user.role === "CUSTOMER"
      : portal === "staff"
        ? auth.user.role === "STAFF"
        : ["SUPER_ADMIN", "BRANCH_MANAGER"].includes(auth.user.role));
  if (!allowed)
    return (
      <section className={s.panel}>
        <h1>Call to order</h1>
        <p>
          Sign in with your {portal === "customer" ? "customer" : portal}{" "}
          account to continue.
        </p>
        <Link
          className={s.primary}
          href={
            portal === "customer"
              ? "/shop/login?next=call-to-order"
              : portal === "staff"
                ? "/staff/login"
                : "/admin/login"
          }
        >
          Sign in <ArrowRight size={17} />
        </Link>
      </section>
    );
  if (!available.data)
    return (
      <section className={s.panel}>
        <h1>Call to order</h1>
        <p>
          {available.isPending
            ? "Checking telephone ordering availability…"
            : "Telephone orders are temporarily unavailable. You can still order through your bag."}
        </p>
        <Link
          className={s.primary}
          href={
            portal === "customer"
              ? "/shop"
              : portal === "staff"
                ? "/staff"
                : "/admin/dashboard"
          }
        >
          Back to your workspace
        </Link>
      </section>
    );
  if (request && !/^[a-f0-9-]{36}$/i.test(request))
    return <p className={s.error}>This request link is invalid.</p>;
  return (
    <Workspace
      key={`${auth.user!.id}:${auth.sessionVersion}:${portal}:${request}`}
      owner={auth.user!.id}
      sessionVersion={auth.sessionVersion}
      portal={portal}
      id={request}
    />
  );
}
function Workspace({
  owner,
  sessionVersion,
  portal,
  id,
}: {
  owner: string;
  sessionVersion: number;
  portal: CallPortal;
  id: string;
}) {
  const router = useRouter(),
    client = useQueryClient(),
    lock = useRef(false),
    customer = portal === "customer";
  const [page, setPage] = useState(1),
    [search, setSearch] = useState(""),
    [busy, setBusy] = useState(""),
    [error, setError] = useState("");
  const key = ["call-orders", owner, portal] as const;
  const list = useQuery({
    queryKey: [...key, "list", page, search],
    queryFn: async ({ signal }) =>
      (
        await api.get<Envelope<Listing>>("/call-orders", {
          signal,
          params: { page, ...(search.trim() ? { search: search.trim() } : {}) },
        })
      ).data.data,
    enabled: !id,
    retry: false,
    refetchInterval: 15000,
  });
  const detail = useQuery({
    queryKey: [...key, "detail", id],
    queryFn: async ({ signal }) =>
      (await api.get<Envelope<Detail>>(`/call-orders/${id}`, { signal })).data
        .data,
    enabled: !!id,
    retry: false,
    refetchInterval: 10000,
  });
  const same = () => {
    const a = useAuthStore.getState();
    return (
      a.user?.id === owner &&
      a.sessionVersion === sessionVersion &&
      a.user.status === "ACTIVE"
    );
  };
  async function task(action: string, run: () => Promise<void>) {
    if (lock.current || !same()) return;
    lock.current = true;
    setBusy(action);
    setError("");
    try {
      await run();
      if (same())
        await client.invalidateQueries({ queryKey: ["call-orders", owner] });
    } catch (cause) {
      if (same()) {
        setError(getApiErrorMessage(cause));
        void client.invalidateQueries({ queryKey: key });
      }
    } finally {
      lock.current = false;
      setBusy("");
    }
  }
  const item = detail.data?.request,
    checkout = detail.data?.checkout;
  async function mutate(action: "take" | "cancel" | "send") {
    if (!item) return;
    await task(action, async () => {
      await api.post(`/call-orders/${item.id}/${action}`, {
        version: item.version,
      });
    });
  }
  async function pay() {
    if (!checkout?.payment) return;
    await task("pay", async () => {
      const result = (
        await api.post<Envelope<{ authorizationUrl: string }>>(
          `/payments/paystack/${checkout.payment!.id}/initialize`,
          {},
        )
      ).data.data;
      const url = new URL(result.authorizationUrl);
      if (
        url.protocol !== "https:" ||
        !(
          url.hostname === "paystack.com" ||
          url.hostname.endsWith(".paystack.com")
        )
      )
        throw new Error(
          "The payment link could not be validated. Contact your branch.",
        );
      if (same()) window.location.assign(url.href);
    });
  }
  async function verify() {
    if (!checkout?.payment) return;
    await task("verify", async () => {
      await api.post(`/payments/paystack/${checkout.payment!.id}/verify`, {});
    });
  }
  const editable =
    item &&
    !item.checkoutId &&
    ["AWAITING_CALL", "TAKING_ORDER"].includes(item.status);
  const payable =
    customer &&
    checkout &&
    item?.status === "AWAITING_PAYMENT" &&
    checkout.status === "PENDING";
  const paid =
    checkout?.payment?.status === "PAID" || checkout?.status === "PAID";
  const cancellable =
    item &&
    ["AWAITING_CALL", "TAKING_ORDER", "AWAITING_PAYMENT", "EXPIRED"].includes(
      item.status,
    ) &&
    !paid;
  return (
    <div className={s.page}>
      <header className={s.heading}>
        <div>
          <small>
            {customer
              ? "YOUR BRANCH, ONE CALL AWAY"
              : "BRANCH TELEPHONE ORDERS"}
          </small>
          <h1>{customer ? "Call to order." : "Customer calls."}</h1>
          <p>
            {customer
              ? "Talk it through. Review your order. Pay securely."
              : "Match the reference, prepare the order, send it for payment."}
          </p>
        </div>
        <button
          className={s.button}
          disabled={!!busy || detail.isFetching || list.isFetching}
          onClick={() => void (id ? detail.refetch() : list.refetch())}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </header>
      {customer && <PushAlerts />}
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      {!id ? (
        <>
          {customer && (
            <StartRequest
              owner={owner}
              busy={!!busy}
              run={task}
              onCreated={(request) => {
                if (same())
                  router.push(`${callOrderRoot(portal)}?request=${request.id}`);
              }}
            />
          )}
          {!customer && (
            <label className={s.field}>
              Find a caller
              <input
                className={s.search}
                placeholder="Reference, customer name or phone"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </label>
          )}
          <section className={s.panel}>
            <h2>{customer ? "Your phone orders" : "Recent requests"}</h2>
            {list.isPending ? (
              <p role="status">Loading requests…</p>
            ) : list.isError ? (
              <p className={s.error}>{getApiErrorMessage(list.error)}</p>
            ) : !list.data?.requests.length ? (
              <div className={s.empty}>
                <Phone size={28} />
                <p>
                  {customer
                    ? "Your requests will appear here."
                    : "New customer call requests will appear here."}
                </p>
              </div>
            ) : (
              <div className={s.list}>
                {list.data.requests.map((r) => (
                  <Link
                    className={s.row}
                    key={r.id}
                    href={`${callOrderRoot(portal)}?request=${r.id}`}
                  >
                    <div>
                      <strong>{r.reference}</strong>
                      <small>
                        {customer
                          ? r.branch.name
                          : `${r.customer.firstName} ${r.customer.lastName} · ${r.customer.phone ?? "No account phone"}`}
                      </small>
                      <small>{stamp(r.createdAt)}</small>
                    </div>
                    <span className={s.tag}>
                      {label(r.status)}
                      <ArrowRight size={14} />
                    </span>
                  </Link>
                ))}
              </div>
            )}
            <div className={s.actions}>
              <button
                className={s.button}
                disabled={page === 1}
                onClick={() => setPage((v) => v - 1)}
              >
                Previous
              </button>
              <span className={s.back}>Page {page}</span>
              <button
                className={s.button}
                disabled={!list.data || page * 20 >= list.data.total}
                onClick={() => setPage((v) => v + 1)}
              >
                Next
              </button>
            </div>
          </section>
        </>
      ) : (
        <>
          <Link className={s.back} href={callOrderRoot(portal)}>
            <ArrowLeft size={17} />
            All telephone orders
          </Link>
          {detail.isPending ? (
            <p role="status">Loading your request…</p>
          ) : detail.isError ? (
            <p className={s.error} role="alert">
              {getApiErrorMessage(detail.error)}
            </p>
          ) : (
            item && (
              <>
                <div className={s.grid}>
                  <section className={`${s.panel} ${s.hero}`}>
                    <span className={s.tag}>
                      <Clock3 size={13} />
                      {label(item.status)}
                    </span>
                    <p className={s.eyebrow}>YOUR CALL REFERENCE</p>
                    <div className={s.reference}>{item.reference}</div>
                    <h2>{item.branch.name}</h2>
                    {customer ? (
                      <>
                        <p>
                          Tell the attendant this reference so they can find
                          your account. Starting a call opens your phone
                          dialler; normal call charges apply.
                        </p>
                        {["AWAITING_CALL", "TAKING_ORDER"].includes(
                          item.status,
                        ) &&
                          item.branch.phone && (
                            <a
                              className={s.primary}
                              href={`tel:${item.branch.phone.replace(/[^+0-9]/g, "")}`}
                            >
                              <Phone size={18} />
                              Call branch · {item.branch.phone}
                            </a>
                          )}
                        <p>
                          Your request stays “Awaiting call” until the branch
                          team starts taking your order.
                        </p>
                      </>
                    ) : (
                      <>
                        <h2>
                          {item.customer.firstName} {item.customer.lastName}
                        </h2>
                        <span className={s.phone}>
                          {item.customer.phone ?? "No account phone"}
                        </span>
                        <p>
                          Ask the caller for their reference. The phone number
                          is a useful clue; the reference identifies this
                          account-linked request.
                        </p>
                        {item.status === "AWAITING_CALL" && (
                          <button
                            className={s.primary}
                            disabled={!!busy}
                            onClick={() => void mutate("take")}
                          >
                            <Phone size={17} />
                            Start taking order
                          </button>
                        )}
                      </>
                    )}
                    <div className={s.address}>
                      <strong>
                        Delivery address · {item.deliveryAddress.label}
                      </strong>
                      <br />
                      {item.deliveryAddress.addressLine},{" "}
                      {item.deliveryAddress.area &&
                        `${item.deliveryAddress.area}, `}
                      {item.deliveryAddress.city}, {item.deliveryAddress.state}
                      <br />
                      {item.deliveryAddress.phone}
                    </div>
                    <p>
                      {checkout
                        ? `Reservation ends ${stamp(checkout.expiresAt)}.`
                        : `Call request valid until ${stamp(item.expiresAt)}.`}
                    </p>
                    {cancellable && (
                      <button
                        className={s.button}
                        disabled={!!busy}
                        onClick={() => {
                          if (
                            window.confirm(
                              "Cancel this unpaid telephone request? Any eligible stock reservation will be released.",
                            )
                          )
                            void mutate("cancel");
                        }}
                      >
                        Cancel request
                      </button>
                    )}
                  </section>
                  <section className={s.panel}>
                    {checkout ? (
                      <>
                        <span className={s.eyebrow}>REVIEW YOUR ORDER</span>
                        <h2>
                          {paid ? "Payment confirmed" : "Your products & total"}
                        </h2>
                        {checkout.items.map((line) => (
                          <div className={s.item} key={line.id}>
                            <div>
                              <strong>{line.product?.name ?? "Product"}</strong>
                              <small>
                                {line.quantity}{" "}
                                {line.product?.type === "GAS"
                                  ? "kg"
                                  : "unit(s)"}
                                {line.colour ? ` · ${line.colour}` : ""} ×{" "}
                                {money(line.unitPrice)}
                              </small>
                            </div>
                            <strong>{money(line.totalPrice)}</strong>
                          </div>
                        ))}
                        {checkout.items.some(
                          (line) => line.product?.type === "GAS",
                        ) &&
                          customer && (
                            <CheckoutCylinderPhoto
                              checkoutId={checkout.id}
                              required={checkout.cylinderPhotoRequired}
                              saved={checkout.hasCylinderPhoto}
                              editable={Boolean(payable && !busy)}
                              onSaved={() => detail.refetch()}
                            />
                          )}
                        <div className={s.item}>
                          <span>Products</span>
                          <span>{money(checkout.subtotal)}</span>
                        </div>
                        {checkout.discountAmount > 0 && (
                          <div className={s.item}>
                            <span>Discount</span>
                            <span>−{money(checkout.discountAmount)}</span>
                          </div>
                        )}
                        <div className={s.item}>
                          <span>
                            Delivery
                            {checkout.deliveryDiscount > 0
                              ? " · First order offer"
                              : ""}
                          </span>
                          <span>{money(checkout.deliveryFee)}</span>
                        </div>
                        <div className={s.item}>
                          <span>Service fee</span>
                          <span>{money(checkout.platformFee)}</span>
                        </div>
                        {checkout.crossBranchFee > 0 && (
                          <div className={s.item}>
                            <span>Cross-branch fee</span>
                            <span>{money(checkout.crossBranchFee)}</span>
                          </div>
                        )}
                        <div className={s.total}>
                          <span>Total</span>
                          <span>{money(checkout.totalAmount)}</span>
                        </div>
                        <CylinderPreferenceNotice value={checkout.cylinderPreference} hasGas={checkout.items.some(i=>i.product?.type==='GAS')}/>{checkout.notes && <p>{checkout.notes}</p>}
                        {paid ? (
                          <>
                            <p className={s.notice}>
                              <Check size={17} />
                              Payment confirmed. Your branch can now prepare
                              delivery.
                            </p>
                            {customer && checkout.orderId && (
                              <Link
                                className={s.primary}
                                href={`/shop/orders?order=${checkout.orderId}`}
                              >
                                Track your order <ArrowRight size={17} />
                              </Link>
                            )}
                          </>
                        ) : customer ? (
                          <>
                            <p>
                              <ShieldCheck size={15} />
                              Check the items and delivery address before
                              paying. Stock is reserved for a limited time.
                            </p>
                            {payable && (
                              <button
                                className={s.primary}
                                disabled={
                                  !!busy ||
                                  (checkout.cylinderPhotoRequired &&
                                    !checkout.hasCylinderPhoto)
                                }
                                onClick={() => void pay()}
                              >
                                {busy === "pay" ? (
                                  <Loader2 className={s.spin} size={17} />
                                ) : (
                                  <CreditCard size={17} />
                                )}
                                Pay {money(checkout.totalAmount)}
                              </button>
                            )}
                            {checkout.cylinderPhotoRequired &&
                              !checkout.hasCylinderPhoto &&
                              payable && (
                                <p>
                                  Attach your cylinder photo above to continue.
                                </p>
                              )}
                            {[
                              "AWAITING_PAYMENT",
                              "PROCESSING_PAYMENT",
                            ].includes(item.status) &&
                              checkout.payment?.providerRef && (
                                <button
                                  className={s.button}
                                  disabled={!!busy}
                                  onClick={() => void verify()}
                                >
                                  Check payment status
                                </button>
                              )}
                            {["EXPIRED", "FAILED", "CANCELLED"].includes(
                              item.status,
                            ) && (
                              <p className={s.notice}>
                                This payment request is no longer payable. Start
                                a new call request after the reservation has
                                been released.
                              </p>
                            )}
                          </>
                        ) : (
                          <p className={s.notice}>
                            Sent to the customer. Delivery enters the order
                            queue only after verified payment.
                          </p>
                        )}
                      </>
                    ) : customer ? (
                      <>
                        <Phone size={34} />
                        <h2>
                          {item.status === "CANCELLED" ||
                          item.status === "EXPIRED"
                            ? "Request closed"
                            : "We’ll send your order here."}
                        </h2>
                        <p>
                          {item.status === "CANCELLED" ||
                          item.status === "EXPIRED"
                            ? "Return to your phone orders to start a new request."
                            : "Call your branch and give your reference. Once the team sends your order, review it here and pay. This page refreshes automatically."}
                        </p>
                      </>
                    ) : editable ? (
                      <DraftEditor
                        key={`${item.id}:${item.version}`}
                        item={item}
                        products={detail.data!.products}
                        busy={!!busy}
                        run={task}
                        onSend={() => mutate("send")}
                      />
                    ) : (
                      <p>This request is closed.</p>
                    )}
                  </section>
                </div>
              </>
            )
          )}
        </>
      )}
    </div>
  );
}
function StartRequest({
  owner,
  busy,
  run,
  onCreated,
}: {
  owner: string;
  busy: boolean;
  run: (action: string, fn: () => Promise<void>) => Promise<void>;
  onCreated: (r: Request) => void;
}) {
  const { branch, loading } = useShoppingBranch();
  const [addressId, setAddress] = useState("");
  const addresses = useQuery({
    queryKey: ["call-addresses", owner],
    queryFn: async ({ signal }) =>
      (
        await api.get<Envelope<{ addresses: Address[] }>>(
          "/users/me/addresses",
          { signal },
        )
      ).data.data.addresses,
    retry: false,
  });
  const chosen =
    addresses.data?.find((a) => a.id === addressId) ??
    addresses.data?.find((a) => a.isDefault) ??
    addresses.data?.[0];
  return (
    <section className={`${s.panel} ${s.hero}`}>
      <span className={s.heroIcon}>
        <Phone size={31} />
      </span>
      <h2>A familiar voice. An easier order.</h2><CustomerPromotionPhoneNotice/>
      <p>
        Choose your delivery address, then we’ll create a reference for your
        branch. Call them, explain what you need, and your payment request will
        come straight back here.
      </p>
      <div className={s.steps}>
        <span>01 · Get your reference</span>
        <span>02 · Call your branch</span>
        <span>03 · Review & pay</span>
      </div>
      {!branch ? (
        <>
          {loading ? (
            <p>Loading your branch…</p>
          ) : (
            <CustomerBranchSettings initial />
          )}
        </>
      ) : (
        <>
          <strong>{branch.name}</strong>
          <p>
            {branch.phone ?? "No telephone number available at this branch."}
          </p>
          <label className={s.field}>
            Deliver to
            <select
              disabled={busy || !addresses.isSuccess}
              value={chosen?.id ?? ""}
              onChange={(e) => setAddress(e.target.value)}
            >
              {!addresses.data?.length && (
                <option value="">Choose a saved address</option>
              )}
              {addresses.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label} · {a.addressLine}, {a.city}
                </option>
              ))}
            </select>
          </label>
          {addresses.isError && (
            <p className={s.error}>
              {getApiErrorMessage(addresses.error)}
              <button
                className={s.button}
                onClick={() => void addresses.refetch()}
              >
                Retry addresses
              </button>
            </p>
          )}
          <Link href="/shop/profile#addresses" className={s.back}>
            Manage delivery addresses <ArrowRight size={15} />
          </Link>
          <div className={s.actions}>
            <button
              className={s.primary}
              disabled={
                busy || !chosen || !branch.phone || !addresses.isSuccess
              }
              onClick={() =>
                void run("start", async () => {
                  const result = (
                    await api.post<Envelope<{ request: Request }>>(
                      "/call-orders",
                      { deviceToken:await customerBenefitDevice(), branchId: branch.id, deliveryAddressId: chosen!.id },
                    )
                  ).data.data;
                  onCreated(result.request);
                })
              }
            >
              <Phone size={18} />
              Get my call reference
            </button>
          </div>
        </>
      )}
    </section>
  );
}
function DraftEditor({
  item,
  products,
  busy,
  run,
  onSend,
}: {
  item: Request;
  products: Product[];
  busy: boolean;
  run: (name: string, fn: () => Promise<void>) => Promise<void>;
  onSend: () => Promise<void>;
}) {
  const [lines, setLines] = useState<Line[]>(
    () => item.draft.items ?? [{ productId: "", quantity: 1 }],
  );
  const [notes, setNotes] = useState(item.draft.notes ?? "");
  const [cylinderPreference,setCylinderPreference]=useState<CylinderPreference|''>(item.draft.cylinderPreference??'');
  const hasGas=lines.some(line=>products.find(p=>p.id===line.productId)?.type==='GAS');
  const dirty =
    JSON.stringify({ items: lines, notes, cylinderPreference:hasGas?cylinderPreference:'' }) !==
    JSON.stringify({
      items: item.draft.items ?? [],
      notes: item.draft.notes ?? "",
      cylinderPreference:hasGas?(item.draft.cylinderPreference??''):'',
    });
  const valid =
    (!hasGas||Boolean(cylinderPreference)) &&
    lines.length > 0 &&
    lines.every((line) => {
      const p = products.find((p) => p.id === line.productId);
      return (
        p &&
        Number.isFinite(line.quantity) &&
        line.quantity > 0 &&
        line.quantity <= p.quantity &&
        (p.type !== "GAS" || line.quantity >= 3) &&
        (p.type === "GAS" || Number.isInteger(line.quantity)) &&
        (!p.colours.length||line.quantity<=(p.colourQuantities?.find(c=>c.colour===line.colour)?.quantity??0)) &&
        (!p.colours.length || p.colours.includes(line.colour ?? ""))
      );
    }) &&
    new Set(lines.map((l) => l.productId)).size === lines.length;
  function update(index: number, patch: Partial<Line>) {
    setLines((current) =>
      current.map((line, i) => (i === index ? { ...line, ...patch } : line)),
    );
  }
  return (
    <>
      <span className={s.eyebrow}>PREPARE THE CUSTOMER’S ORDER</span>
      <h2>Products for this call</h2>
      <p>
        Confirm the delivery address and selections with the caller. Prices,
        fees and available stock are checked by the server when you send.
      </p>
      {lines.map((line, i) => {
        const product = products.find((p) => p.id === line.productId);
        return (
          <div className={s.itemForm} key={i}>
            <label className={s.field}>
              Product
              <select
                disabled={busy}
                value={line.productId}
                onChange={(e) => {
                  const p = products.find((p) => p.id === e.target.value);
                  update(i, {
                    productId: e.target.value,
                    quantity: p?.type === "GAS" ? 3 : 1,
                    colour: p?.colours.find(c=>(p.colourQuantities?.find(q=>q.colour===c)?.quantity??0)>0) ?? "",
                  });
                }}
              >
                <option value="">Choose product</option>
                {products.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={
                      p.quantity <= 0 ||
                      lines.some((l, n) => n !== i && l.productId === p.id)
                    }
                  >
                    {p.name} · {money(p.pricePerUnit)} / {p.unit}
                    {p.quantity <= 0 ? " · Out of stock" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className={s.field}>
              {product?.type === "GAS" ? "Kg (min 3)" : "Quantity"}
              <input
                disabled={busy}
                type="number"
                min={product?.type === "GAS" ? 3 : 1}
                step={product?.type === "GAS" ? 0.001 : 1}
                value={Number.isNaN(line.quantity) ? "" : line.quantity}
                onChange={(e) =>
                  update(i, { quantity: e.target.valueAsNumber })
                }
              />
            </label>
            {!!product?.colours.length && (
              <label className={s.field}>
                Colour
                <select
                  disabled={busy}
                  value={line.colour ?? ""}
                  onChange={(e) => update(i, { colour: e.target.value })}
                >
                  <option value="">Choose colour</option>
                  {product.colours.map((c) => (
                    <option key={c} disabled={(product.colourQuantities?.find(q=>q.colour===c)?.quantity??0)<=0}>{c} · {product.colourQuantities?.find(q=>q.colour===c)?.quantity??0} available</option>
                  ))}
                </select>
              </label>
            )}
            {product && (
              <small>
                {product.quantity} {product.unit} available ·{" "}
                {Number.isFinite(line.quantity)
                  ? money(product.pricePerUnit * line.quantity)
                  : "—"}
              </small>
            )}
            <button
              className={s.button}
              disabled={busy || lines.length === 1}
              onClick={() => setLines((v) => v.filter((_, n) => n !== i))}
            >
              <X size={14} />
              Remove
            </button>
          </div>
        );
      })}
      <div className={s.actions}>
        <button
          className={s.button}
          disabled={busy || lines.length >= 50}
          onClick={() =>
            setLines((v) => [...v, { productId: "", quantity: 1 }])
          }
        >
          <Plus size={16} />
          Add product
        </button>
      </div>
      {hasGas&&<CylinderPreferenceChoice value={cylinderPreference} onChange={setCylinderPreference} disabled={busy}/>}
      <label className={s.field}>
        Order notes
        <textarea
          value={notes}
          disabled={busy}
          maxLength={1000}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
      {!valid && (
        <p>
          Choose available products and valid quantities. Gas refills start at 3
          kg; select a colour when offered.
        </p>
      )}
      <div className={s.actions}>
        <button
          className={s.button}
          disabled={busy || !valid || !dirty}
          onClick={() =>
            void run("save", async () => {
              await api.put(`/call-orders/${item.id}/draft`, {
                version: item.version,
                items: lines,
                ...(hasGas&&cylinderPreference?{cylinderPreference}:{}),
                notes,
              });
            })
          }
        >
          Save selections
        </button>
        <button
          className={s.primary}
          disabled={busy || !valid || dirty || !item.draft.items?.length}
          onClick={() => void onSend()}
        >
          <Send size={17} />
          Send to customer
        </button>
      </div>
      <p>
        Save changes before sending. Sending reserves stock for 30 minutes and
        notifies the customer. Rewards credit is not spent by staff.
      </p>
    </>
  );
}
export function CallOrderReadyNotice({ owner }: { owner: string }) {
  const available = useCallOrdersAvailable();
  const [dismissed, setDismissed] = useState("");
  const list = useQuery({
    queryKey: ["call-orders", owner, "ready-notice"],
    queryFn: async ({ signal }) =>
      (
        await api.get<Envelope<Listing>>("/call-orders", {
          signal,
          params: { page: 1 },
        })
      ).data.data,
    enabled: available.data === true,
    refetchInterval: 15000,
    retry: false,
  });
  const item = list.data?.requests.find((r) => r.status === "AWAITING_PAYMENT");
  if (!item || list.isError || dismissed === `${item.id}:${item.version}`)
    return null;
  return (
    <aside
      className={s.toast}
      role="status"
      aria-label="Your telephone order is ready"
    >
      <Phone size={22} />
      <Link href={`/shop/call-to-order?request=${item.id}`}>
        <strong>Your phone order is ready</strong>
        <small>{item.reference} · Tap to review and pay securely.</small>
      </Link>
      <button
        aria-label="Dismiss order ready notice"
        onClick={() => setDismissed(`${item.id}:${item.version}`)}
      >
        <X size={17} />
      </button>
    </aside>
  );
}
