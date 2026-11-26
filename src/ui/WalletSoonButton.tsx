// "Connect wallet · Soon": the crypto-style button in the headers, with a glowing gradient border
// that slowly shifts. Wallet connection comes with the real rewards on v4.fun, so for now the
// button only says so: it connects nothing and collects nothing.
import { Wallet } from "lucide-react";
import { useRef, useState } from "react";
import { play } from "../app/sound.ts";
import { useLang } from "../i18n/index.tsx";
import { useCloseOnOutside } from "./useCloseOnOutside.ts";

interface Props {
  /** Phones: the wallet icon and "Soon" only. */
  compact?: boolean;
  className?: string;
}

export function WalletSoonButton({ compact = false, className = "" }: Props) {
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
        aria-label={`${t.wallet.connect} · ${t.wallet.soon}`}
        onClick={() => {
          play("tap");
          setOpen((o) => !o);
        }}
        className="wallet-glow group block rounded-full p-[1.5px] shadow-[0_0_18px_-4px_rgb(79_243_255/0.6)] transition hover:shadow-[0_0_24px_-2px_rgb(255_79_216/0.6)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      >
        <span className={`flex items-center gap-1.5 rounded-full bg-[#120f33] font-extrabold whitespace-nowrap text-white ${compact ? "py-1.5 pr-1.5 pl-2.5 text-xs" : "py-1.5 pr-1.5 pl-3 text-sm"}`}>
          <Wallet className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          {!compact && <span>{t.wallet.connect}</span>}
          <span className="rounded-full bg-gradient-to-r from-cyan-300 to-fuchsia-400 px-2 py-0.5 text-[10px] leading-none font-black tracking-wide text-[#120f33] uppercase">{t.wallet.soon}</span>
        </span>
      </button>
      {open && (
        <div
          ref={note}
          role="status"
          className="pop-in absolute top-full right-0 z-[60] mt-2 w-64 rounded-2xl bg-[#120f33] p-3 text-left text-xs leading-snug font-semibold text-indigo-100 shadow-2xl ring-1 ring-cyan-300/40"
        >
          <p className="mb-1 font-black text-white">🎁 {t.wallet.title}</p>
          {t.wallet.note}
        </div>
      )}
    </div>
  );
}
