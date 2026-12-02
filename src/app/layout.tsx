import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lumen — tu galería",
  description: "Una galería para guardar y compartir tus imágenes favoritas.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}<Toaster position="bottom-right" richColors closeButton /></body></html>;
}
