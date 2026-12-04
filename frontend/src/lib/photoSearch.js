// Finds a photo for a dish by name, so an admin does not have to hunt for an image link.
//
// It searches Wikipedia for the name and takes the lead photo of the first article that
// has one. Only freely licensed images are returned (pilicense=free), and no API key is
// needed. The call goes straight from the admin's browser to Wikipedia.
//
// Resolves to an image URL, or null if nothing was found or Wikipedia could not be reached.
export async function findDishPhoto(name) {
  const query = String(name ?? '').trim();
  if (!query) return null;

  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*', // lets a browser on another site read the answer
    generator: 'search',
    gsrsearch: query,
    gsrlimit: '5',
    prop: 'pageimages',
    piprop: 'thumbnail',
    pithumbsize: '800',
    pilicense: 'free',
  });

  try {
    const res = await fetch(`https://en.wikipedia.org/w/api.php?${params}`);
    if (!res.ok) return null;
    const json = await res.json();
    const pages = Object.values(json.query?.pages ?? {}).sort((a, b) => a.index - b.index);
    // Skip logos and diagrams (SVG files), which are never a photo of food.
    const hit = pages.find((p) => p.thumbnail?.source && !/\.svg/i.test(p.thumbnail.source));
    return hit ? hit.thumbnail.source.split('?')[0] : null;
  } catch {
    return null;
  }
}
