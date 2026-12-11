type SiteConfig = {
  site_domain: string;
  site_name: string;
  site_description: string;
  site_logo: string;
};

export const siteConfig: SiteConfig = {
  site_name: "Farm2Hope",
  site_description:
    "Empowering growers and enhancing health through innovative agritech, therapeutic gardening, and sustainable social enterprise.",
  site_domain:
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://community.farm2hope.com",
  site_logo:
    "https://farm2hope.com/wp-content/uploads/2022/07/Farm2hope_logo-tp-300x128.png",
};
