import { RentCityLinks } from "@/components/globals/landing/rent-city-page";
import { ToolPage, toolMetadata } from "@/components/globals/landing/tool-page";
import { toolBySlug } from "@/components/globals/landing/tools";

const tool = toolBySlug("rental-property-calculator");

export const metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolPage tool={tool}>
      <RentCityLinks />
    </ToolPage>
  );
}
