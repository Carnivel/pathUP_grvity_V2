import Link from "next/link";

function getCategoryName(guide) {
  if (!guide.category) return "Guide";
  return typeof guide.category === "string" ? guide.category : guide.category.name;
}

function getDateValue(guide) {
  return guide.published_at || guide.publishDate || Date.now();
}

function getFeaturedImage(guide) {
  return guide.featured_image || guide.featuredImage || "";
}

function getReadingTime(guide) {
  return guide.reading_time || guide.readingTime || "5 min read";
}

export default function FeaturedGuides({ guides }) {
  if (!guides || guides.length === 0) return null;

  const featured = guides[0];
  const others = guides.slice(1, 3);
  const featuredImg = getFeaturedImage(featured);

  return (
    <section className="mb-16">
      <h2 className="text-3xl font-bold text-gray-900 mb-8 tracking-tight">Featured Guides</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Link
          href={`/guides/${featured.slug}`}
          className="group flex flex-col h-full bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl border border-gray-100 transition-all duration-300"
        >
          <div className="relative aspect-video w-full overflow-hidden bg-[#f6f1e5]">
            {featuredImg && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={featuredImg}
                alt={featured.featured_image_alt || featured.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            )}
            <div className="absolute top-4 left-4">
              <span className="bg-[#1f3d2b] text-white text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wide">
                {getCategoryName(featured)}
              </span>
            </div>
          </div>
          <div className="p-8 flex flex-col flex-grow justify-between">
            <div>
              <div className="flex items-center text-sm text-gray-500 mb-4 gap-4">
                <span>
                  {new Date(getDateValue(featured)).toLocaleDateString("en-IN", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                <span className="flex items-center gap-1">{getReadingTime(featured)}</span>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 group-hover:text-[#1f3d2b] transition-colors mb-4 line-clamp-2">
                {featured.title}
              </h3>
              <p className="text-gray-600 leading-relaxed line-clamp-3">{featured.description}</p>
            </div>
            <div className="flex items-center gap-3 mt-6">
              {featured.author?.avatar && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={featured.author.avatar}
                  alt={featured.author.name}
                  className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
                />
              )}
              <span className="text-sm font-medium text-gray-900">
                {featured.author?.name || "PathUp Editorial"}
              </span>
            </div>
          </div>
        </Link>

        <div className="flex flex-col gap-6">
          {others.map((guide) => {
            const imgUrl = getFeaturedImage(guide);
            return (
              <Link
                key={guide.slug}
                href={`/guides/${guide.slug}`}
                className="group flex flex-col sm:flex-row h-full sm:h-[48%] bg-white rounded-2xl md:rounded-3xl overflow-hidden shadow-sm hover:shadow-lg border border-gray-100 transition-all duration-300"
              >
                <div className="relative w-full sm:w-2/5 aspect-video sm:aspect-auto h-48 sm:h-full overflow-hidden bg-[#f6f1e5]">
                  {imgUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={imgUrl}
                      alt={guide.featured_image_alt || guide.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                </div>
                <div className="p-6 flex flex-col justify-center w-full sm:w-3/5">
                  <div className="mb-2">
                    <span className="text-[#1f3d2b] text-xs font-bold uppercase tracking-wider">
                      {getCategoryName(guide)}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 group-hover:text-[#1f3d2b] transition-colors mb-2 line-clamp-2">
                    {guide.title}
                  </h3>
                  <div className="flex items-center text-xs text-gray-500 gap-3">
                    <span>
                      {new Date(getDateValue(guide)).toLocaleDateString("en-IN", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <span>•</span>
                    <span>{getReadingTime(guide)}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
