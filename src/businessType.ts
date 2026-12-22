/**
 * Business type choices for the "Create a business" form.
 * Presentation/validation only — the chosen or typed text is sent to the
 * existing create_business call exactly as before. No backend or database change.
 */
export const OTHER_BUSINESS_TYPE = "Other (type your own)";
export const MAX_BUSINESS_TYPE_LENGTH = 60;

export const businessTypes = [
  "Retail & shop",
  "Restaurant / food service",
  "Salon / barber",
  "Car sales / dealership",
  "Wholesale / distribution",
  "Trades & repair",
  "Construction / building",
  "Mining",
  "Professional services",
  "Freelancer / consultant",
  "Agriculture / farming",
  "Manufacturing",
  "Transport / logistics",
  OTHER_BUSINESS_TYPE,
];

/** Returns the business type to save, or an error message when it is missing or invalid. */
export function resolveBusinessType(selected: string, custom: string): { value: string; error: string } {
  if (selected !== OTHER_BUSINESS_TYPE) return { value: selected, error: "" };
  const typed = custom.replace(/\s+/g, " ").trim();
  if (!typed) return { value: "", error: "Type your business type to continue." };
  if (typed.length < 2) return { value: "", error: "Business type is too short." };
  if (typed.length > MAX_BUSINESS_TYPE_LENGTH) return { value: "", error: `Business type must be ${MAX_BUSINESS_TYPE_LENGTH} characters or fewer.` };
  if (!/[\p{L}\p{N}]/u.test(typed)) return { value: "", error: "Business type must include letters or numbers." };
  return { value: typed, error: "" };
}
