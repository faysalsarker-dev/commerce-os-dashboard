import pathao from "../assets/third-party-logos/logo_pathao_courier-BnSiT900.svg";
import steadfast from "../assets/third-party-logos/steadfast-courier-logo-png_seeklogo-688029.png";
import type { CourierProvider } from "@/types/data-types/courier-integration/courier-integration.types";

export const courier = {
  PATHAO: pathao,
  STEADFAST: steadfast,
} satisfies Record<CourierProvider, string>;

