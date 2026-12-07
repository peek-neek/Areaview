import { BareHeader } from "@/components/globals/dashboard/bare-header";

// Its own match, so a soft navigation from a report doesn't keep the
// report's Report | Chat switch in the header. No title, no walk / car
// switch (see BareHeader).
export default function CalculatorsNav() {
  return <BareHeader />;
}
