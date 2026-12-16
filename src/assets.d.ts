/* An imported photo is its address: next.config.ts makes "*.webp" a plain asset (as Vite does for the print tools). */
declare module "*.webp" {
  const address: string;
  export default address;
}
