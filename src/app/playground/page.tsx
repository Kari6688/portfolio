import { Gallery } from "@/components/playground/gallery";
import { ThemeToggle } from "@/components/playground/theme-toggle";
import { getPrototypes } from "@/lib/playground/prototypes";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pt-4 pb-16 sm:px-6">
      <header className="flex items-center justify-between py-2">
        <h1 className="text-lg font-semibold">Playground</h1>
        <ThemeToggle />
      </header>
      <div className="mt-4">
        <Gallery prototypes={getPrototypes()} />
      </div>
    </main>
  );
}
