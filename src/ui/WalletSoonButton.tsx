// "Connect wallet · Soon" in the headers, styled like a wallet app's connect button. Wallet
// connection comes with the real rewards on v4.fun, so for now the button only says so: it
// connects nothing and collects nothing.
import { Wallet } from "lucide-react";
import { useRef, useState } from "react";
import { play } from "../app/sound.ts";
import { useLang } from "../i18n/index.tsx";
import { useCloseOnOutside } from "./useCloseOnOutside.ts";

interface Props {
  /** Phones: a shorter label. */
  compact?: boolean;
  /** Crowded phone headers: a square wallet icon with a small "Soon" badge on its corner. */
  iconOnly?: boolean;
  className?: string;
}

export function WalletSoonButton({ compact = false, iconOnly = false, className = "" }: Props) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const note = useRef<HTMLDivElement>(null);
  useCloseOnOutside(note, () => setOpen(false), "[data-wallet-soon]");
  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        data-wallet-soon=""
        aria-expanded={open}
        aria-label={`${t.wallet.connect} (${t.wallet.soon})`}
        onClick={() => {
          play("tap");
          setOpen((o) => !o);
        }}
        className={`relative flex items-center gap-2 rounded-xl bg-white font-extrabold whitespace-nowrap text-[#14123a] shadow-[0_8px_20px_-10px_rgb(0_0_0/0.6)] transition hover:bg-brand-50 active:translate-y-px focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-400 motion-reduce:transition-none ${
          iconOnly ? "h-10 w-10 justify-center" : compact ? "px-2.5 py-1.5 text-xs" : "px-3.5 py-2 text-sm"
        }`}
      >
        <Wallet className={iconOnly ? "h-5 w-5" : "h-4 w-4"} strokeWidth={2.5} aria-hidden="true" />
        {!iconOnly && (compact ? t.wallet.connectShort : t.wallet.connect)}
        {iconOnly ? (
          <span className="absolute -top-1.5 -right-1.5 rounded-full bg-brand-600 px-1.5 py-0.5 text-[9px] leading-none font-black text-white ring-2 ring-[#1b1640]">{t.wallet.soon}</span>
        ) : (
          <span className="border-l border-gray-200 pl-2 text-[11px] font-bold text-gray-400">{t.wallet.soon}</span>
        )}
      </button>
      {open && (
        <div
          ref={note}
          role="status"
          className="pop-in absolute top-full right-0 z-[60] mt-2 w-64 rounded-xl bg-white p-3.5 text-left text-[13px] leading-snug text-gray-600 shadow-xl ring-1 ring-black/5"
        >
          <p className="font-black text-[#14123a]">{t.wallet.title}</p>
          <p className="mt-1">{t.wallet.note}</p>
        </div>
      )}
    </div>
  );
}
