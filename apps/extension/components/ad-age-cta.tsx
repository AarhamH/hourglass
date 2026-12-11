export function AdAgeCta({ count, href }: { count: number; href: string }) {
  if (count === 0) return null;
  return (
    <a className="hg-cta" href={href} target="_blank" rel="noopener noreferrer">
      {count} creator ads running more than 90 days. Track their rights with Hourglass →
    </a>
  );
}
