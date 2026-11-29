import {
  AudiencePage,
  audienceMetadata,
} from "@/components/globals/landing/audience-page";
import { AUDIENCES } from "@/components/globals/landing/audiences";

const audience = AUDIENCES["listing-agents"];

export const metadata = audienceMetadata(audience);

export default function Page() {
  return <AudiencePage audience={audience} />;
}
