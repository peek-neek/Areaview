import { PropertyTaxCityLinks } from "@/components/globals/landing/property-tax-city-page";
import { ToolPage, toolMetadata } from "@/components/globals/landing/tool-page";
import { toolBySlug } from "@/components/globals/landing/tools";

const tool = toolBySlug("property-tax-calculator");

export const metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolPage tool={tool}>
      <PropertyTaxCityLinks />
    </ToolPage>
  );
}
