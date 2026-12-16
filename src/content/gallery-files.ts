/* The gallery's photo files: three widths of each dish (exported by scripts/export-photos.py), imported one by one so
   the bundler gives every file a cache-proof address. A new dish needs its three lines here, one line in the list
   below, and its entry in gallery.ts. */

import prawn720 from "../assets/gallery/prawn-720.webp";
import prawn1200 from "../assets/gallery/prawn-1200.webp";
import prawn1600 from "../assets/gallery/prawn-1600.webp";
import rui720 from "../assets/gallery/rui-720.webp";
import rui1200 from "../assets/gallery/rui-1200.webp";
import rui1600 from "../assets/gallery/rui-1600.webp";
import roast720 from "../assets/gallery/roast-720.webp";
import roast1200 from "../assets/gallery/roast-1200.webp";
import roast1600 from "../assets/gallery/roast-1600.webp";
import chickenCurry720 from "../assets/gallery/chicken-curry-720.webp";
import chickenCurry1200 from "../assets/gallery/chicken-curry-1200.webp";
import chickenCurry1600 from "../assets/gallery/chicken-curry-1600.webp";
import mutton720 from "../assets/gallery/mutton-720.webp";
import mutton1200 from "../assets/gallery/mutton-1200.webp";
import mutton1600 from "../assets/gallery/mutton-1600.webp";
import beef720 from "../assets/gallery/beef-720.webp";
import beef1200 from "../assets/gallery/beef-1200.webp";
import beef1600 from "../assets/gallery/beef-1600.webp";
import beefPotato720 from "../assets/gallery/beef-potato-720.webp";
import beefPotato1200 from "../assets/gallery/beef-potato-1200.webp";
import beefPotato1600 from "../assets/gallery/beef-potato-1600.webp";
import egg720 from "../assets/gallery/egg-720.webp";
import egg1200 from "../assets/gallery/egg-1200.webp";
import egg1600 from "../assets/gallery/egg-1600.webp";
import polao720 from "../assets/gallery/polao-720.webp";
import polao1200 from "../assets/gallery/polao-1200.webp";
import polao1600 from "../assets/gallery/polao-1600.webp";
import khichuri720 from "../assets/gallery/khichuri-720.webp";
import khichuri1200 from "../assets/gallery/khichuri-1200.webp";
import khichuri1600 from "../assets/gallery/khichuri-1600.webp";
import tehari720 from "../assets/gallery/tehari-720.webp";
import tehari1200 from "../assets/gallery/tehari-1200.webp";
import tehari1600 from "../assets/gallery/tehari-1600.webp";
import dal720 from "../assets/gallery/dal-720.webp";
import dal1200 from "../assets/gallery/dal-1200.webp";
import dal1600 from "../assets/gallery/dal-1600.webp";
import moongDal720 from "../assets/gallery/moong-dal-720.webp";
import moongDal1200 from "../assets/gallery/moong-dal-1200.webp";
import moongDal1600 from "../assets/gallery/moong-dal-1600.webp";
import bharta720 from "../assets/gallery/bharta-720.webp";
import bharta1200 from "../assets/gallery/bharta-1200.webp";
import bharta1600 from "../assets/gallery/bharta-1600.webp";
import lalShak720 from "../assets/gallery/lal-shak-720.webp";
import lalShak1200 from "../assets/gallery/lal-shak-1200.webp";
import lalShak1600 from "../assets/gallery/lal-shak-1600.webp";
import okra720 from "../assets/gallery/okra-720.webp";
import okra1200 from "../assets/gallery/okra-1200.webp";
import okra1600 from "../assets/gallery/okra-1600.webp";
import mixedVeg720 from "../assets/gallery/mixed-veg-720.webp";
import mixedVeg1200 from "../assets/gallery/mixed-veg-1200.webp";
import mixedVeg1600 from "../assets/gallery/mixed-veg-1600.webp";
import korola720 from "../assets/gallery/korola-720.webp";
import korola1200 from "../assets/gallery/korola-1200.webp";
import korola1600 from "../assets/gallery/korola-1600.webp";
import polaoPlatter720 from "../assets/gallery/polao-platter-720.webp";
import polaoPlatter1200 from "../assets/gallery/polao-platter-1200.webp";
import polaoPlatter1600 from "../assets/gallery/polao-platter-1600.webp";
import khichuriPlatter720 from "../assets/gallery/khichuri-platter-720.webp";
import khichuriPlatter1200 from "../assets/gallery/khichuri-platter-1200.webp";
import khichuriPlatter1600 from "../assets/gallery/khichuri-platter-1600.webp";
import bhartaPlatter720 from "../assets/gallery/bharta-platter-720.webp";
import bhartaPlatter1200 from "../assets/gallery/bharta-platter-1200.webp";
import bhartaPlatter1600 from "../assets/gallery/bharta-platter-1600.webp";
import fishPlatter720 from "../assets/gallery/fish-platter-720.webp";
import fishPlatter1200 from "../assets/gallery/fish-platter-1200.webp";
import fishPlatter1600 from "../assets/gallery/fish-platter-1600.webp";

/** dish key → the addresses of its files at 720, 1200 and 1600 px wide */
export const GALLERY_FILES: Record<string, Record<720 | 1200 | 1600, string>> = {
  prawn: { 720: prawn720, 1200: prawn1200, 1600: prawn1600 },
  rui: { 720: rui720, 1200: rui1200, 1600: rui1600 },
  roast: { 720: roast720, 1200: roast1200, 1600: roast1600 },
  "chicken-curry": { 720: chickenCurry720, 1200: chickenCurry1200, 1600: chickenCurry1600 },
  mutton: { 720: mutton720, 1200: mutton1200, 1600: mutton1600 },
  beef: { 720: beef720, 1200: beef1200, 1600: beef1600 },
  "beef-potato": { 720: beefPotato720, 1200: beefPotato1200, 1600: beefPotato1600 },
  egg: { 720: egg720, 1200: egg1200, 1600: egg1600 },
  polao: { 720: polao720, 1200: polao1200, 1600: polao1600 },
  khichuri: { 720: khichuri720, 1200: khichuri1200, 1600: khichuri1600 },
  tehari: { 720: tehari720, 1200: tehari1200, 1600: tehari1600 },
  dal: { 720: dal720, 1200: dal1200, 1600: dal1600 },
  "moong-dal": { 720: moongDal720, 1200: moongDal1200, 1600: moongDal1600 },
  bharta: { 720: bharta720, 1200: bharta1200, 1600: bharta1600 },
  "lal-shak": { 720: lalShak720, 1200: lalShak1200, 1600: lalShak1600 },
  okra: { 720: okra720, 1200: okra1200, 1600: okra1600 },
  "mixed-veg": { 720: mixedVeg720, 1200: mixedVeg1200, 1600: mixedVeg1600 },
  korola: { 720: korola720, 1200: korola1200, 1600: korola1600 },
  "polao-platter": { 720: polaoPlatter720, 1200: polaoPlatter1200, 1600: polaoPlatter1600 },
  "khichuri-platter": { 720: khichuriPlatter720, 1200: khichuriPlatter1200, 1600: khichuriPlatter1600 },
  "bharta-platter": { 720: bhartaPlatter720, 1200: bhartaPlatter1200, 1600: bhartaPlatter1600 },
  "fish-platter": { 720: fishPlatter720, 1200: fishPlatter1200, 1600: fishPlatter1600 },
};
