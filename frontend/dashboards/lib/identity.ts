// Which identity paper and bank details each country uses. The database checks the same things in private.clean_identity and private.clean_bank.
const CODES = "AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI KH CM CA CV CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW".split(" ");
const known = new Intl.DisplayNames("en", { type: "region" });
export const countryName = (code: string) => known.of(code) ?? code;
// Only for pages made on the server, which hand it to the form. A browser spells some names differently, and React then reports an error.
export type Countries = (readonly [string, string])[];
export const COUNTRIES: Countries = CODES.map(c => [c, countryName(c)] as const).sort((a, b) => a[1].localeCompare(b[1], "en"));

// What people call the national card where they live. null: that country has no such card.
const CARD: Record<string, string | null> = { AE: "Emirates ID", AU: null, BD: "National ID card (NID)", BR: "Identity card (RG or CIN)", CA: "Provincial photo card", EG: "National ID card", ES: "Identity card (DNI)", GB: null, HK: "Hong Kong identity card", ID: "Identity card (KTP)", IE: "Passport card", IL: "Identity card (Teudat Zehut)",
  JP: "My Number card", KE: "National ID card", LK: "National identity card (NIC)", MY: "MyKad", NG: "National ID card (NIN)", NP: "Citizenship certificate", NZ: null, PH: "National ID (PhilSys)", PK: "National identity card (CNIC)", QA: "Qatar ID", SA: "National ID or Iqama", SG: "NRIC", TR: "Identity card (Kimlik)", US: "State ID card", ZA: "South African ID" };
export function papers(country: string): [string, string][] {
  if (country === "IN") return [["pan", "PAN card"]];
  const card = CARD[country] === undefined ? "National identity card" : CARD[country];
  return [["passport", "Passport"], ...(card ? [["national_id", card] as [string, string]] : []), ["driving_licence", "Driving licence"], ["residence_permit", "Residence permit"]];
}
export const paperName = (country: string, kind: string) => papers(country).find(p => p[0] === kind)?.[1] ?? "Identity paper";
export const GENDERS: [string, string][] = [["woman", "Woman"], ["man", "Man"], ["other", "Other"], ["unsaid", "Prefer not to say"]];
export const genderName = (key: string) => GENDERS.find(g => g[0] === key)?.[1] ?? "";
export const bankCode = (country: string) => country === "IN" ? "IFSC code" : "SWIFT code";
