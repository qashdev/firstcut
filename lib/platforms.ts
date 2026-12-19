// Our own catalogue of job platforms. The AI can only choose from these IDs,
// so it cannot invent a platform. Prices are described in general terms only.

export type Platform = {
  id: string;
  name: string;
  bestFor: string;
  regions: string;
  seniority: string;
  cost: string;
  tip: string;
};

export const PLATFORMS: Platform[] = [
  { id: "linkedin", name: "LinkedIn Jobs", bestFor: "Professional and white-collar roles, passive candidates", regions: "Global", seniority: "Mid to senior", cost: "Free basic post; paid promotion", tip: "Post from a real recruiter profile and share it in relevant groups; people trust a named poster." },
  { id: "indeed", name: "Indeed", bestFor: "High-volume roles and active job seekers", regions: "US, UK, India and most markets", seniority: "Entry to mid", cost: "Free organic post; paid sponsorship", tip: "Put the pay range and location in the title area; Indeed searchers filter heavily on both." },
  { id: "ziprecruiter", name: "ZipRecruiter", bestFor: "US small and mid-size businesses, sales and service roles", regions: "US", seniority: "Entry to mid", cost: "Paid", tip: "Use its screening questions for licences so unqualified applicants filter themselves out." },
  { id: "glassdoor", name: "Glassdoor", bestFor: "Employer-brand-sensitive roles where reviews matter", regions: "US, UK, Europe", seniority: "Mid to senior", cost: "Paid (shares listings with Indeed)", tip: "Answer recent reviews before posting; candidates read them next to your job." },
  { id: "naukri", name: "Naukri", bestFor: "Roles based in India across most industries", regions: "India", seniority: "All levels", cost: "Paid", tip: "Use exact skill keywords; recruiters and candidates search Naukri by keyword." },
  { id: "instahyre", name: "Instahyre", bestFor: "Tech and product roles in India", regions: "India", seniority: "Mid to senior", cost: "Paid", tip: "Keep the post short and lead with the tech stack and team." },
  { id: "internshala", name: "Internshala", bestFor: "Internships and fresher roles", regions: "India", seniority: "Intern and entry", cost: "Free and paid options", tip: "State the stipend and whether it is remote; both drive applications." },
  { id: "wellfound", name: "Wellfound", bestFor: "Startup roles, especially engineering and product", regions: "Global, strongest in US", seniority: "All levels", cost: "Free basic; paid tools", tip: "Show salary and equity ranges; listings without them get far fewer applicants." },
  { id: "dev-communities", name: "GitHub and developer communities", bestFor: "Engineering roles where public work matters", regions: "Global", seniority: "Mid to senior", cost: "Mostly free", tip: "Link to real code or an engineering blog; developers respond to substance, not slogans." },
  { id: "chat-groups", name: "WhatsApp and Telegram groups", bestFor: "Local, regional or community hiring through trusted groups", regions: "India, Southeast Asia, Latin America and others", seniority: "Entry to mid", cost: "Free", tip: "Use the short version and ask group admins first; unannounced posts get removed." },
  { id: "referrals", name: "Employee referrals", bestFor: "Any role, especially hard-to-fill or trust-based ones", regions: "Global", seniority: "All levels", cost: "Free, or a referral bonus", tip: "Send your team the short version with one line on who would be a great fit." },
  { id: "industry-associations", name: "Industry associations and their job boards", bestFor: "Licensed or specialist roles (for example mortgage, finance, healthcare)", regions: "Depends on the association", seniority: "Mid to senior", cost: "Often members-only or paid", tip: "Mortgage roles: look at state mortgage associations and national mortgage professional groups, where licensed loan officers already gather." },
  { id: "university-boards", name: "University career boards", bestFor: "Graduate programmes and entry-level roles", regions: "Global", seniority: "Intern and entry", cost: "Usually free", tip: "Time the post with the hiring season and name the training you offer." },
];

export const PLATFORM_IDS = PLATFORMS.map((p) => p.id);

export function getPlatform(id: string): Platform | undefined {
  return PLATFORMS.find((p) => p.id === id);
}
