import { Body, Button, Container, Head, Heading, Html, Text } from "@react-email/components";
import { render } from "@react-email/render";
import type { AlertKind } from "@hourglass/core";

export type EmailAlertKind = AlertKind | "expired_running";

export type ExpiryAlertProps = {
  kind: EmailAlertKind;
  adCount?: number;
  assetName: string;
  creatorName: string;
  endDate: string;
  daysLeft: number;
  dashboardUrl: string;
};

export const NOT_LEGAL_ADVICE = "Not legal advice. Always check the original contract.";

export function expirySubject(kind: EmailAlertKind, assetName: string, daysLeft: number): string {
  if (kind === "expired_running") return `Expired and still running: ${assetName}`;
  if (kind === "expired") return `Usage rights for ${assetName} have expired`;
  return `Usage rights for ${assetName} expire in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`;
}

function headline(p: ExpiryAlertProps): string {
  if (p.kind === "expired_running") {
    const n = p.adCount ?? 0;
    return `Rights for ${p.assetName} by ${p.creatorName} expired on ${p.endDate}, but ${n} active ${n === 1 ? "ad uses" : "ads use"} this asset. Pause the ${n === 1 ? "ad" : "ads"} or renew the rights.`;
  }
  return p.kind === "expired"
    ? `Rights for ${p.assetName} by ${p.creatorName} expired on ${p.endDate}.`
    : `Rights for ${p.assetName} by ${p.creatorName} end on ${p.endDate}.`;
}

export function ExpiryAlertEmail(p: ExpiryAlertProps) {
  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: "sans-serif" }}>
        <Container>
          <Heading as="h2">{expirySubject(p.kind, p.assetName, p.daysLeft)}</Heading>
          <Text>{headline(p)}</Text>
          <Button href={p.dashboardUrl}>Open dashboard</Button>
          <Text style={{ color: "#666", fontSize: 12 }}>{NOT_LEGAL_ADVICE}</Text>
        </Container>
      </Body>
    </Html>
  );
}

export async function renderExpiryEmail(p: ExpiryAlertProps): Promise<{ subject: string; html: string; text: string }> {
  const el = <ExpiryAlertEmail {...p} />;
  const [html, text] = await Promise.all([render(el), render(el, { plainText: true })]);
  return { subject: expirySubject(p.kind, p.assetName, p.daysLeft), html, text };
}
