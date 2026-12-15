/* Editorial Collection metadata.
 *
 * Keep only stable/editorial facts here. Runtime facts such as current count,
 * current date range, current cities and lifecycle state are computed by
 * collection-runtime.js from the event database.
 */
(() => {
  window.SBFF_COLLECTIONS = Object.freeze([
    Object.freeze({
      slug: 'weekend-picks',
      year: 2026,
      title: "This Weekend's Picks",
      landingTitle: "This Weekend's Family Finds",
      landingPath: 'weekend-picks/',
      coverImage: 'https://images.pexels.com/photos/35005849/pexels-photo-35005849.jpeg?auto=compress&cs=tinysrgb&w=1800',
      homeLabelActive: 'This weekend',
      homeLabelLastChance: 'This weekend',
      homeDescription: "19 curated South Bay family activities · Dec 18–Dec 20",
      homeTags: ["Editor's picks","Dec 18–Dec 20","South Bay"],
      homeCta: 'See the picks',
      landingDescription: "19 South Bay family activities for Dec 18–Dec 20, with official event links.",
      translations: Object.freeze({
        zh: Object.freeze({
          title: '本周末精选',
          landingTitle: '本周末 Family Finds',
          homeLabelActive: '本周末',
          homeLabelLastChance: '本周末',
          homeDescription: "南湾本周末 19 个亲子活动 · 12月18日周五–12月20日周日",
          homeTags: ["编辑精选","12月18日周五–12月20日周日","南湾"],
          homeCta: '查看本周精选',
          landingDescription: "精选 12月18日周五–12月20日周日 南湾亲子活动，详情以主办方官方页面为准。",
          archiveEyebrow: '本周末精选已结束',
          archiveTitle: '本期周末精选已结束',
          archiveDescription: '本期精选活动已经结束，你仍可以继续浏览南湾正在进行的亲子活动。',
          unavailableEyebrow: '本周末精选暂时不可用',
          unavailableTitle: '本周末精选暂时不可用',
          unavailableDescription: '我们正在更新本周末的活动信息，你可以先浏览当前的南湾亲子活动。'
        })
      }),
      published: true,
      publishAt: "2026-12-14T16:47:39.215Z",
      lastChanceThreshold: 0,
      selectedEventRefs: [
        {"id":"editorial-santana-row-elf-hunt-2026","title":"Elf on the Shelf Scavenger Hunt","url":"https://santanarow.com/event/elf-on-the-shelf-scavenger-hunt/"},
        {"id":"editorial-polar-play-days-2026","title":"Polar Play Days","url":"https://www.thetech.org/explore/upcoming-events/polar-play-days/"},
        {"id":"series-86d52f44a3681140","title":"Winter Bird Count Hike","url":"https://curiodyssey.org/event/winter-bird-count-hike/2026-12-18/"},
        {"id":"editorial-ainsley-hollywood-holiday-2026","title":"Hollywood Holiday at the Ainsley House","url":"https://www.campbellmuseums.com/event-details/holidays-at-the-ainsley-house-2026-12-17-11-00"},
        {"id":"google-visitor-0e1b166565153816","title":"Miniature Snowmen with Local Color","url":"https://rsvp.withgoogle.com/events/miniature-snowmen-with-local-color?psv=1"},
        {"id":"series-f49752ef4651da8b","title":"North Pole Nights","url":"https://www.gilroygardens.org/holiday/"},
        {"id":"editorial-bjwrr-holiday-train-2026","title":"Holiday Night Train & Carousel","url":"https://www.bjwrr.org/holiday-train"},
        {"id":"cupertino-cdaf7a775091ec9a","title":"Join-A-Ranger: Night Hike and Flashlight Tour","url":"https://www.cupertino.gov/Parks-Recreation/Events/McClellan-Events/Join-A-Ranger-Night-Hike-and-Flashlight-Tour"},
        {"id":"editorial-svct-white-christmas-20261219","title":"White Christmas – South Valley Civic Theatre","url":"https://www.ticketor.com/svct/Tickets/white-christmas-371533"},
        {"id":"editorial-sjprns-holiday-candy-cottages-20261219","title":"Holiday Candy Cottages","url":"https://www.active.com/san-jose-ca/classes/holiday-candy-cottages-2026-111241565"},
        {"id":"editorial-ev-baylands-explorations-20261219","title":"Baylands Explorations","url":"https://www.environmentalvolunteers.org/event/baylands-explorations-dec-19th/"},
        {"id":"editorial-hidden-villa-farm-tour-20261219","title":"Weekend Farm Tour","url":"https://www.hiddenvilla.org/programs/catalog/372-weekend-farm-tour/region-HV/"},
        {"id":"venue-85d327053362bc72","title":"Science Saturday at the EcoCenter","url":"https://www.environmentalvolunteers.org/event/science_saturday_dec-19th-2026/"},
        {"id":"editorial-bigbang-artwork-year-end-20261219","title":"BigBang Artwork 2026 Year-End Celebration","url":"https://bigbangartwork.org/2026-year-end-celebration/"},
        {"id":"editorial-bayer-snow-queen-20261219","title":"Snow Queen","url":"https://tickets.mvcpa.com/eventperformances.asp?evt=805"},
        {"id":"editorial-history-park-heritage-holiday-20261219","title":"History Park Heritage Holiday","url":"https://historysanjose.org/programs-events/"},
        {"id":"editorial-aclibrary-holiday-cookie-20261219","title":"Holiday Cookie Decorating","url":"https://aclibrary.bibliocommons.com/v2/events/6af667cb899b610033135348"},
        {"id":"editorial-fairgrounds-christmas-celebration-20261220","title":"Christmas Celebration & Toy Giveaway","url":"https://www.thefairgrounds.org/events/christmas-celebration-toy-giveaway/"},
        {"id":"editorial-cupertino-band-holiday-concert-20261220","title":"Cupertino Symphonic Band Holiday Concert","url":"https://www.eventbrite.com/e/holiday-concert-free-admission-tickets-2004991494533"},
      ],
      quickPickIds: [],
      archiveEyebrow: 'THIS WEEKEND HAS ENDED',
      archiveTitle: 'This Weekend’s Picks have ended',
      archiveDescription: 'These picks have passed, but there are plenty of family activities happening across the South Bay.',
      unavailableEyebrow: 'WEEKEND PICKS TEMPORARILY UNAVAILABLE',
      unavailableTitle: 'Weekend Picks are temporarily unavailable',
      unavailableDescription: 'We are refreshing this weekend’s picks. Explore current South Bay family activities in the meantime.'
    }),
    Object.freeze({
      slug: 'halloween',
      year: 2026,
      title: '2026 South Bay Halloween',
      landingTitle: '2026 Halloween Family Guide',
      landingPath: 'collections/halloween/',
      coverImage: 'https://santanarow.com/wp-content/uploads/2025/08/Trick-Or-treat-The-Row-Website-Pic-Copy-scaled.jpg',
      homeLabelActive: 'Halloween Guide',
      homeLabelLastChance: 'Last chance',
      homeDescription: 'Trick-or-treating, not-too-spooky nights, costumes & family fun across the South Bay',
      homeTags: ['Trick-or-treat', 'Family-friendly', 'Oct'],
      homeCta: 'Explore Halloween',
      landingDescription: 'Family-friendly Halloween events across the South Bay, from trick-or-treating and community festivals to not-too-spooky nights, crafts, shows, and seasonal outings.',
      translations: Object.freeze({
        zh: Object.freeze({
          title: '2026 南湾万圣节亲子活动',
          landingTitle: '2026 南湾万圣节亲子活动指南',
          homeLabelActive: '万圣节指南',
          homeLabelLastChance: '即将结束',
          homeDescription: 'Trick-or-treat、低惊吓夜间活动、装扮与南湾亲子万圣节体验',
          homeTags: ['Trick-or-treat', '亲子友好', '10月'],
          homeCta: '查看万圣节专题',
          landingDescription: '精选南湾适合家庭参与的万圣节活动，包括 trick-or-treat、社区庆典、低惊吓夜间活动、手工、演出和季节性体验。',
          archiveEyebrow: '2026 万圣节活动已结束',
          archiveTitle: '本季万圣节活动已结束',
          archiveDescription: '2026 年万圣节专题活动已经结束，你仍可以继续浏览南湾正在进行的亲子活动。',
          unavailableEyebrow: '万圣节指南暂时不可用',
          unavailableTitle: '万圣节指南暂时不可用',
          unavailableDescription: '我们正在更新万圣节活动信息，你可以先浏览当前的南湾亲子活动。'
        })
      }),
      published: true,
      publishAt: '2026-09-28T00:00:00',
      activeUntil: '2026-11-02T00:00:00',
      lastChanceThreshold: 3,
      selectedEventRefs: [
        { id: 'series-e312633de924366b', url: 'https://www.gilroygardens.org/halloween/' },
        'curated-f364c82c4ac30523',
        { id: 'editorial-32d6b7102984722f', url: 'https://www.thetech.org/upcomingevents' },
        { id: 'filoli-546ede82db7e6eeb', url: 'https://filoli.org/whats-on/events/nightfall/' },
        { id: 'santana-104fc08c96737ad5', url: 'https://santanarow.com/event/glass-pumpkin-festival/' },
      ],
      quickPickIds: [
        'series-e312633de924366b',
        'editorial-32d6b7102984722f',
        'filoli-546ede82db7e6eeb'
      ],
      archiveEyebrow: '2026 HALLOWEEN SEASON ENDED',
      archiveTitle: 'This Halloween season has ended',
      archiveDescription: 'These 2026 Halloween events have passed, but there are plenty of family activities happening across the South Bay.',
      unavailableEyebrow: 'HALLOWEEN GUIDE TEMPORARILY UNAVAILABLE',
      unavailableTitle: 'This Halloween guide is temporarily unavailable',
      unavailableDescription: 'We are refreshing the event details for this guide. Explore current South Bay family activities in the meantime.'
    }),
    Object.freeze({
      slug: 'mid-autumn-festival',
      year: 2026,
      title: '2026 Mid-Autumn Festival Guide',
      landingTitle: 'South Bay Mid-Autumn Festival Guide',
      landingPath: 'collections/mid-autumn-festival/',
      coverImage: 'assets/collections/mid-autumn-hero.webp',
      homeLabelActive: 'Featured guide',
      homeLabelLastChance: 'Last chance',
      homeDescription: 'Lanterns, mooncakes, lion dances & family celebrations across the South Bay',
      homeTags: ['Lanterns', 'Mooncakes', 'Lion dances'],
      homeCta: 'Explore the guide',
      landingDescription: 'Celebrate with lanterns, mooncakes, lion dances, cultural performances, crafts, and family activities across the South Bay.',
      translations: Object.freeze({
        zh: Object.freeze({
          title: '2026 南湾中秋节亲子活动指南',
          landingTitle: '南湾中秋节亲子活动指南',
          homeLabelActive: '精选专题',
          homeLabelLastChance: '即将结束',
          homeDescription: '灯笼、月饼、舞狮和南湾各地的家庭庆祝活动',
          homeTags: ['灯笼', '月饼', '舞狮'],
          homeCta: '查看专题',
          landingDescription: '在南湾寻找适合全家的中秋庆祝活动，包括灯笼、月饼、舞狮、文化表演、手工和亲子体验。',
          archiveEyebrow: '2026 中秋活动已结束',
          archiveTitle: '本季活动已结束',
          archiveDescription: '2026 年中秋活动已经结束，你仍可以继续浏览南湾正在进行的亲子活动。',
          unavailableEyebrow: '指南暂时不可用',
          unavailableTitle: '该指南暂时不可用',
          unavailableDescription: '我们正在更新这份指南的活动信息，你可以先浏览当前的南湾亲子活动。'
        })
      }),
      published: true,
      publishAt: '2026-09-01T00:00:00',
      lastChanceThreshold: 2,
      selectedEventRefs: [
        'curated-2ef8db4c6c34be78',
        'lahm-50332644c3a62b5d',
        'rss-6a8f6bb3aafa6100295f6779',
        {
          id: 'curated-261f4bd1519605e7',
          url: 'https://paloalto.bibliocommons.com/events/6a6cdceee30fe4845965ed72'
        },
        'rss-6a7fa742d4b10d0030069349',
        'civic-70e54d8492ed1a97',
        'curated-f1d6a411a90a62b1',
        'curated-3dc3446a01d92775',
        'squarespace-86e397631a011714'
      ],
      quickPickIds: [
        'curated-2ef8db4c6c34be78',
        'lahm-50332644c3a62b5d',
        'curated-3dc3446a01d92775'
      ],
      archiveEyebrow: '2026 SEASON ENDED',
      archiveTitle: 'This season has ended',
      archiveDescription: 'These 2026 Mid-Autumn events have passed, but there are plenty of family activities happening across the South Bay.',
      unavailableEyebrow: 'GUIDE TEMPORARILY UNAVAILABLE',
      unavailableTitle: 'This guide is temporarily unavailable',
      unavailableDescription: 'We are refreshing this guide’s event details. Explore current South Bay family activities in the meantime.'
    })
  ]);
})();

