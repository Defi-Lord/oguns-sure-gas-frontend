"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Phone, ShieldCheck } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api/client";
import { useCustomerClock } from "@/stores/customer-cart-store";
import { useAuthStore } from "@/stores/auth-store";
import s from "./customer.module.css";
type Status = {
  enabled: boolean;
  requiredForBenefits: boolean;
  verified: boolean;
  phone: string | null;
  phoneValid: boolean;
  challenge: { id: string; expiresAt: string } | null;
  resendAt: string | null;
};
export function CustomerPhoneVerification() {
  const auth = useAuthStore();
  if (!auth.hasHydrated)
    return <p role="status">Preparing phone verification…</p>;
  if (auth.user?.role !== "CUSTOMER" || auth.user.status !== "ACTIVE")
    return (
      <section className={s.empty}>
        <Phone />
        <h1>Verify your phone</h1>
        <Link className={s.primary} href="/shop/login?next=verify-phone">
          Sign in
        </Link>
      </section>
    );
  return (
    <Verification
      key={auth.user.id + ":" + auth.sessionVersion}
      owner={auth.user.id}
      version={auth.sessionVersion}
    />
  );
}
function Verification({ owner, version }: { owner: string; version: number }) {
  const now = useCustomerClock();
  const [code, setCode] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const lock = useRef(false),
    client = useQueryClient();
  const key = ["customer-phone", owner, version];
  const query = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) =>
      (
        await api.get<{ data: Status }>("/users/me/phone-verification", {
          signal,
        })
      ).data.data,
    retry: false,
    refetchInterval: 15000,
  });
  const same = () => {
    const a = useAuthStore.getState();
    return a.user?.id === owner && a.sessionVersion === version;
  };
  async function act(action: "start" | "check") {
    if (lock.current || !same()) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.post(
        `/users/me/phone-verification/${action}`,
        action === "start"
          ? {}
          : { requestId: query.data?.challenge?.id, code },
      );
      if (same()) {
        setCode("");
        setNotice(
          action === "start"
            ? "A code was sent to your saved phone number."
            : "Your phone is verified.",
        );
        await query.refetch();
        await client.invalidateQueries({
          queryKey: ["customer-rewards", owner],
        });
      }
    } catch (cause) {
      if (same()) {
        setError(getApiErrorMessage(cause));
        void query.refetch();
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const status = query.data,
    cooldown = status?.resendAt && Date.parse(status.resendAt) > now;
  return (
    <section className="mx-auto my-8 max-w-xl rounded-3xl border border-emerald-100 bg-white p-7">
      <ShieldCheck className="mb-5 text-emerald-700" size={32} />
      <h1 className="text-3xl font-bold">Your number. Verified.</h1>
      <p className="my-4 text-slate-600">
        Confirm your saved phone with a code sent by SMS. This helps protect
        first-order offers and referral rewards.
      </p>
      {query.isPending ? (
        <p role="status">Checking your phone…</p>
      ) : query.isError ? (
        <p className={s.error}>
          {getApiErrorMessage(query.error)}
          <button className={s.button} onClick={() => void query.refetch()}>
            Retry
          </button>
        </p>
      ) : (
        status && (
          <>
            {status.verified ? (
              <p className={s.successNote}>
                <Check size={20} />
                Your phone {status.phone} is verified.
              </p>
            ) : !status.enabled ? (
              <p className={s.successNote}>
                Phone verification is temporarily unavailable. You can still
                shop and use your existing credit.
              </p>
            ) : !status.phoneValid ? (
              <p>Save a valid phone number in your profile first.</p>
            ) : (
              <>
                <p className="my-4 font-semibold">
                  Send a code to {status.phone}
                </p>
                {status.challenge && (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      void act("check");
                    }}
                  >
                    <label className="my-4 flex flex-col gap-2 text-sm font-semibold">
                      SMS verification code
                      <input
                        autoComplete="one-time-code"
                        inputMode="numeric"
                        pattern="[0-9]{4,10}"
                        minLength={4}
                        maxLength={10}
                        required
                        disabled={busy}
                        value={code}
                        onChange={(e) =>
                          setCode(e.target.value.replace(/\D/g, ""))
                        }
                        className="rounded-xl border p-4 text-xl tracking-widest"
                      />
                    </label>
                    <button
                      className={s.primary}
                      disabled={busy || !/^\d{4,10}$/.test(code)}
                    >
                      {busy ? "Checking…" : "Verify phone"}
                    </button>
                    <p className="my-3 text-xs text-slate-500">
                      This code expires at{" "}
                      {new Date(status.challenge.expiresAt).toLocaleTimeString(
                        "en-NG",
                        { timeZone: "Africa/Lagos" },
                      )}{" "}
                      Lagos time. Never share the code with anyone.
                    </p>
                  </form>
                )}
                <button
                  className={s.button}
                  disabled={busy || Boolean(cooldown)}
                  onClick={() => void act("start")}
                >
                  {cooldown
                    ? "Wait before sending another code"
                    : status.challenge
                      ? "Resend code"
                      : "Send SMS code"}
                </button>
              </>
            )}
            {notice && (
              <p className={s.successNote} role="status">
                {notice}
              </p>
            )}
            {error && (
              <p className={s.error} role="alert">
                {error}
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/shop/profile" className={s.button}>
                Your profile
              </Link>
              <Link href="/shop/rewards" className={s.button}>
                Your rewards
              </Link>
            </div>
          </>
        )
      )}
    </section>
  );
}
export function CustomerPromotionPhoneNotice() {
  const auth = useAuthStore(),
    active =
      auth.hasHydrated &&
      auth.user?.role === "CUSTOMER" &&
      auth.user.status === "ACTIVE";
  const status = useQuery({
    queryKey: ["customer-phone", auth.user?.id, auth.sessionVersion],
    queryFn: async ({ signal }) =>
      (
        await api.get<{ data: Status }>("/users/me/phone-verification", {
          signal,
        })
      ).data.data,
    enabled: active,
    retry: false,
    staleTime: 30000,
  });
  if (
    !active ||
    status.isError ||
    !status.data?.requiredForBenefits ||
    status.data.verified
  )
    return null;
  return (
    <aside className={s.successNote}>
      Verify your phone before reserving your first order to qualify for
      eligible new-customer offers. Your existing credit remains usable.{" "}
      <Link href="/shop/verify-phone">Verify phone</Link>
    </aside>
  );
}

export function CustomerPhoneVerificationLink(){
 const auth=useAuthStore();
 const status=useQuery({queryKey:['customer-phone',auth.user?.id,auth.sessionVersion],enabled:auth.user?.role==='CUSTOMER',retry:false,queryFn:async()=>(await api.get<{data:Status}>('/users/me/phone-verification')).data.data});
 return status.data?.enabled?<Link className={s.button} href="/shop/verify-phone">Verify your phone</Link>:null;
}
