// Shared by the front page and its footer.

export const REPO_URL = "https://github.com/nerdypunk/Pipochain";
/** Pipochain is a Pipodojo project. */
export const PIPODOJO_URL = "https://pipodojo.com";
/** Questions and ideas: the project's GitHub issues (no email list, nothing to sign up for). */
export const ISSUES_URL = `${REPO_URL}/issues`;
/** The page's dark, behind everything. */
export const NIGHT = "#1b1640";

export type SectionId = "about" | "rewards" | "open" | "contact";

/** Scrolls to a section of the front page (straight there with reduced motion). */
export function scrollToSection(id: SectionId) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
}
