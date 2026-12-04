export default function robots() {
    if (process.env.NEXT_PUBLIC_PATHUP_CORE_V2 === '1') {
        return { rules: { userAgent: '*', disallow: '/' } };
    }
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000'));
    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: ['/api/', '/private/', '/studio/', '/guides/preview/', '/preview/'],
        },
        sitemap: `${baseUrl}/sitemap.xml`,
    };
}
