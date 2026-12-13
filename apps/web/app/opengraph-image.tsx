import { socialCard, size, contentType } from "@/components/social-card";

export const alt = "NerdCard, a free digital business card from NetworkNerd. Connect. Share. Network.";
export { size, contentType };

export default function OpenGraphImage() {
  return socialCard();
}
