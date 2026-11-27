// A line icon in a small glassy tile with a cyan edge: the site's icons, in place of emoji.
import { Sparkles, type LucideIcon } from "lucide-react";

const SIZES = {
  sm: { box: "h-8 w-8 rounded-lg", glyph: "h-4 w-4" },
  md: { box: "h-10 w-10 rounded-xl", glyph: "h-5 w-5" },
  lg: { box: "h-14 w-14 rounded-2xl", glyph: "h-7 w-7" },
} as const;

interface Props {
  /** Missing (a list longer than its icons) falls back to a sparkle. */
  icon: LucideIcon | undefined;
  /** "sm" for list rows, "md" for cards, "lg" to head a section. */
  size?: keyof typeof SIZES;
  className?: string;
}

export function IconBadge({ icon: Icon = Sparkles, size = "md", className = "" }: Props) {
  const { box, glyph } = SIZES[size];
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-brand-500/35 to-cyan-400/10 text-cyan-200 ring-1 ring-cyan-200/30 shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] ${box} ${className}`}
    >
      <Icon className={glyph} strokeWidth={2.25} />
    </span>
  );
}
