// Lets `style` objects carry CSS custom properties (`--i`, `--cycle`, ...) without casts.
import "react";

declare module "react" {
  // Interface merging is the only way to augment React's type, so both the
  // `interface` keyword and the index signature are required here.
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions, @typescript-eslint/consistent-indexed-object-style
  interface CSSProperties {
    [customProperty: `--${string}`]: string | number | undefined;
  }
}
