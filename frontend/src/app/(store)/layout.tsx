import { CartHydrator } from "@/components/store/cart-hydrator";
import { Footer } from "@/components/store/footer";
import { Header } from "@/components/store/header";
import { StoreSettingsProvider } from "@/components/store/store-settings-provider";
import { UtmCapture } from "@/components/store/utm-capture";
import { loadStoreSettings } from "@/lib/store-settings";

export default async function StoreLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await loadStoreSettings();

  return (
    <StoreSettingsProvider settings={settings}>
      <div className="flex min-h-screen flex-col">
        <CartHydrator />
        <UtmCapture />
        <Header settings={settings} />
        <main className="flex-1">{children}</main>
        <Footer settings={settings} />
      </div>
    </StoreSettingsProvider>
  );
}
