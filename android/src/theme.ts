export const Palette = {
  red: "#E63946",
  mint: "#F1FAEE",
  iceBlue: "#A8DADC",
  steelBlue: "#457B9D",
  navy: "#1D3557",
  deepNavy: "#0F1D30",
};

export interface ThemeColors {
  background: string;
  card: string;
  cardLow: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  border: string;
  accent: string;
  badgeBg: string;
  badgeText: string;
}

export const LightTheme: ThemeColors = {
  background: Palette.mint,
  card: "#FFFFFF",
  cardLow: "#E7F4E8",
  text: Palette.navy,
  textMuted: Palette.steelBlue,
  primary: Palette.navy,
  onPrimary: Palette.mint,
  border: Palette.iceBlue,
  accent: Palette.red,
  badgeBg: Palette.iceBlue,
  badgeText: Palette.navy,
};

export const DarkTheme: ThemeColors = {
  background: Palette.deepNavy,
  card: "#15263F",
  cardLow: Palette.navy,
  text: Palette.mint,
  textMuted: Palette.iceBlue,
  primary: Palette.iceBlue,
  onPrimary: Palette.navy,
  border: "#365B82",
  accent: "#FF7582",
  badgeBg: "#2B4E72",
  badgeText: Palette.mint,
};
