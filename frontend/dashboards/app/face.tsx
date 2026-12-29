// The twelve drawn pictures people can choose from. 1 to 6 are the ones a new account can get by itself. Safe for the browser.
export const FACES = ["Cap", "Beanie", "Headphones", "Glasses and hood", "Bucket hat", "Helmet", "Short hair", "Long hair", "Curly hair", "Bun", "Beard and turban", "Headscarf"];
type Look = { bg: string; skin: string; shirt: string; back?: string; front: string; ink: string; extra?: "phones" | "glasses" | "beard" };
const SHORT = "M14.4 21c-1.4-9 3.600-13.500 9.800-13.500S35 11.500 33.600 21c-.9-3.600-2.200-5.600-4.300-6.500-4 1.600-8.300 1.500-10.800-.2-2 1.300-3.300 3.500-4.100 6.700z";
const LOOKS: Look[] = [
  { bg: "#83CEF3", skin: "#E8B48E", shirt: "#101E55", front: "M14 17.500C14 11 18.300 7.500 24 7.500s10 3.500 10 10l5 .6a1.300 1.300 0 0 1 0 2.600H14z", ink: "#1A46A8" },
  { bg: "#E5FC99", skin: "#C98A62", shirt: "#2F7FD0", front: "M14 15.500C14 9.500 18.500 6 24 6s10 3.500 10 9.500zM13.500 14.500h21a1.500 1.500 0 0 1 1.500 1.500v2a1.500 1.500 0 0 1-1.500 1.500h-21A1.500 1.500 0 0 1 12 18v-2a1.500 1.500 0 0 1 1.500-1.500z", ink: "#101E55" },
  { bg: "#C9B8F5", skin: "#8D5A3C", shirt: "#E5FC99", front: SHORT, ink: "#1B1430", extra: "phones" },
  { bg: "#FFC9B0", skin: "#F0C6A4", shirt: "#101E55", back: "M10 40c-1-12 0-20 3-26C16 8.500 20 6 24 6s8 2.500 11 8c3 6 4 14 3 26z", front: "M14.500 19c0-6 4-9 9.500-9s9.500 3 9.500 9c-2-3-5-4.200-9.500-4.200S16.500 16 14.500 19z", ink: "#2C3E8F", extra: "glasses" },
  { bg: "#BFE9C8", skin: "#D79C74", shirt: "#C98500", front: "M16 14c.4-4.500 3.500-7 8-7s7.600 2.500 8 7l4.500 5.500H11.500z", ink: "#17276A" },
  { bg: "#F7D774", skin: "#A56B47", shirt: "#101E55", front: "M13 18.500C13 11 17.500 6.500 24 6.500S35 11 35 18.500zM11.500 17h25v3h-25zM22 6h4v11h-4z", ink: "#3F8FD6" },
  { bg: "#A9D8F5", skin: "#D9A27C", shirt: "#FFFFFF", front: SHORT, ink: "#2A1B14" },
  { bg: "#F5B8CF", skin: "#EBBE9B", shirt: "#101E55", back: "M12.500 38c-2-8-2-16 .5-22 2-5 6-8.500 11-8.500s9 3.500 11 8.500c2.500 6 2.500 14 .5 22z", front: "M14 21c0-8 4-12.500 10-12.500S34 13 34 21c-3-1.500-6.500-4.500-8.500-7.500C23 17 18.500 20 14 21z", ink: "#5A2E1C" },
  { bg: "#D4F0A0", skin: "#7A4A30", shirt: "#2F7FD0", front: "M13 20a4 4 0 0 1-.5-7 4.500 4.500 0 0 1 5.500-6 5.500 5.500 0 0 1 9.500-1 5 5 0 0 1 6.500 4.500 4.500 4.500 0 0 1 1 9.500c-1.500-3-3-4.500-5.500-5-4 1.300-7.500 1.200-11 0-2.500.6-4.300 2.200-5.500 5z", ink: "#21130D" },
  { bg: "#FFD9A0", skin: "#C78B63", shirt: "#7B5BD6", front: "M24 9.200a4.300 4.300 0 1 0 0-8.600 4.300 4.300 0 0 0 0 8.600zM14.300 20c-.8-8 3.700-12 9.700-12s10.500 4 9.700 12c-2-4-5.200-6-9.700-6s-7.700 2-9.700 6z", ink: "#33201A" },
  { bg: "#B9C8FF", skin: "#C48A5F", shirt: "#E5FC99", front: "M13 18.500C11.500 10 17 5 24 5s12.500 5 11 13.500C31 14.500 27.500 12.500 24 11c-3.500 1.500-7 3.500-11 7.500z", ink: "#E0662F", extra: "beard" },
  { bg: "#CFEFE6", skin: "#E3B08A", shirt: "#1A5E9E", back: "M10 48c0-7 1-10 1-20C11 13 16 6 24 6s13 7 13 22c0 10 1 13 1 20z", front: "M13.500 22C13 13 17.500 8.500 24 8.500S35 13 34.500 22c-1-6-5-8.700-10.500-8.700S14.500 16 13.500 22z", ink: "#1A5E9E" }
];
export function Face({ n, size = 44, className = "" }: { n: number; size?: number; className?: string }) {
  const l = LOOKS[(n - 1) % 12] ?? LOOKS[0];
  return <svg className={`face ${className}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill={l.bg} />
    <g style={{ clipPath: "circle(24px at 24px 24px)" }}>{l.back && <path d={l.back} fill={l.ink} />}<path d="M7 50c0-10 7-14.500 17-14.500S41 40 41 50z" fill={l.shirt} /><path d="M20 28h8v7.500a4 4 0 0 1-8 0z" fill={l.skin} /><path d="M20 30.500c2.500 2 5.500 2 8 0v2.200c-2.500 1.800-5.500 1.800-8 0z" fill="#000" opacity=".14" />
      {!l.back && <><circle cx="14.800" cy="22.500" r="2.200" fill={l.skin} /><circle cx="33.200" cy="22.500" r="2.200" fill={l.skin} /></>}<ellipse cx="24" cy="21.500" rx="9.300" ry="10.500" fill={l.skin} />
      {l.extra === "beard" && <path d="M14.700 22c.2 7.500 4 12.500 9.300 12.500s9.100-5 9.300-12.500c-1.200 2.600-3 3.400-5 3.400-2.800 0-5.800 0-8.600 0-2 0-3.800-.8-5-3.400z" fill="#33201A" />}
      <path d={l.front} fill={l.ink} /><circle cx="20.300" cy="21.800" r="1.200" fill="#1B1430" /><circle cx="27.700" cy="21.800" r="1.200" fill="#1B1430" /><path d="M20.800 26.800q3.200 2.800 6.400 0" fill="none" stroke={l.extra === "beard" ? "#FFFFFF" : "#1B1430"} strokeWidth="1.300" strokeLinecap="round" />
      {l.extra === "glasses" && <path d="M16.700 21.800a3.400 3.400 0 1 0 6.800 0 3.400 3.400 0 1 0-6.800 0zM24.500 21.800a3.400 3.400 0 1 0 6.800 0 3.400 3.400 0 1 0-6.800 0zM23.500 21.800h1" fill="none" stroke="#101E55" strokeWidth="1.200" />}
      {l.extra === "phones" && <><path d="M13.500 22C13 11.500 17.500 6 24 6s11 5.500 10.500 16" fill="none" stroke="#101E55" strokeWidth="2.400" /><rect x="11" y="19" width="5" height="8" rx="2.500" fill="#2F7FD0" /><rect x="32" y="19" width="5" height="8" rx="2.500" fill="#2F7FD0" /></>}</g></svg>;
}

// A long email address breaks at the @, not in the middle of a word.
export const Mail = ({ at }: { at?: string | null }) => { const [name, host] = (at ?? "").split("@"); return <>{name}{host && <><wbr />@{host}</>}</>; };
