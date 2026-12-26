"use client";
import { GoogleOAuthProvider } from "@react-oauth/google";
import type { ReactNode } from "react";
export default function Providers({ children }: { children: ReactNode }) {
  const id = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  return id ? (
    <GoogleOAuthProvider clientId={id}>{children}</GoogleOAuthProvider>
  ) : (
    children
  );
}
