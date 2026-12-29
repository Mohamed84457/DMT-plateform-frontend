"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            locale?: string;
            ux_mode?: "popup" | "redirect";
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: "standard" | "icon";
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              shape?: "rectangular" | "pill" | "circle" | "square";
              logo_alignment?: "left" | "center";
              width?: number;
              locale?: string;
            },
          ) => void;
        };
      };
    };
  }
}

const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

function loadGsiScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") return reject(new Error("No window"));
    if (window.google?.accounts?.id) return resolve();

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`,
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("GIS load failed")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("GIS load failed"));
    document.head.appendChild(script);
  });
}

interface GoogleSignInButtonProps {
  onCredential: (idToken: string) => Promise<void> | void;
  disabled?: boolean;
  text?: "signin_with" | "signup_with" | "continue_with";
}

export function GoogleSignInButton({
  onCredential,
  disabled = false,
  text = "continue_with",
}: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!clientId) return;
    let active = true;

    loadGsiScript()
      .then(() => {
        if (!active || !containerRef.current || !window.google?.accounts?.id) return;

        containerRef.current.innerHTML = "";
        window.google.accounts.id.initialize({
          client_id: clientId,
          locale: "ar",
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: (response) => {
            if (response.credential) {
              void callbackRef.current(response.credential);
            }
          },
        });

        const width = Math.min(360, Math.max(240, containerRef.current.clientWidth || 320));
        window.google.accounts.id.renderButton(containerRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text,
          shape: "pill",
          logo_alignment: "center",
          width,
          locale: "ar",
        });

        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [clientId, text]);

  if (!clientId) {
    return null;
  }

  return (
    <div className="w-full">
      <div className="relative my-5 flex items-center">
        <div className="flex-1 border-t border-sand-deep" />
        <span className="px-3 text-xs font-medium text-charcoal-soft">أو</span>
        <div className="flex-1 border-t border-sand-deep" />
      </div>

      <div
        className={`relative flex min-h-11 w-full items-center justify-center ${disabled ? "pointer-events-none opacity-55" : ""}`}
      >
        {status === "loading" && (
          <div className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-sand-deep bg-surface text-xs font-medium text-charcoal-muted">
            <Loader2 className="h-4 w-4 animate-spin text-clay" />
            <span>جاري تحميل تسجيل الدخول بـ Google...</span>
          </div>
        )}
        {status === "error" && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs text-amber-800">
            تعذر تحميل زر Google حالياً. تأكد من الاتصال بالإنترنت أو سجل بالبريد الإلكتروني.
          </p>
        )}
        <div
          ref={containerRef}
          className={`flex w-full justify-center ${status === "ready" ? "" : "hidden"}`}
        />
      </div>
    </div>
  );
}
