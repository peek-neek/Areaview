import { AffordabilityCityLinks } from "@/components/globals/landing/affordability-city-page";
import { ToolPage, toolMetadata } from "@/components/globals/landing/tool-page";
import { toolBySlug } from "@/components/globals/landing/tools";

const tool = toolBySlug("mortgage-affordability-calculator");

export const metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolPage tool={tool}>
      <AffordabilityCityLinks />
    </ToolPage>
  );
}
