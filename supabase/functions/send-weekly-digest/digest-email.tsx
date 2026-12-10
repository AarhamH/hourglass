import { Body, Button, Container, Head, Heading, Html, Section, Text } from "@react-email/components";
import { render } from "@react-email/render";

export type DigestItem = {
  termId: string;
  assetId: string;
  assetName: string;
  creatorName: string;
  endDate: string | null;
  activeAdCount: number;
};

export type DigestEmailProps = {
  orgName: string;
  expiredRunning: DigestItem[];
  expiringSoon: DigestItem[];
  expired: DigestItem[];
  dashboardUrl: string;
};

const NOT_LEGAL_ADVICE = "Not legal advice. Always check the original contract.";

export function digestSubject(p: Pick<DigestEmailProps, "expiredRunning" | "expiringSoon" | "expired">): string {
  return `Hourglass weekly: ${p.expiredRunning.length + p.expiringSoon.length + p.expired.length} need attention`;
}

function line(i: DigestItem, running: boolean): string {
  const base = `${i.assetName} by ${i.creatorName} (${i.endDate ?? "no end date"})`;
  if (!running) return base;
  return `${base}, ${i.activeAdCount} active ${i.activeAdCount === 1 ? "ad" : "ads"}`;
}

function DigestSection({ title, items, running }: { title: string; items: DigestItem[]; running?: boolean }) {
  if (items.length === 0) return null;
  return (
    <Section>
      <Heading as="h3">{title}</Heading>
      {items.map((i) => (
        <Text key={i.termId} style={{ margin: "4px 0" }}>
          {line(i, running === true)}
        </Text>
      ))}
    </Section>
  );
}

export function DigestEmail(p: DigestEmailProps) {
  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: "sans-serif" }}>
        <Container>
          <Heading as="h2">{digestSubject(p)}</Heading>
          <Text>Weekly usage rights summary for {p.orgName}.</Text>
          <DigestSection title="Expired and still running" items={p.expiredRunning} running />
          <DigestSection title="Expiring in the next 14 days" items={p.expiringSoon} />
          <DigestSection title="Expired" items={p.expired} />
          <Button href={p.dashboardUrl}>Open dashboard</Button>
          <Text style={{ color: "#666", fontSize: 12 }}>{NOT_LEGAL_ADVICE}</Text>
        </Container>
      </Body>
    </Html>
  );
}

export async function renderDigestEmail(p: DigestEmailProps): Promise<{ subject: string; html: string; text: string }> {
  const el = <DigestEmail {...p} />;
  const [html, text] = await Promise.all([render(el), render(el, { plainText: true })]);
  return { subject: digestSubject(p), html, text };
}
