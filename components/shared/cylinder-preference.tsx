export type CylinderPreference = "OWN_CYLINDER" | "SWAP_CYLINDER";
export const cylinderOptions = [
  {
    value: "OWN_CYLINDER" as const,
    title: "Refill my cylinder",
    description: "Collect, refill and return my own cylinder.",
  },
  {
    value: "SWAP_CYLINDER" as const,
    title: "Request a filled swap cylinder",
    description:
      "Bring a filled company cylinder and collect mine. I use the company cylinder until the gas runs out; the branch confirms the return arrangement and availability.",
  },
];
export function CylinderPreferenceChoice({
  value,
  onChange,
  disabled = false,
}: {
  value: CylinderPreference | "";
  onChange: (value: CylinderPreference) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset className="my-5 rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-4">
      <legend className="px-2 text-lg font-bold text-emerald-950">
        Which cylinder would you like to use?
      </legend>
      <p className="mb-3 text-sm text-emerald-950">
        Choose one for this order.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {cylinderOptions.map((option) => (
          <button
            type="button"
            key={option.value}
            aria-pressed={value === option.value}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`rounded-xl border-2 p-4 text-left disabled:opacity-50 ${value === option.value ? "border-emerald-800 bg-emerald-800 text-white" : "border-emerald-200 bg-white text-emerald-950"}`}
          >
            <strong className="block">
              {value === option.value ? "✓ " : ""}
              {option.title}
            </strong>
            <span className="mt-2 block text-sm">{option.description}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
export function CylinderPreferenceNotice({
  value,
  hasGas = false,
}: {
  value?: CylinderPreference | null;
  hasGas?: boolean;
}) {
  if (!value && !hasGas) return null;
  const swap = value === "SWAP_CYLINDER";
  return (
    <div
      role="note"
      className={`my-3 rounded-xl border-2 p-4 ${swap ? "border-amber-600 bg-amber-50 text-amber-950" : "border-emerald-700 bg-emerald-50 text-emerald-950"}`}
    >
      <strong className="block text-base">
        {swap
          ? "SWAP CYLINDER REQUESTED"
          : value === "OWN_CYLINDER"
            ? "CUSTOMER’S OWN CYLINDER"
            : "CYLINDER OPTION — CONFIRM WITH CUSTOMER"}
      </strong>
      <p className="mt-1 text-sm">
        {swap
          ? "Bring a filled company cylinder and collect the customer’s cylinder. Confirm availability and the return arrangement when the gas runs out."
          : value === "OWN_CYLINDER"
            ? "Collect, refill and return the customer’s own cylinder."
            : "This earlier order has no saved cylinder choice. Confirm before preparing or collecting a cylinder."}
      </p>
    </div>
  );
}
