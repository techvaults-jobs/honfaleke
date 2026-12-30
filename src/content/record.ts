// Everything the public site says about Hon. Faleke lives here, and every
// project, figure and date carries the public source it came from. Add new
// entries the same way: no claim without a source the campaign can point to.

export type Source = { outlet: string; title: string; url: string; date: string };

const S = {
  wikipedia: { outlet: "Wikipedia", title: "Abiodun Faleke", url: "https://en.wikipedia.org/wiki/Abiodun_Faleke", date: "2026" },
  nass: { outlet: "National Assembly", title: "Hon. Abiodun Faleke: member profile", url: "https://nass.gov.ng/mps/single/268", date: "2026" },
  echo2022: { outlet: "Echo News", title: "Faleke transforms Ikeja with constituency projects", url: "https://echonews.ng/faleke-transforms-ikeja-with-constituency-projects/", date: "2022-05-24" },
  sunSmedan: { outlet: "The Sun", title: "Lawmaker, SMEDAN empower constituents in Ikeja", url: "https://thesun.ng/lawmaker-smedan-empower-constituents-in-ikeja/", date: "2021-11-03" },
  sunMedical: { outlet: "The Sun", title: "Faleke provides constituents with free medical check-up, treatment", url: "https://thesun.ng/faleke-provides-constituents-with-free-medical-check-up-treatment/", date: "2021-09-25" },
  nan2024: { outlet: "Gazette (NAN)", title: "Faleke distributes empowerment items, patrol vehicles, others to constituents", url: "https://gazettengr.com/faleke-distributes-empowerment-items-patrol-vehicles-others-to-constituents/", date: "2024-02-04" },
  schools2021: { outlet: "Alimosho TV", title: "Faleke commissions ICT centres, distributes laptops to students", url: "https://alimoshotv.blogspot.com/2021/02/faleke-storms-ikeja-schools-with-big.html", date: "2021-02-02" },
  lights2020: { outlet: "Realnews (NAN)", title: "APC chieftain commends lawmaker for providing solar street lights", url: "https://realnewsmagazine.net/apc-chieftain-commends-lawmaker-for-providing-solar-street-lights", date: "2020-06-24" },
  fish2024: { outlet: "Ikeja Record", title: "Faleke, Adebule empower over 3,000 residents with skills and grants", url: "https://www.ikejarecord.com/p/faleke-adebule-empower-over-3000-residents-with-skills-and-grants", date: "2024-11-21" },
  medical1850: { outlet: "People's Gazette", title: "Faleke provides free medical services for over 1,850 constituents", url: "https://qurium.storage.googleapis.com/peoplesgazette.com/faleke-provides-free-medical-services-for-over-1850-constituents.html", date: "" },
  tax2025: { outlet: "ThisDay", title: "House approves Tinubu's tax reform bills", url: "https://www.thisdaylive.com/2025/03/13/house-approves-tinubus-tax-reform-bill/", date: "2025-03-13" },
  committees2023: { outlet: "BusinessDay", title: "Faleke chairs Finance Committee: full list of House committees", url: "https://businessday.ng/news/article/faleke-chairs-finance-committee-see-full-list-abbasss-134-house-committees/", date: "2023-07" },
  mtef2023: { outlet: "House of Representatives", title: "Votes and proceedings, Tuesday 21 November 2023", url: "https://placng.org/i/wp-content/uploads/2024/04/House-of-Reps-votes-and-proceedings-Tuesday-21-November-2023.pdf", date: "2023-11-21" },
  mtef2026: { outlet: "Premium Times", title: "Reps approve 2026–2028 MTEF/FSP after refining key assumptions", url: "https://www.premiumtimesng.com/news/top-news/844092-reps-approves-2026-2028-mtef-fsp-after-refining-key-assumptions.html", date: "2025-12" },
  finance2019: { outlet: "Nairametrics", title: "Finance Bill to be passed in December: House of Reps", url: "https://nairametrics.com/2019/10/10/finance-bill-to-be-passed-in-december-house-of-reps/", date: "2019-10-10" },
  win2019: { outlet: "Tribune", title: "INEC declares Faleke winner of Ikeja Reps seat", url: "https://tribuneonlineng.com/inec-declares-faleke-winner-of-ikeja-reps-seat", date: "2019-02" },
  ticket2026: { outlet: "TVC News", title: "APC picks Faleke for return to House of Reps in Ikeja", url: "https://www.tvcnews.tv/apc-picks-faleke-for-return-to-house-of-reps-in-ikeja/", date: "2026-05-16" },
  tinubuForms: { outlet: "Sahara Reporters", title: "Faleke picks N100m APC presidential forms for Tinubu", url: "https://saharareporters.com/2026/04/28/house-reps-member-faleke-picks-n100million-apc-presidential-forms-tinubu", date: "2026-04-28" },
} satisfies Record<string, Source>;

export const SOURCES = S;

export const PROFILE = {
  name: "Abiodun James Faleke",
  short: "Hon. Abiodun Faleke",
  office: "Member, House of Representatives",
  constituency: "Ikeja Federal Constituency",
  state: "Lagos State",
  party: "All Progressives Congress (APC)",
  role: "Chairman, House Committee on Finance",
  since: 2011,
  born: "25 December 1959",
  origin: "Ekinrin-Adde, Ijumu, Kogi State",
};

/** Headline figures, each from a named report. */
export const FIGURES: { value: number; suffix?: string; label: string; note: string; source: Source }[] = [
  { value: 6510, suffix: "+", label: "solar street lights", note: "installed across the constituency", source: S.echo2022 },
  { value: 32, label: "transformers in 2021", note: "donated to communities in one year", source: S.sunSmedan },
  { value: 7800, suffix: "+", label: "trained with grants", note: "vocational training, Jan–Oct 2021", source: S.sunSmedan },
  { value: 16, label: "classroom blocks", note: "of three classrooms, in six schools", source: S.sunSmedan },
  { value: 2100, label: "fish farmers trained", note: "with NIOMR, each with a ₦80,000 grant", source: S.fish2024 },
  { value: 400, suffix: "+", label: "minibuses distributed", note: "to youths and women, cumulative", source: S.nan2024 },
];

export type Category = "Power & lighting" | "Education" | "Health" | "Security" | "Jobs & skills" | "Empowerment";

export const CATEGORIES: Category[] = ["Power & lighting", "Education", "Health", "Security", "Jobs & skills", "Empowerment"];

export type Project = {
  slug: string;
  title: string;
  category: Category;
  where: string;
  year: string;
  figure?: string;
  summary: string;
  partner?: string;
  source: Source;
};

export const PROJECTS: Project[] = [
  {
    slug: "light-up-ikeja",
    title: "Light Up Ikeja: solar street lights",
    category: "Power & lighting",
    where: "Across Ikeja, Ojodu and Onigbongbo",
    year: "2020–2022",
    figure: "6,510+ lights",
    summary: "Over 6,510 solar-powered street lights installed on streets across the constituency, part of a drive to make neighbourhoods safer after dark.",
    source: S.echo2022,
  },
  {
    slug: "onigbongbo-solar",
    title: "Solar street lights for Onigbongbo",
    category: "Power & lighting",
    where: "Onigbongbo LCDA",
    year: "2020",
    summary: "Solar street lights provided to Onigbongbo communities in June 2020 to curb crime in the area, commended by community leaders.",
    source: S.lights2020,
  },
  {
    slug: "transformers",
    title: "Transformers for communities",
    category: "Power & lighting",
    where: "Communities across the constituency",
    year: "2021",
    figure: "32 in 2021",
    summary: "“This year alone, we have donated 32 transformers to improve electricity,” he said in November 2021, alongside 6,500 solar street-light poles fixed that year.",
    source: S.sunSmedan,
  },
  {
    slug: "ojodu-police-station",
    title: "Ojodu Police Station rebuilt",
    category: "Security",
    where: "Ojodu",
    year: "2020–2022",
    summary: "The station destroyed during the #EndSARS protests of October 2020 was rebuilt as a storey building and refurbished, through his joint effort with the Ojodu community.",
    source: S.echo2022,
  },
  {
    slug: "patrol-vehicles-2024",
    title: "Patrol vans for police stations",
    category: "Security",
    where: "Police stations in the constituency",
    year: "2024",
    figure: "5 Hilux vans",
    summary: "Five Hilux patrol vans handed to police stations “for effective policing”, at the February 2024 constituency empowerment.",
    source: S.nan2024,
  },
  {
    slug: "patrol-vehicles-agencies",
    title: "Vehicles for Police, FRSC and LASTMA",
    category: "Security",
    where: "Ikeja Federal Constituency",
    year: "By 2022",
    summary: "Patrol vehicles provided to the Police, the Federal Road Safety Corps and LASTMA to support security and traffic management.",
    source: S.echo2022,
  },
  {
    slug: "oke-ira-classrooms",
    title: "Six-classroom block, Oke-Ira Primary School",
    category: "Education",
    where: "Oke-Ira",
    year: "2021",
    summary: "A block of six classrooms with a teachers' room and toilets, commissioned in February 2021.",
    source: S.schools2021,
  },
  {
    slug: "ict-centres",
    title: "ICT centres in public schools",
    category: "Education",
    where: "Ojodu Grammar School · Ogba Junior Secondary School",
    year: "2021",
    figure: "3 computer centres",
    summary: "Computer centres fully equipped with computers and ICT gadgets for students and teachers, commissioned in February 2021.",
    source: S.schools2021,
  },
  {
    slug: "laptops-for-students",
    title: "Laptops for senior secondary students",
    category: "Education",
    where: "11 senior secondary schools",
    year: "2021",
    figure: "130 laptops",
    summary: "130 laptops presented to students of 11 senior secondary schools in the constituency at Excellence Hotel, Ogba.",
    source: S.schools2021,
  },
  {
    slug: "classroom-blocks",
    title: "Classroom blocks in six schools",
    category: "Education",
    where: "Six primary and secondary schools",
    year: "2021",
    figure: "16 blocks",
    summary: "Sixteen blocks of three classrooms each built across six public primary and secondary schools.",
    source: S.sunSmedan,
  },
  {
    slug: "medical-outreach-2021",
    title: "Free medical outreach and screening",
    category: "Health",
    where: "Ojodu, Alausa and Ikeja",
    year: "2021",
    partner: "NIOMR",
    summary: "Free checks for malaria, typhoid, diabetes, hepatitis, HIV, prostate cancer, eye and dental health, with ECG and free drugs. Organisers said turnout passed what they had budgeted for.",
    source: S.sunMedical,
  },
  {
    slug: "medical-1850",
    title: "Free medical care for women and the elderly",
    category: "Health",
    where: "Onigbongbo",
    year: "",
    figure: "1,850+ people",
    summary: "The ‘Balancing Wealth on Health’ outreach, opened in front of the Onigbongbo traditional ruler's palace, treated over 1,850 women and elderly residents.",
    source: S.medical1850,
  },
  {
    slug: "ambulances",
    title: "Ambulances for communities",
    category: "Health",
    where: "Ikeja Federal Constituency",
    year: "2024",
    figure: "3 ambulances",
    summary: "Three ambulances given to communities at the February 2024 empowerment programme.",
    source: S.nan2024,
  },
  {
    slug: "smedan",
    title: "Skills and cash grants with SMEDAN",
    category: "Jobs & skills",
    where: "Ikeja Federal Constituency",
    year: "2021",
    figure: "1,167 people",
    partner: "SMEDAN",
    summary: "A five-day capacity-building programme with SMEDAN for 1,167 constituents, part of over 7,800 people trained with cash grants between January and October 2021.",
    source: S.sunSmedan,
  },
  {
    slug: "fish-farming",
    title: "Fish-farming training and start-up grants",
    category: "Jobs & skills",
    where: "Ikeja, Ojodu and Onigbongbo",
    year: "2024",
    figure: "2,100 trained",
    partner: "NIOMR",
    summary: "2,100 participants trained in fish farming and processing; each received a certificate and an ₦80,000 start-up grant.",
    source: S.fish2024,
  },
  {
    slug: "ict-youth",
    title: "ICT training for young people",
    category: "Jobs & skills",
    where: "Ikeja Federal Constituency",
    year: "By 2022",
    figure: "200+ youths",
    summary: "Over 200 young people trained in ICT and given laptops and cash grants to start businesses.",
    source: S.echo2022,
  },
  {
    slug: "job-placement",
    title: "Jobs in federal agencies",
    category: "Jobs & skills",
    where: "Ikeja Federal Constituency",
    year: "By 2021",
    figure: "125 placed",
    summary: "125 unemployed constituents, mostly young people, placed in federal agencies, institutions and parastatals.",
    source: S.sunSmedan,
  },
  {
    slug: "empowerment-2024",
    title: "Constituency empowerment programme",
    category: "Empowerment",
    where: "Ikeja",
    year: "2024",
    figure: "1,500+ beneficiaries",
    summary: "Sewing machines, grinding machines, minibuses and more for at least 1,500 constituents, plus five SUVs for traditional rulers and three buses for market traders.",
    source: S.nan2024,
  },
  {
    slug: "tools-and-grants",
    title: "Work tools and start-up grants",
    category: "Empowerment",
    where: "Ikeja Federal Constituency",
    year: "By 2022",
    figure: "500+ youths",
    summary: "Industrial sewing machines, vulcanising machines, generators, deep freezers, blenders, hair dryers and clippers, with cash grants, for over 500 young people.",
    source: S.echo2022,
  },
  {
    slug: "transport-empowerment",
    title: "Minibuses, tricycles and machines",
    category: "Empowerment",
    where: "Ikeja Federal Constituency",
    year: "Cumulative to 2024",
    figure: "400+ minibuses",
    summary: "“We have distributed over 400 minibuses, 103 tricycles, 118 driers, 315 grinding machines and solar lights to light up our streets and communities.”",
    source: S.nan2024,
  },
];

export type Milestone = { year: string; title: string; body: string; source?: Source; current?: boolean };

export const TIMELINE: Milestone[] = [
  { year: "1959", title: "Born in Ekinrin-Adde", body: "Born on 25 December in Ekinrin-Adde, Ijumu (now Kogi State). Secondary school at Abdulazeez Atta Memorial College, Okene.", source: S.wikipedia },
  { year: "1986", title: "Best in class at Kaduna Polytechnic", body: "HND in Purchasing and Supply Management, best student of his class with Upper Credit. National Youth Service at the National Orthopaedic Hospital, Lagos.", source: S.wikipedia },
  { year: "1986–2003", title: "Two decades in industry", body: "Purchasing and commercial leadership at Kayo Foods, Tate Industries, Air Liquide, ALUMCO and Crown Agents. Fellow of the Chartered Institute of Purchasing & Supply, London.", source: S.wikipedia },
  { year: "2003", title: "Pioneer head of Ojodu LCDA", body: "MBA from Imo State University. Appointed the first Executive Secretary of the newly created Ojodu Local Council Development Area.", source: S.wikipedia },
  { year: "2004–2011", title: "Two terms as Ojodu chairman", body: "Elected council chairman in 2004 and re-elected. From 2006 he chaired Conference 57, the forum of all Lagos council chairmen.", source: S.wikipedia },
  { year: "2011", title: "Elected to the House", body: "Elected to the House of Representatives for Ikeja Federal Constituency. Later chaired the Committee on Anti-Corruption, National Ethics and Values.", source: S.wikipedia },
  { year: "2019", title: "Chairman, Committee on Finance", body: "Re-elected with 25,195 votes, then named Chairman of the House Committee on Finance on 15 July 2019.", source: S.win2019 },
  { year: "2023", title: "Fourth term, Finance again", body: "Returned for a fourth term and reappointed Chairman of the House Committee on Finance in the 10th Assembly.", source: S.committees2023 },
  { year: "2025", title: "Tax reform through the House", body: "Presented the committee report on the four tax reform bills, adopted by the House in March 2025.", source: S.tax2025 },
  { year: "2026", title: "Endorsed for 2027", body: "APC members in Ikeja endorsed him by consensus to return to the House in 2027.", source: S.ticket2026, current: true },
];

export type Work = { title: string; kind: "Committee" | "Bill" | "Motion" | "Report"; body: string; source: Source };

export const LEGISLATION: Work[] = [
  { kind: "Report", title: "Tax reform bills (2025)", body: "As Finance chairman he presented the committee's report on the Nigeria Tax, Nigeria Tax Administration, Nigeria Revenue Service and Joint Revenue Board bills. The House adopted all recommendations in March 2025, after amendments that answered concerns raised at the public hearing.", source: S.tax2025 },
  { kind: "Report", title: "Medium-Term Expenditure Framework 2024–2026", body: "Presented the joint committees' report on the MTEF and Fiscal Strategy Paper, approved by the House on 21 November 2023.", source: S.mtef2023 },
  { kind: "Report", title: "Medium-Term Expenditure Framework 2026–2028", body: "Presented the joint committees' report on the 2026–2028 MTEF and Fiscal Strategy Paper, passed by the House.", source: S.mtef2026 },
  { kind: "Committee", title: "Finance Bill 2019", body: "Months into his chairmanship, the committee took the Finance Bill that gave legal backing to VAT changes and exemptions through the House.", source: S.finance2019 },
  { kind: "Committee", title: "Chairman, House Committee on Finance", body: "Leads the committee on revenue, taxation and fiscal policy since 15 July 2019, reappointed in July 2023.", source: S.committees2023 },
  { kind: "Committee", title: "Chairman, Committee on Anti-Corruption, National Ethics and Values", body: "Earlier chairmanship, with membership of Public Procurement, Public Accounts, Interior, Science and Technology, MDGs and the Petroleum Subsidy Probe committees.", source: S.wikipedia },
  { kind: "Bill", title: "NYSC Act amendment", body: "Proposed life insurance cover for National Youth Service Corps members.", source: S.wikipedia },
  { kind: "Bill", title: "Ban on sale of military uniforms", body: "A bill to prohibit the sale and use of military uniforms by civilians, citing security risks.", source: S.wikipedia },
  { kind: "Motion", title: "Closing illegal border routes", body: "Moved for the closure of over 1,400 illegal border routes to curb insurgency.", source: S.wikipedia },
];

/** Press coverage, newest first. */
export const PRESS: Source[] = [S.ticket2026, S.tinubuForms, S.mtef2026, S.tax2025, S.fish2024, S.nan2024, S.mtef2023, S.committees2023, S.echo2022, S.sunSmedan, S.sunMedical, S.schools2021, S.lights2020, S.finance2019, S.win2019];

/** The ten INEC registration areas (wards) of Ikeja LGA, code 11. */
export const AREAS = [
  { name: "Ikeja", body: "The state capital: Alausa and the Lagos State Secretariat, the airport, Computer Village, Allen Avenue and Opebi." },
  { name: "Ojodu LCDA", body: "Ojodu, Agidingbi, Omole and Ogba. Hon. Faleke was its pioneer Executive Secretary and two-term chairman." },
  { name: "Onigbongbo LCDA", body: "Onigbongbo and its neighbouring communities, carved out of Ikeja Local Government, home to some of the constituency's oldest settlements." },
];
