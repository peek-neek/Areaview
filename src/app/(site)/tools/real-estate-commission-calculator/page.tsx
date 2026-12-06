import { CommissionPlaceLinks } from "@/components/globals/landing/commission-place-page";
import { ToolPage, toolMetadata } from "@/components/globals/landing/tool-page";
import { toolBySlug } from "@/components/globals/landing/tools";

const tool = toolBySlug("real-estate-commission-calculator");

export const metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolPage tool={tool}>
      <CommissionPlaceLinks />
    </ToolPage>
  );
}
