// "A Pipodojo project": Pipochain is part of Pipodojo. The name is set in Pipodojo's own orange and
// links to its main page. `long` adds what the project is for (under the front page's headline).
import { useLang } from "../../i18n/index.tsx";
import { PIPODOJO_URL } from "./shared.ts";

export function PipodojoCredit({ long = false, className = "" }: { long?: boolean; className?: string }) {
  const { t } = useLang();
  const words = long ? t.landing.byline : t.landing.project;
  return (
    <a
      href={PIPODOJO_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`rounded-md transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 ${className}`}
    >
      {words.before}
      <span className="font-black text-[#ffb36b]">Pipodojo</span>
      {words.after}
    </a>
  );
}
