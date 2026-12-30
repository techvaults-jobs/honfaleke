import { cn } from "@/lib/utils";

const LICENCES = {
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "Public domain": "https://creativecommons.org/publicdomain/mark/1.0/",
} as const;

type Credit = { author: string; source: string; licence?: keyof typeof LICENCES; via?: string };

/** Credit line for openly licensed photos (CC BY-SA asks for author, licence and source). */
export function PhotoCredit({ author, source, licence = "CC BY-SA 4.0", via = "Wikimedia Commons", className }: Credit & { className?: string }) {
  return (
    <p className={cn("text-[10px] leading-tight text-white/60", className)}>
      Photo: {author},{" "}
      <a href={LICENCES[licence]} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">{licence}</a>, via{" "}
      <a href={source} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">{via}</a>
    </p>
  );
}

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;

export const CREDITS = {
  pollingUnit: { author: "Ibukun Emiola", source: commons("Area_shot_of_polling_units.jpg") },
  inecRegister: { author: "Iyusuf615", source: commons("Voters_Checking_their_names_in_INEC_official_list_at_Pantami,_Gombe.jpg") },
  canoe: { author: "Kaizenify", source: commons("Canoe_monument,_Ikeja.jpg") },
  computerVillage: { author: "Lightfast Media", source: commons("Computer_Village,_Ikeja,_Lagos.jpg") },
  computerVillageStreet: { author: "Godmyhelper", source: commons("A_section_of_computer_village_ikeja,Lagos_state.jpg") },
  cityMall: { author: "Beendy234", source: commons("Ikeja_City_Mall_Alausa.jpg") },
  bridge: { author: "Oludeleadewalephotography", source: commons("Ikeja_Bridge.jpg") },
  airport: { author: "Sm105", source: commons("MMIA_Intl_Terminal_2019.jpg") },
  eyo: { author: "Oludeleadewalephotography", source: commons("Eyo_Masquerade_Monument.jpg"), licence: "CC BY-SA 3.0" },
  substation: { author: "Godmyhelper", source: commons("Ikeja_Electric_sub-station,Alausa,Lagos.jpg") },
  junction: { author: "Danidamiobi", source: commons("A_junction_in_Ikeja_Lagos.jpg") },
  patrol: { author: "Oritsetsemaye Jemide", source: commons("Ikeja_Lagos.jpg") },
  busStop: { author: "Kaizenify", source: commons("Ikeja_Along.jpg"), licence: "Public domain" },
} satisfies Record<string, Credit>;

/** Portraits are press photographs until the office supplies its own. */
export const PORTRAIT_CREDITS = {
  portrait: { outlet: "Echo News", url: "https://echonews.ng/faleke-transforms-ikeja-with-constituency-projects/" },
  chamber: { outlet: "Daily Post Nigeria, via Gazette", url: "https://gazettengr.com/faleke-distributes-empowerment-items-patrol-vehicles-others-to-constituents/" },
};
