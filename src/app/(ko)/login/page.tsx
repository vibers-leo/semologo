"use client";

import Image from "next/image";
import { SocialLoginButtons, Theme } from "@vibers/ui/server";
import "@vibers/ui/styles.css";
import InAppLoginNotice from "@/components/InAppLoginNotice";
import { loginBrowser, externalLoginUrl, safeLoginNext } from "@/lib/login-browser";
import { signInWithPopup, signInWithRedirect, getRedirectResult } from "firebase/auth";
import { getClientAuth, googleProvider } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [browser, setBrowser] = useState<ReturnType<typeof loginBrowser> | null>(null);
  const [externalUrl, setExternalUrl] = useState('');
  useEffect(() => {
    const current = loginBrowser(navigator.userAgent);
    setBrowser(current);
    setExternalUrl(externalLoginUrl(window.location.href));
    if (current.embedded) return;
    getRedirectResult(getClientAuth()).then(result => { if (result) router.replace(safeLoginNext(new URLSearchParams(window.location.search).get("next"), "/")); }).catch(() => setError("로그인을 완료하지 못했어요. 다시 시도해 주세요.")); }, [router]);

  const handleGoogle = async () => {
    if (loginBrowser(navigator.userAgent).embedded) {
      setBrowser(loginBrowser(navigator.userAgent));
      setExternalUrl(externalLoginUrl(window.location.href));
      return;
    }
    setError("");
    setSigningIn(true);
    try {
      const auth = getClientAuth();
      await signInWithPopup(auth, googleProvider);
      // ?next= 가 있으면 거기로 돌아간다 (/admin 등) — 외부 값은 받지 않는다
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(safeLoginNext(next, "/"));
    } catch (e) {
      const code = e && typeof e === "object" && "code" in e ? String((e as {code?: string}).code) : "";
      if (code === "auth/popup-blocked" || code === "auth/popup-not-supported") { try { await signInWithRedirect(getClientAuth(), googleProvider); return; } catch { /* Show the recoverable error below. */ } }
      setError("로그인을 완료하지 못했어요. 브라우저의 팝업을 허용한 뒤 다시 시도해 주세요.");
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Image src="/semologo.png" alt="세모로고" width={280} height={80} priority className="h-16 sm:h-20 w-auto object-contain mx-auto mb-5" />
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            로그인하면 로고 제보 기능을 사용할 수 있어요
          </p>
        </div>

        {browser && <InAppLoginNotice browser={browser} url={externalUrl} />}
        <Theme>
          <fieldset disabled={browser?.embedded}>
            <legend className="sr-only">간편 로그인</legend>
            <SocialLoginButtons
              providers={["google"]}
              onSelect={handleGoogle}
              pending={signingIn ? "google" : undefined}
            />
          </fieldset>
        </Theme>
        {error && <p role="alert" className="mt-4 text-center text-sm text-red-600">{error}</p>}

        <p className="text-center text-xs mt-6" style={{ color: "var(--text-secondary)" }}>
          로그인 없이도 모든 로고를 볼 수 있어요
        </p>
      </div>
    </div>
  );
}
