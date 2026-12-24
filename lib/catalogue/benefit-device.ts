import { api } from "@/lib/api/client";
const key = "mysuregas-benefit-device-v1";
export async function customerBenefitDevice() {
  try {
    const existing = localStorage.getItem(key);
    if (existing && /^[-_a-z0-9]{32}\.[a-f0-9]{64}$/i.test(existing))
      return existing;
    const token = (
      await api.post<{ data: { token: string } }>(
        "/customer-rewards/device",
        {},
      )
    ).data.data.token;
    if (/^[-_a-z0-9]{32}\.[a-f0-9]{64}$/i.test(token)) {
      localStorage.setItem(key, token);
      return token;
    }
  } catch {
    /* A browser signal must not block an ordinary paid purchase. */
  }
  return undefined;
}
