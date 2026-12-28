/**
 * The shelf: design resources, links and other things worth keeping.
 *
 * ── Adding something ────────────────────────────────────────────────
 * Add one line to `links` below and push. That is the whole of it:
 *
 *   { title: "Fontshare", url: "https://www.fontshare.com", folder: "Type/Free", note: "Good free faces", added: "2026-12-08" },
 *
 *   title   what it is called
 *   url     where it lives
 *   folder  where it sits, as a path. "Type/Free" is a folder called
 *           Free inside one called Type. A folder that does not exist
 *           yet is made by being named, so there is nothing to set up.
 *   note    what it is, in a few words: it shows under the title
 *   added   optional: the day it went on, as YYYY-MM-DD. Links added
 *           in the last week of the newest date get a dot.
 *
 * Folders are shown in the order they first appear in this list, and
 * links inside a folder in the order they are written.
 *
 * ── Private folders ─────────────────────────────────────────────────
 * `privateFolders` are shown on the shelf with a lock and no way in.
 * Only their names are listed: this file is public, so anything you do
 * not want seen does not go in it at all.
 */

export type ShelfLink = {
  title: string;
  url: string;
  folder: string;
  note?: string;
  added?: string;
};

export const links: ShelfLink[] = [
  /* Design resources */
  { title: "Curated", url: "https://www.curated.design/", folder: "Design resources/Galleries", note: "Gallery of live websites to learn from" },
  { title: "Mobbin: finance apps", url: "https://mobbin.com/browse/ios/apps?filter=appCategories.Finance", folder: "Design resources/Galleries", note: "Real screens from iOS finance apps" },
  { title: "Nicely Done", url: "https://nicelydone.club/", folder: "Design resources/Galleries", note: "Screens and flows from SaaS products" },
  { title: "Typographic Posters", url: "https://www.typographicposters.com/", folder: "Design resources/Galleries", note: "Archive of typographic poster design" },
  { title: "Cargo Community", url: "https://cargo.site/community/all", folder: "Design resources/Galleries", note: "Sites people built on Cargo" },
  { title: "Arkives", url: "https://www.arkives.club/", folder: "Design resources/Galleries", note: "A curated design archive" },
  { title: "Siteinspire", url: "https://www.siteinspire.com", folder: "Design resources/Galleries", note: "Gallery of well-made websites", added: "2026-12-28" },
  { title: "SaaSFrame", url: "https://www.saasframe.io", folder: "Design resources/Galleries", note: "Screens and pages from SaaS products", added: "2026-12-28" },
  { title: "Navbar Gallery", url: "https://www.navbar.gallery", folder: "Design resources/Galleries", note: "Navigation bars, collected", added: "2026-12-28" },
  { title: "Slidshift", url: "https://slidshift.com", folder: "Design resources/Galleries", note: "A library of designed slides", added: "2026-12-28" },
  { title: "Typewolf", url: "https://www.typewolf.com", folder: "Design resources/Type", note: "Typefaces in use, and what goes with them", added: "2026-12-28" },
  { title: "Uncut", url: "https://uncut.wtf", folder: "Design resources/Type", note: "Open-source typefaces, curated", added: "2026-12-28" },
  { title: "Colorable", url: "https://colorable.jxnblk.com/4f4df8/feefd5", folder: "Design resources/Colour", note: "Check the contrast of a colour pair" },
  { title: "Color Review", url: "https://color.review/", folder: "Design resources/Colour", note: "Contrast and legibility checker" },
  { title: "Poline", url: "https://meodai.github.io/poline/", folder: "Design resources/Colour", note: "Palettes from points on a colour wheel" },
  { title: "Design books, Anton Repponen", url: "https://space.repponen.com/designbooks/", folder: "Design resources/Books", note: "A designer's shelf of design books" },
  { title: "Read.cv", url: "https://read.cv/explore", folder: "Design resources/Community", note: "Profiles and work from designers" },
  { title: "Metalabel", url: "https://www.metalabel.com/", folder: "Design resources/Community", note: "Release creative work with others" },
  { title: "My Are.na channels", url: "https://www.are.na/karima-a/channels", folder: "Design resources/Community", note: "Where I collect things" },
  { title: "Design Team of One", url: "https://designteamofone.com/", folder: "Design resources/Reading", note: "Notes on working as a lone designer" },
  { title: "Mindful Design Technologist", url: "https://mindfuldesigntechnologist.xyz/", folder: "Design resources/Reading", note: "Conscious design, books to read" },
  { title: "Ksawery Komputery", url: "https://ksawerykomputery.com/works/", folder: "Design resources/People", note: "Generative and creative-code works" },
  { title: "Eric Li", url: "https://eric.young.li/", folder: "Design resources/People", note: "Designer and engineer who teaches" },

  /* Inspiration */
  { title: "Yihui Hu", url: "https://www.yihui.work/", folder: "Inspiration/Portfolios", note: "Designer's personal site" },
  { title: "Maria Wisa", url: "https://www.mariawisadesign.com/", folder: "Inspiration/Portfolios", note: "Designer's portfolio" },
  { title: "Thuan Phung", url: "https://www.thuanphung.com/", folder: "Inspiration/Portfolios", note: "Design technologist in New York" },
  { title: "Morgan Light", url: "https://morganlight.com/", folder: "Inspiration/Portfolios", note: "Designer's portfolio" },
  { title: "Jaeyou Chung", url: "https://jaeyouchung.com/", folder: "Inspiration/Portfolios", note: "Graphic designer at COLLINS" },
  { title: "Jackie", url: "https://www.jackie.foo/", folder: "Inspiration/Portfolios", note: "Designer's portfolio" },
  { title: "Natalie Almosa", url: "https://nataliealmosa.ca/", folder: "Inspiration/Portfolios", note: "Product designer" },
  { title: "Celine Nguyen", url: "https://celinenguyen.com/", folder: "Inspiration/Portfolios", note: "Software designer who writes" },
  { title: "Esther Pak", url: "https://www.estherypak.com/", folder: "Inspiration/Portfolios", note: "Product designer at Google, NYC" },
  { title: "Adam Ho", url: "https://www.adamho.com/", folder: "Inspiration/Portfolios", note: "Independent design studio, Queens" },
  { title: "Joseph Zhang", url: "https://joseph.cv/", folder: "Inspiration/Portfolios", note: "Interaction designer, authoring tools" },
  { title: "Holly Li", url: "https://www.thisishollyli.com/", folder: "Inspiration/Portfolios", note: "Designer's personal site" },
  { title: "Daniel Park", url: "https://itsdpark.com/", folder: "Inspiration/Portfolios", note: "Product and interaction designer" },
  { title: "Jason Kim", url: "https://www.jasonkim.me/", folder: "Inspiration/Portfolios", note: "Product designer in San Francisco" },
  { title: "Callie Mc", url: "https://calliemc.com/", folder: "Inspiration/Portfolios", note: "Designer's portfolio and links" },
  { title: "Anton Repponen", url: "https://repponen.com/", folder: "Inspiration/Portfolios", note: "Interaction designer in New York" },
  { title: "Om Nagarkar", url: "https://www.omnagarkar.com/", folder: "Inspiration/Portfolios", note: "Product designer and design engineer" },
  { title: "Paco Lui", url: "https://www.pacolui.com/", folder: "Inspiration/Portfolios", note: "Product designer in Toronto" },
  { title: "Natasha Tenggoro", url: "https://tash.work/info", folder: "Inspiration/Portfolios", note: "Product designer in Toronto" },
  { title: "Jackie Hu", url: "https://jackiehu.design/", folder: "Inspiration/Portfolios", note: "Product designer in Paris" },
  { title: "Jun Oh Koo", url: "https://www.junohkoo.com/", folder: "Inspiration/Portfolios", note: "Design engineer" },
  { title: "Ricky Zhang", url: "https://rickyzhang.me/", folder: "Inspiration/Portfolios", note: "Design engineer, systems and writing" },
  { title: "Rauno Freiberg", url: "https://rauno.me/", folder: "Inspiration/Portfolios", note: "Design engineer, craft and detail" },
  { title: "Jackie Zhang", url: "https://jackiezhang.co.za/", folder: "Inspiration/Portfolios", note: "Product designer in Cape Town" },
  { title: "Lydia Shan", url: "https://www.lydiashan.com/", folder: "Inspiration/Portfolios", note: "Product designer who builds" },
  { title: "Aileen", url: "https://www.aileenis.online/", folder: "Inspiration/Portfolios", note: "A designer's digital diary" },
  { title: "Nancy Chen", url: "https://www.nancychen.xyz/", folder: "Inspiration/Portfolios", note: "Design and vibe-coded experiments" },
  { title: "Jess Yin", url: "https://jessyin.world/projects", folder: "Inspiration/Portfolios", note: "Portfolio as a Finder window" },
  { title: "Nichy", url: "https://nichy.xyz/", folder: "Inspiration/Portfolios", note: "Designer's portfolio" },
  { title: "Jerry Di", url: "https://jerryddi.com/", folder: "Inspiration/Portfolios", note: "Designer building agents at Warp" },
  { title: "Brayden Petersen", url: "https://www.braydenpetersen.com/", folder: "Inspiration/Portfolios", note: "Design engineer" },
  { title: "Michelle Liu", url: "https://liumichelle.com/", folder: "Inspiration/Portfolios", note: "Product designer, Instagram and Apple" },
  { title: "MEK.txt", url: "https://www.mek.gallery/design", folder: "Inspiration/Portfolios", note: "Graphic design and type, Indonesia" },
  { title: "Iuri Reves", url: "https://ireves.com/", folder: "Inspiration/Portfolios", note: "Product designer in London" },
  { title: "John Bai", url: "https://bai.framer.website/", folder: "Inspiration/Portfolios", note: "Designer, Lyft, Dropbox, Plaid" },
  { title: "Sophia Manalo", url: "https://www.sophiamanalo.com/", folder: "Inspiration/Portfolios", note: "Product designer at GoFundMe" },
  { title: "Jimmy Lai", url: "https://jimmyl.ai/", folder: "Inspiration/Portfolios", note: "Developer, photos and books" },
  { title: "Leo Fu", url: "https://www.leofu.ca/", folder: "Inspiration/Portfolios", note: "Product designer" },
  { title: "Ryo Lu", url: "https://ryo.lu/", folder: "Inspiration/Portfolios", note: "Designer, playful personal site" },
  { title: "Danny Cheung", url: "https://www.dannyckm.com/", folder: "Inspiration/Portfolios", note: "Product designer in Toronto" },
  { title: "Josh Puckett", url: "https://joshpuckett.me/", folder: "Inspiration/Portfolios", note: "Designer and interface craftsman" },
  { title: "RoseOS", url: "https://www.rosekuan.com/roseos", folder: "Inspiration/Portfolios", note: "A designer's site as an OS" },
  { title: "Ani Krishnan: cache", url: "https://anikrisn.com/cache/", folder: "Inspiration/Portfolios", note: "A personal cache of finds" },
  { title: "Jade Rocha", url: "https://jaderocha.com/", folder: "Inspiration/Portfolios", note: "Product designer in Auckland" },
  { title: "Patricia Zhang", url: "https://patriciazhang.vercel.app/", folder: "Inspiration/Portfolios", note: "Designer, painter and jeweller" },
  { title: "Luiza Furdui", url: "https://luizafrd.com/", folder: "Inspiration/Portfolios", note: "Design, animation and code" },
  { title: "Royden So", url: "https://roydenso.com/", folder: "Inspiration/Portfolios", note: "Product and brand designer, NYC" },
  { title: "Megan Yap", url: "https://meganyap.me/home", folder: "Inspiration/Portfolios", note: "Design engineer" },
  { title: "Nick Pyl: explorations", url: "https://nickpyl.space/explorations", folder: "Inspiration/Portfolios", note: "Design explorations" },
  { title: "Lily Yi Li", url: "https://lilyyili.com/", folder: "Inspiration/Portfolios", note: "Designer across fashion and space" },
  { title: "Jonas Willett", url: "https://jonasw.xyz/", folder: "Inspiration/Portfolios", note: "Builder, projects and writing" },
  { title: "Jenn Choi", url: "https://jennwchoi.com/#work", folder: "Inspiration/Portfolios", note: "Product designer who codes" },
  { title: "Benjamin Uribe", url: "https://www.benjaminuribe.com/", folder: "Inspiration/Portfolios", note: "Software designer in LA" },
  { title: "Rémy Godet", url: "https://remygodet.fr/", folder: "Inspiration/Portfolios", note: "Designer at Anagram, Paris" },
  { title: "Wilson Chen", url: "https://www.wilsonchenn.com/", folder: "Inspiration/Portfolios", note: "Software engineering student" },
  { title: "Caleb Wu", url: "https://www.calebwu.ca/", folder: "Inspiration/Portfolios", note: "Product designer" },
  { title: "Carolyn Qu", url: "https://www.qucarolyn.xyz/", folder: "Inspiration/Portfolios", note: "Researcher and engineer" },
  { title: "Muharrem Şenyıl", url: "https://senyil.com/", folder: "Inspiration/Portfolios", note: "Designer, runs deck.gallery" },
  { title: "Henry Zhu", url: "https://henryzoo.com/", folder: "Inspiration/Portfolios", note: "Developer, tools and writing" },
  { title: "Zack Lee", url: "https://www.wenquai.com/", folder: "Inspiration/Portfolios", note: "Engineer in New York" },
  { title: "Ash Herr: EMPOWA", url: "https://www.imempowa.com/", folder: "Inspiration/Portfolios", note: "Web artworks and resources" },
  { title: "Yihui Hu on Curated", url: "https://www.curated.design/articles/yihui-hu", folder: "Inspiration/Projects", note: "Interview and work" },
  { title: "Henesys, Yihui Hu", url: "https://www.yihui.work/works/henesys", folder: "Inspiration/Projects", note: "A project by Yihui Hu" },
  { title: "Ichigo–Ichie", url: "https://isapinheiro.com/ichigo-ichie", folder: "Inspiration/Projects", note: "Visual travel archive of Japan" },
  { title: "Brand identity, Hannah Meng", url: "https://hannah-meng.com/Brand-Identity", folder: "Inspiration/Projects", note: "Brand identity work" },
  { title: "Super, Joey Chu", url: "https://www.joeychu.com/super", folder: "Inspiration/Projects", note: "Super.com brand overhaul" },
  { title: "Bitkub, Nichy", url: "https://nichy.xyz/page/bitkub", folder: "Inspiration/Projects", note: "Bitkub case study" },
  { title: "Exa, Jerry Di", url: "https://jerryddi.com/work/exa", folder: "Inspiration/Projects", note: "Exa case study" },
  { title: "Polimeter, Cindy Ly", url: "https://www.cindyly.design/work/polimeter", folder: "Inspiration/Projects", note: "Tracking campaign promises" },
  { title: "Phia, Royden So", url: "https://roydenso.com/work/phia-the-current-(design-a-thon)", folder: "Inspiration/Projects", note: "Design-a-thon project" },
  { title: "Serendipity, Henry Zhu", url: "https://henryzoo.com/serendipity/#l3", folder: "Inspiration/Projects", note: "An essay on serendipity" },
  { title: "Norma", url: "https://driceroland.com/", folder: "Inspiration/Projects", note: "Scan-to-block object for apps" },
  { title: "Spline scene", url: "https://app.spline.design/file/45aa3a7b-65b8-41c0-94cc-7b23b3762025", folder: "Inspiration/Projects", note: "A 3D scene in Spline" },
  { title: "Cove X", url: "https://zest-chopper-a30.notion.site/Cove-X-34209a1767cc809490b6f4bd039d6c42", folder: "Inspiration/Projects", note: "A project page on Notion" },
  { title: "Halftone dots, Paper", url: "https://shaders.paper.design/halftone-dots", folder: "Inspiration/Projects", note: "Halftone dot shader" },
  { title: "Impasto shader, Bill Guo", url: "https://bestdesignsonx.com/loficosmos1/status/2076867314062946408", folder: "Inspiration/Projects", note: "Paint-like shader on Best Designs on X" },
  { title: "Moss Type", url: "https://moss-type.vercel.app/", folder: "Inspiration/Projects", note: "Minimal typing page" },
  { title: "Tennis, Ben Wang", url: "https://www.benwang.xyz/writings/tennis", folder: "Inspiration/Projects", note: "Essay on leaving tennis" },
  { title: "LA Breakfast Burrito Rankings", url: "https://labreakfastburrito.com/", folder: "Inspiration/Projects", note: "32 burritos, ranked" },
  { title: "Cotton Design", url: "https://cotton.design/about", folder: "Inspiration/Studios & products", note: "Studio for design, data and code" },
  { title: "Offsite", url: "https://www.off.site/services", folder: "Inspiration/Studios & products", note: "Talent agency for design teams" },
  { title: "Variant", url: "https://variant.com/", folder: "Inspiration/Studios & products", note: "Endless design options from an idea" },
  { title: "Retune", url: "https://www.retune.dev/#how-it-works", folder: "Inspiration/Studios & products", note: "Tweak UI in the browser for agents" },
  { title: "Shiori", url: "https://www.shiori.sh/", folder: "Inspiration/Studios & products", note: "Memory app for links and notes" },
  { title: "Design Meetup", url: "https://www.designmeetup.info/", folder: "Inspiration/Studios & products", note: "Community for early-career designers" },
  { title: "UI Kitchen", url: "https://www.uikitchen.dev/", folder: "Inspiration/Studios & products", note: "UI design resources" },
  { title: "F*cking Good Libraries", url: "https://fglibs.com/", folder: "Inspiration/Studios & products", note: "Creative dev tools and components" },
  { title: "Agentiquette", url: "https://www.agentiquette.dev/", folder: "Inspiration/Studios & products", note: "By Caleb Wu. Etiquette for working with AI agents" },
  { title: "Goodbooks", url: "https://www.goodbooks.io/", folder: "Inspiration/Galleries & archives", note: "Books recommended by makers" },
  { title: "Spotted in Prod: finance", url: "https://www.spottedinprod.com/category/finance", folder: "Inspiration/Galleries & archives", note: "UI details from finance apps" },
  { title: "Wall of Portfolios", url: "https://www.wallofportfolios.in/?company=All", folder: "Inspiration/Galleries & archives", note: "Designer portfolios, by company" },
  { title: "Natural Selection", url: "https://www.naturalselection.so/", folder: "Inspiration/Galleries & archives", note: "A gallery of favourite products" },
  { title: "Artefak Kita", url: "https://www.artefakkita.com/", folder: "Inspiration/Galleries & archives", note: "Vintage Indonesian art and posters" },
  { title: "Chia's blog", url: "https://chias.blog/about/", folder: "Inspiration/Galleries & archives", note: "A personal blog" },
  { title: "noireservoir shelf", url: "https://www.noireservoir.space/shelf", folder: "Inspiration/Galleries & archives", note: "The shelf that started this one" },

  /* Learnings */
  { title: "Humane by Design", url: "https://humanebydesign.com/", folder: "Learnings/Guides & reading", note: "Principles for humane tech" },
  { title: "Laws of UX", url: "https://lawsofux.com/", folder: "Learnings/Guides & reading", note: "UX principles, illustrated" },
  { title: "People + AI Guidebook", url: "https://pair.withgoogle.com/guidebook/", folder: "Learnings/Guides & reading", note: "Google's guide to designing with AI" },
  { title: "Shape of AI: follow-up", url: "https://www.shapeof.ai/patterns/follow-up", folder: "Learnings/Guides & reading", note: "UX patterns for AI products" },
  { title: "Google Design", url: "https://design.google/", folder: "Learnings/Guides & reading", note: "Google's design stories and guides" },
  { title: "Growth.Design case studies", url: "https://growth.design/case-studies", folder: "Learnings/Guides & reading", note: "Product psychology as comics" },
  { title: "Psychology A–Z", url: "https://delightyourusers.com/psychology", folder: "Learnings/Guides & reading", note: "Behavioural effects in UX" },
  { title: "Product teardowns", url: "https://simran-pm.medium.com/in-the-context-of-apps-and-websites-a-product-teardown-refers-to-the-process-of-analyzing-and-f2abe546d8f3", folder: "Learnings/Guides & reading", note: "How to take a product apart" },
  { title: "Degreeless Design", url: "https://www.degreeless.design/", folder: "Learnings/Guides & reading", note: "Learning design without a degree" },
  { title: "Craft gets you noticed, thinking gets you hired", url: "https://lnkd.in/p/giw_C9KA", folder: "Learnings/Guides & reading", note: "André Augusto, on LinkedIn", added: "2026-12-28" },
  { title: "Design Strategies", url: "https://getdesignstrategies.com/", folder: "Learnings/Guides & reading", note: "Design strategy resources" },
  { title: "Design Engineering 101", url: "https://www.designdisciplin.com/p/design-engineering-101", folder: "Learnings/Guides & reading", note: "Guide to design engineering" },
  { title: "Seeing <—> Making", url: "https://www.inventorypress.com/product/seeing-making-room-for-thought", folder: "Learnings/Guides & reading", note: "Book: Room for Thought" },
  { title: "Coding for Designers", url: "https://codingfordesignersbook.com/", folder: "Learnings/Guides & reading", note: "Book teaching JavaScript basics" },
  { title: "Illustration.lol", url: "https://www.illustration.lol/", folder: "Learnings/Guides & reading", note: "Editorial illustrations and illustrators" },
  { title: "Playground", url: "https://playground-3t3.pages.dev/", folder: "Learnings/Guides & reading", note: "A playground of experiments" },
  { title: "Codecademy", url: "https://www.codecademy.com/learn", folder: "Learnings/Courses & tutorials", note: "Learn to code, step by step" },
  { title: "Amplitude Experiment", url: "https://academy.amplitude.com/getting-started-with-amplitude-experiment", folder: "Learnings/Courses & tutorials", note: "Getting started with A/B tests" },
  { title: "Femke's course", url: "https://www.femke.design/course", folder: "Learnings/Courses & tutorials", note: "Product strategy for designers" },
  { title: "Intro to Coding for Designers", url: "https://www.index-space.org/products/intro-to-coding-for-designers", folder: "Learnings/Courses & tutorials", note: "HTML, CSS and creative code" },
  { title: "Index Space happenings", url: "https://www.index-space.org/collections/happenings", folder: "Learnings/Courses & tutorials", note: "Workshops and events" },
  { title: "Design is a Party: prototyping", url: "https://www.designisaparty.com/prototyping", folder: "Learnings/Courses & tutorials", note: "Prototyping with Cursor" },
  { title: "Design is a Party: tutorials", url: "https://www.designisaparty.com/tutorials", folder: "Learnings/Courses & tutorials", note: "Short design tutorials" },
  { title: "Design is a Party courses", url: "https://courses.designisaparty.com/", folder: "Learnings/Courses & tutorials", note: "All their courses" },
  { title: "Strudel workshop", url: "https://strudel.cc/workshop/getting-started/", folder: "Learnings/Courses & tutorials", note: "Live-code music in the browser" },
  { title: "Play livestreams", url: "https://community.createwithplay.com/c/livestreams/", folder: "Learnings/Courses & tutorials", note: "Live sessions on prototyping in Play" },
  { title: "GSAP", url: "https://gsap.com/", folder: "Learnings/Tools", note: "JavaScript animation library" },
  { title: "Jitter", url: "https://jitter.video/", folder: "Learnings/Tools", note: "Motion design in the browser" },
  { title: "DialKit", url: "https://www.dialkit.dev/", folder: "Learnings/Tools", note: "Tune values live with dials" },
  { title: "Voiceflow", url: "https://www.voiceflow.com/", folder: "Learnings/Tools", note: "Build AI agents visually" },
  { title: "Womp", url: "https://www.womp.com/materials/clear-resin", folder: "Learnings/Tools", note: "3D modelling in the browser" },
  { title: "Web haptics", url: "https://haptics.lochie.me/", folder: "Learnings/Tools", note: "Haptic feedback on the web" },
  { title: "Motion", url: "https://motion.dev", folder: "Learnings/Tools", note: "Animation library for React and JS", added: "2026-12-28" },
  { title: "Spline", url: "https://spline.design", folder: "Learnings/Tools", note: "3D design in the browser", added: "2026-12-28" },
  { title: "Paper", url: "https://paper.design", folder: "Learnings/Tools", note: "Design canvas, with shaders", added: "2026-12-28" },
  { title: "Haikei", url: "https://haikei.app", folder: "Learnings/Tools", note: "Generates SVG waves and shapes", added: "2026-12-28" },
  { title: "fffuel", url: "https://www.fffuel.co", folder: "Learnings/Tools", note: "SVG generators for textures and shapes", added: "2026-12-28" },
  { title: "Lummi", url: "https://www.lummi.ai", folder: "Learnings/Tools", note: "Stock images made with AI", added: "2026-12-28" },
  { title: "Shotreel", url: "https://shotreel.app", folder: "Learnings/Tools", note: "Turns images into looping videos", added: "2026-12-28" },
  { title: "My GitHub", url: "https://github.com/Kari6688", folder: "Learnings/Tools", note: "Where my code lives" },
  { title: "Kobra Systems", url: "https://kobra.systems/", folder: "Learnings/Components & kits", note: "Motion components for shadcn/ui" },
  { title: "Transitions.dev", url: "https://transitions.dev/", folder: "Learnings/Components & kits", note: "UI motion effects to copy" },
  { title: "Bencho", url: "https://bencho.dev/", folder: "Learnings/Components & kits", note: "Interactive React components" },
  { title: "Folder component, RareUI", url: "https://www.rareui.com/components/foldercomponent", folder: "Learnings/Components & kits", note: "Animated folder component" },
  { title: "EvilCharts", url: "https://evilcharts.com/", folder: "Learnings/Components & kits", note: "Chart components for shadcn" },
  { title: "UI Arc", url: "https://uiarc.dev/", folder: "Learnings/Components & kits", note: "Animated components for shadcn" },
  { title: "BoardUI", url: "https://www.boardui.com/", folder: "Learnings/Components & kits", note: "React design system for dashboards" },
  { title: "ASCII portrait", url: "https://asciicn.dev/docs/images/ascii-portrait", folder: "Learnings/Components & kits", note: "Turn an image into ASCII" },
  { title: "Dither Kit", url: "https://tripwire.sh/dither-kit", folder: "Learnings/Components & kits", note: "Dithered charts and UI for shadcn" },
  { title: "ascii.rest", url: "https://ascii.rest/aurora-fjord/", folder: "Learnings/Components & kits", note: "Animated ASCII art pieces" },
  { title: "affectUI", url: "https://affectui.com/", folder: "Learnings/Components & kits", note: "Components for AI agent and SaaS UI", added: "2026-12-11" },
  { title: "HorizonX", url: "https://horizonx.so/", folder: "Learnings/Components & kits", note: "UI kits and shaders, by subscription", added: "2026-12-11" },
  { title: "Libraries.dev", url: "https://libraries.dev/", folder: "Learnings/Components & kits", note: "UI effects for React, SwiftUI, RN", added: "2026-12-11" },
  { title: "beui", url: "https://beui.dev/", folder: "Learnings/Components & kits", note: "Free animated React components", added: "2026-12-11" },
  { title: "Rune Icons", url: "https://www.runeicons.com/", folder: "Learnings/Components & kits", note: "Icon set" },
  { title: "Magic UI", url: "https://magicui.design", folder: "Learnings/Components & kits", note: "Animated components for React", added: "2026-12-28" },
  { title: "Aceternity UI", url: "https://ui.aceternity.com", folder: "Learnings/Components & kits", note: "Animated components for React", added: "2026-12-28" },
  { title: "Design Bookmark", url: "https://designbookmark.com/m", folder: "Learnings/Components & kits", note: "A library of animated UI components", added: "2026-12-28" },
  { title: "Phosphor Icons", url: "https://phosphoricons.com", folder: "Learnings/Components & kits", note: "Icon family in six weights", added: "2026-12-28" },
  { title: "Neat Icons", url: "https://neaticons.com", folder: "Learnings/Components & kits", note: "A paid icon library", added: "2026-12-28" },
  { title: "Dject Studio", url: "https://djectstudio.com", folder: "Learnings/Components & kits", note: "Framer templates and Figma kits", added: "2026-12-28" },

  /* Skills */
  { title: "AI Skills for UI", url: "https://aiforui.dev/skills", folder: "Skills", note: "Skills that teach agents better UI" },
  { title: "better-ui", url: "https://github.com/jakubkrehel/skills", folder: "Skills", note: "By Jakub Krehel", added: "2026-12-28" },
  { title: "improve-animations", url: "https://ui-skills.com/skills/emilkowalski/improve-animations", folder: "Skills", note: "Audits motion and plans the fixes, by Emil Kowalski", added: "2026-12-28" },
  { title: "libraries-dev", url: "https://libraries.dev/skill", folder: "Skills", note: "Knows which library to reach for", added: "2026-12-28" },
  { title: "frontend-design", url: "https://ui-skills.com/skills/anthropics/frontend-design", folder: "Skills", note: "Picks a direction before a component, by Anthropic", added: "2026-12-28" },
  { title: "design-review", url: "https://ui-skills.com/skills/superfuture/design-review", folder: "Skills", note: "A ranked critique of a screen, by Superfuture", added: "2026-12-28" },
  { title: "emil-design-eng", url: "https://ui-skills.com/skills/emilkowalski/emil-design-eng", folder: "Skills", note: "The small details, by Emil Kowalski", added: "2026-12-28" },
  { title: "shadcn", url: "https://ui-skills.com/skills/shadcn-ui/shadcn", folder: "Skills", note: "The component kit under the playground", added: "2026-12-28" },
  { title: "adapt", url: "https://ui-skills.com/skills/pbakaus/adapt", folder: "Skills", note: "Takes a layout to other screens, by Paul Bakaus", added: "2026-12-28" },
  { title: "apple-design", url: "https://ui-skills.com/skills/emilkowalski/apple-design", folder: "Skills", note: "Springs, gestures and materials for the web", added: "2026-12-28" },
  { title: "beautiful-shadows", url: "https://ui-skills.com/skills/mengto/beautiful-shadows", folder: "Skills", note: "By Meng To", added: "2026-12-28" },

  /* Engineering */
  { title: "Layout animations, Maxime Heckel", url: "https://blog.maximeheckel.com/posts/framer-motion-layout-animations/", folder: "Engineering", note: "Framer Motion layout animations, explained" },
  { title: "Design engineering, Flo", url: "https://www.floguo.com/notes/design-engineering", folder: "Engineering", note: "Notes on design engineering" },

  /* Design courses */
  { title: "UI Engineering 101 for Designers", url: "https://maven.com/pixeljanitor/uiengineering-101-for-designers", folder: "Design courses", note: "By Mariana Castilho and Derek Briggs. Took it Nov 2024" },
  { title: "animations.dev", url: "https://animations.dev/", folder: "Design courses", note: "By Emil Kowalski" },
  { title: "Devouring Details", url: "https://devouringdetails.com/", folder: "Design courses", note: "By Rauno Freiberg" },
  { title: "Interactive SVG Animations", url: "https://www.svg.guide/", folder: "Design courses", note: "By Nanda Syahrasyad" },
  { title: "Interface Craft", url: "https://www.interfacecraft.dev/", folder: "Design courses", note: "By Josh Puckett" },
  { title: "Design Engineering: Engineering Track", url: "https://www.designengineer.xyz/course/engineering-track", folder: "Design courses", note: "By Karl Koch" },
];

/** Shown with a lock, by name only. Nothing inside them is published. */
export const privateFolders: string[] = [];
