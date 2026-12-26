export const SPLASH_SCREENS = [
  { width: 440, height: 956, ratio: 3 },
  { width: 420, height: 912, ratio: 3 },
  { width: 402, height: 874, ratio: 3 },
  { width: 430, height: 932, ratio: 3 },
  { width: 393, height: 852, ratio: 3 },
  { width: 428, height: 926, ratio: 3 },
  { width: 390, height: 844, ratio: 3 },
  { width: 375, height: 812, ratio: 3 },
  { width: 414, height: 896, ratio: 3 },
  { width: 414, height: 896, ratio: 2 },
  { width: 414, height: 736, ratio: 3 },
  { width: 375, height: 667, ratio: 2 },
  { width: 320, height: 568, ratio: 2 },
] as const;

export const SPLASH_BACKGROUND = { light: "#faf5ec", dark: "#201914" } as const;

type SplashScreen = (typeof SPLASH_SCREENS)[number];
type SplashTheme = keyof typeof SPLASH_BACKGROUND;

export function splashImagePath(screen: SplashScreen, theme: SplashTheme): string {
  return `/splash/${screen.width * screen.ratio}x${screen.height * screen.ratio}-${theme}.png`;
}

export function startupImages(): { url: string; media: string }[] {
  return SPLASH_SCREENS.flatMap((screen) =>
    (["light", "dark"] as const).map((theme) => ({
      url: splashImagePath(screen, theme),
      media:
        `screen and (device-width: ${screen.width}px) and (device-height: ${screen.height}px) and ` +
        `(-webkit-device-pixel-ratio: ${screen.ratio}) and (orientation: portrait) and ` +
        `(prefers-color-scheme: ${theme})`,
    })),
  );
}
