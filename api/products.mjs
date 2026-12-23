
const CATEGORIES = [
  {
    slug: "pouches",
    name: "Pouches",
    query: "pastel stationery pencil case pouch",
    names: ["Little Cloud Pouch", "Sunday Sketch Pouch", "Pastel Dreams Case", "The Daydream Keeper", "Sweet Pea Pencil Case", "Cloud Nine Pouch", "Doodle Buddy Case", "The Pink Parcel", "Little Things Pouch", "Happy Desk Companion"],
    prices: [199, 220, 185, 210, 175, 230, 195, 215, 180, 205]
  },
  {
    slug: "pencils",
    name: "Pencils",
    query: "colourful pastel pencils stationery",
    names: ["Pastel Pencil Set", "The Colour Club", "Little Sketch Pencils", "Dreamy Doodle Set", "Sunday Pastels", "Happy Lines", "Soft Hues Pencil Set", "Colour Me Happy", "The Tiny Artist Set", "Daydream Pencils"],
    prices: [45, 55, 40, 65, 50, 60, 45, 70, 55, 50]
  },
  {
    slug: "scissors",
    name: "Scissors",
    query: "cute craft scissors stationery aesthetic",
    names: ["Minty Snips", "Lavender Little Scissors", "The Craft Club", "Tiny Cutie Scissors", "Pastel Snippers", "Happy Cuts", "Little Maker Scissors", "Soft Colour Snips", "Doodle Scissors", "The Creative Pair"],
    prices: [45, 55, 50, 60, 45, 65, 55, 50, 60, 45]
  },
  {
    slug: "highlighters",
    name: "Highlighters",
    query: "pastel highlighter markers stationery",
    names: ["The Soft Glow Set", "Peachy Highlighters", "Pastel Pop Markers", "Sunday Glow", "Little Rainbow Set", "Dream Notes Markers", "Soft Focus Highlighters", "The Colour Edit", "Happy Hues", "Cloud Nine Markers"],
    prices: [60, 75, 65, 80, 55, 70, 85, 60, 75, 65]
  },
  {
    slug: "staplers",
    name: "Staplers",
    query: "cute pastel mini stapler desk stationery",
    names: ["Little Pink Stapler", "Cloud Blue Stapler", "Mini Desk Buddy", "Pastel Paper Press", "The Tiny Stapler", "Sweet Desk Stapler", "Little Office Friend", "Soft Pink Press", "Doodle Desk Tool", "Happy Paper Stapler"],
    prices: [65, 70, 60, 75, 65, 80, 70, 65, 75, 60]
  },
  {
    slug: "pens",
    name: "Pens",
    query: "pastel aesthetic colourful stationery pens",
    names: ["The Daydream Pen Set", "Berry Sweet Pens", "Pastel Scribbles", "Little Notes Pen Set", "The Happy Writer", "Soft Colour Collection", "Sunday Writing Set", "Doodle Days", "Peachy Pen Set", "The Everyday Edit"],
    prices: [75, 85, 90, 80, 95, 75, 100, 85, 90, 80]
  },
  {
    slug: "notebooks",
    name: "Notebooks",
    query: "pastel aesthetic notebook journal stationery",
    names: ["Sunday Notes Journal", "The Little Idea Book", "Pink Daydream Notebook", "Cloud Paper Journal", "A Fresh Page", "Little Moments Notebook", "The Doodle Diary", "Soft Hues Journal", "Happy Thoughts Notebook", "The Daily Scribble"],
    prices: [120, 145, 130, 150, 110, 135, 160, 125, 140, 155]
  }
];

function trackedUrl(url) {
  const result = new URL(url);
  result.searchParams.set("utm_source", "doodle_and_daydream");
  result.searchParams.set("utm_medium", "referral");
  return result.toString();
}

export default {
  async fetch(request) {
    if (request.method !== "GET") {
      return Response.json(
        { error: "Method not allowed" },
        { status: 405 }
      );
    }

    const accessKey = process.env.UNSPLASH_ACCESS_KEY;

    if (!accessKey) {
      return Response.json(
        { error: "Unsplash API key is not configured." },
        { status: 500 }
      );
    }

    try {
      const results = await Promise.all(
        CATEGORIES.map(async category => {
          const endpoint = new URL(
            "https://api.unsplash.com/search/photos"
          );

          endpoint.searchParams.set("query", category.query);
          endpoint.searchParams.set("per_page", "10");
          endpoint.searchParams.set("orientation", "squarish");
          endpoint.searchParams.set("content_filter", "high");

          const response = await fetch(endpoint, {
            headers: {
              Authorization: `Client-ID ${accessKey}`,
              "Accept-Version": "v1"
            }
          });

          if (!response.ok) {
            throw new Error(
              `Unsplash returned ${response.status} for ${category.name}`
            );
          }

          const data = await response.json();

          return (data.results || []).map((photo, index) => ({
            id: `${category.slug}-${photo.id}`,
            name: category.names[index],
            category: category.name,
            categorySlug: category.slug,
            price: category.prices[index],
            image: photo.urls.small,
            alt: photo.alt_description || category.name,
            photographer: photo.user.name,
            photographerUrl: trackedUrl(photo.user.links.html),
            photoUrl: trackedUrl(photo.links.html)
          }));
        })
      );

      const products = results.flat();

      return Response.json(
        {
          products,
          categories: CATEGORIES.map(({ slug, name }) => ({
            slug,
            name
          }))
        },
        {
          headers: {
            "Cache-Control":
              "public, s-maxage=86400, stale-while-revalidate=604800"
          }
        }
      );

    } catch (error) {
      console.error("Catalogue error:", error);

      return Response.json(
        { error: "Unable to load the catalogue. Please try again." },
        { status: 502 }
      );
    }
  }
};
