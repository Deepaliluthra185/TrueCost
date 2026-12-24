import type { DegreeLevel, FieldCategory, RiskLevel } from "./types";

export const DEGREE_LEVELS: DegreeLevel[] = [
  "Bachelors",
  "Masters",
  "MBA / PG",
  "Diploma / Other",
];

export const FIELD_CATEGORIES: FieldCategory[] = [
  "Computer Science & AI",
  "Engineering (Other)",
  "Data & Analytics",
  "MBA & Management",
  "Finance, Accounting & B.Com / Econ",
  "Public Policy & Law",
  "Health & Biosciences",
];

export function formatInrCompact(value: number): string {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  if (abs >= 10_000_000) {
    return `${sign}₹${(abs / 10_000_000).toFixed(2)} Cr`;
  }
  if (abs >= 100_000) {
    return `${sign}₹${(abs / 100_000).toFixed(1)} L`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}

export function formatInrFull(value: number): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}₹${Math.round(Math.abs(value)).toLocaleString("en-IN")}`;
}

export function formatLocal(value: number, symbol: string): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}${symbol}${Math.round(Math.abs(value)).toLocaleString("en-US")}`;
}

export function formatHomeCurrency(
  value: number,
  currencyCode: string,
  symbol: string
): string {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  if (currencyCode === "INR") {
    return formatInrCompact(value);
  }
  if (abs >= 1_000_000_000) {
    return `${sign}${symbol}${(abs / 1_000_000_000).toFixed(2)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${symbol}${(abs / 1_000_000).toFixed(2)}M`;
  }
  return `${sign}${symbol}${Math.round(abs).toLocaleString("en-US")}`;
}

export function formatHomeFull(
  value: number,
  currencyCode: string,
  symbol: string
): string {
  const sign = value < 0 ? "-" : "";
  const locale = currencyCode === "INR" ? "en-IN" : "en-US";
  return `${sign}${symbol}${Math.round(Math.abs(value)).toLocaleString(locale)}`;
}

export function formatLocalCompact(value: number, symbol: string): string {
  const abs = Math.abs(value);
  if (abs >= 1000) {
    const k = abs / 1000;
    return `${symbol}${Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1)}k`;
  }
  return `${symbol}${Math.round(abs)}`;
}

export function formatMonthsAsYears(months: number | null | undefined): string {
  if (months === null || months === undefined) return ">15 yrs";
  if (months === 0) return "0 mo";
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  if (yrs === 0) return `${rem} mo`;
  if (rem === 0) return `${yrs} yr${yrs === 1 ? "" : "s"}`;
  return `${yrs}.${Math.round((rem / 12) * 10)} yrs`;
}

export function getRiskStyles(level: RiskLevel): {
  bg: string;
  fg: string;
  border: string;
  dot: string;
  label: string;
} {
  if (level === "Green") {
    return {
      bg: "bg-[#E7F2EC]",
      fg: "text-[#1A4D38]",
      border: "border-[#1A4D38]/28",
      dot: "bg-[#1E6B4B]",
      label: "Low Risk",
    };
  }
  if (level === "Yellow") {
    return {
      bg: "bg-[#FBF1DE]",
      fg: "text-[#7A4F12]",
      border: "border-[#A67322]/32",
      dot: "bg-[#B8821E]",
      label: "Moderate Risk",
    };
  }
  return {
    bg: "bg-[#F8EAE8]",
    fg: "text-[#7C2323]",
    border: "border-[#993333]/28",
    dot: "bg-[#9E2A2B]",
    label: "High Risk",
  };
}

export function countryFlagLabel(code: string): string {
  switch (code) {
    case "USA":
      return "US";
    case "DEU":
      return "DE";
    case "CAN":
      return "CA";
    case "GBR":
      return "UK";
    case "AUS":
      return "AU";
    case "IRL":
      return "IE";
    case "NLD":
      return "NL";
    case "FRA":
      return "FR";
    case "SGP":
      return "SG";
    case "NZL":
      return "NZ";
    case "CHE":
      return "CH";
    case "SWE":
      return "SE";
    case "ITA":
      return "IT";
    case "JPN":
      return "JP";
    case "KOR":
      return "KR";
    case "ARE":
      return "AE";
    default:
      return code;
  }
}

export const CAMPUS_PHOTO_CREDITS: Record<string, string> = {
  USA: "Tech Tower lawn, Georgia Tech — Wikimedia Commons",
  DEU: "RWTH Aachen Hauptgebäude — Wikimedia Commons",
  CAN: "University College, University of Toronto — Wikimedia Commons",
  GBR: "Worcester College, Oxford — Wikimedia Commons",
  AUS: "Main Quadrangle, University of Sydney — Wikimedia Commons",
  IRL: "Campanile & Parliament Square, Trinity College Dublin — Wikimedia Commons",
};
