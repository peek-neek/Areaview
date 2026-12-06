import { ClosingPlaceLinks } from "@/components/globals/landing/closing-place-page";
import { ToolPage, toolMetadata } from "@/components/globals/landing/tool-page";
import { toolBySlug } from "@/components/globals/landing/tools";

const tool = toolBySlug("closing-costs-calculator");

export const metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolPage tool={tool}>
      <ClosingPlaceLinks />
    </ToolPage>
  );
}
