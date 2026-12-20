import { Inter, Newsreader } from "next/font/google";

/* Every word on the postcard is set in Inter: the desk's controls, the
   message and the name on the back, the envelope. Given as a variable on
   the desk and on the opened card, where --font-text and --font-display
   are pointed at it. */
export const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

/* The message and the name on the back are written in a serif. */
export const serif = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});
