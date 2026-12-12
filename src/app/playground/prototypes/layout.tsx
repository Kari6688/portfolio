import { PrototypeHeader } from "@/components/playground/prototype-header";

export default function PrototypesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PrototypeHeader />
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
