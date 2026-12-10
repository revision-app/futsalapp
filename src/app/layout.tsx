import type { Metadata } from "next";
import { APP_NAME } from "@/lib/appInfo";
import "./globals.css";

export const metadata: Metadata = {
  title: APP_NAME,
  description: "フットサルチームの出欠・MVP管理アプリ",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
