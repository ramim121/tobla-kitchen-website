import { CONTACT } from "../../content/site";
import { FacebookIcon } from "./Facebook";
import { InstagramIcon } from "./Instagram";
import { LinkedInIcon } from "./LinkedIn";

/** Tobla Kitchen's pages, in the order the site shows them (contact card, footer). */
export const SOCIALS = [
  { id: "facebook", name: "Facebook", href: CONTACT.facebook.href, Icon: FacebookIcon },
  { id: "instagram", name: "Instagram", href: CONTACT.instagram.href, Icon: InstagramIcon },
  { id: "linkedin", name: "LinkedIn", href: CONTACT.linkedin.href, Icon: LinkedInIcon },
] as const;
