import { socialCard, size, contentType } from "@/components/social-card";

export const alt = "NerdCard. Your network, on one card.";
export { size, contentType };

export default function OpenGraphImage() {
  return socialCard();
}
