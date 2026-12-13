import type { Metadata } from "next";
import { RippleField } from "./ripple-field";
import metadata from "./metadata.json";

export const generateMetadata = (): Metadata => ({ title: metadata.title, description: metadata.description });

export default function Page() {
  return <RippleField />;
}
