/** The seller's description of one product photo (Product images → Image descriptions), else the product name. */
export function imageAlt(product: { name?: string; imageAlts?: { url: string; alt: string }[] } | null | undefined, url: string | undefined): string {
  const found = url ? product?.imageAlts?.find(a => a.url === url)?.alt : undefined;
  return (found && found.trim()) || product?.name || '';
}
