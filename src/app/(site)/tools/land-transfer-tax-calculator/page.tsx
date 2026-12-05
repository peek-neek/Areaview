import { LttPlaceLinks } from "@/components/globals/landing/ltt-place-page";
import { ToolPage, toolMetadata } from "@/components/globals/landing/tool-page";
import { toolBySlug } from "@/components/globals/landing/tools";

const tool = toolBySlug("land-transfer-tax-calculator");

export const metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolPage tool={tool}>
      <LttPlaceLinks />
    </ToolPage>
  );
}
