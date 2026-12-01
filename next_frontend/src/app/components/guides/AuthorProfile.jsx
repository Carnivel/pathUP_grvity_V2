export default function AuthorProfile({ author }) {
  if (!author || !author.name) return null;

  return (
    <div className="mt-12 mb-12 p-8 bg-gradient-to-br from-[#e8dcc4] to-[#fcf9f2] rounded-2xl border border-[#d9cbb0] flex flex-col md:flex-row items-center md:items-start gap-6 shadow-sm">
      {author.avatar ? (
        <div className="flex-shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={author.avatar}
            alt={author.name}
            width={80}
            height={80}
            className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-md"
          />
        </div>
      ) : (
        <div className="w-16 h-16 rounded-full bg-[#1f3d2b] text-white font-bold text-xl flex items-center justify-center flex-shrink-0">
          {author.name.slice(0, 1).toUpperCase()}
        </div>
      )}
      <div className="text-center md:text-left">
        <h4 className="text-lg font-bold text-gray-900 mb-1">Written by {author.name}</h4>
        {author.role_title && (
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1f3d2b] mb-1">
            {author.role_title}
          </p>
        )}
        {author.bio && <p className="text-gray-600 text-base leading-relaxed">{author.bio}</p>}
      </div>
    </div>
  );
}
