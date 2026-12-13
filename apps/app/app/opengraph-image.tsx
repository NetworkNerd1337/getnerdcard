import { socialCard, size, contentType } from "@/components/social-card";

export const alt = "NerdCard. Log in or create your card.";
export { size, contentType };

export default function OpenGraphImage() {
  return socialCard();
}
