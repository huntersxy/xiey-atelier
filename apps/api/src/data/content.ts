import {
  type ArticleDetail,
  type ArticleNavItem,
  type ArticleSection,
  type ArticleSummary,
  type FriendLink,
  type GalleryItem,
  type ProjectItem,
  type SiteProfile,
} from '@xiey/shared';

export interface ArticleRecord extends ArticleSummary {
  readonly sections: readonly ArticleSection[];
}

export const SITE_PROFILE: SiteProfile = {
  siteName: 'xiey.site',
  authorName: 'Xiey',
  role: '独立开发者 · 影像记录者 · 工具折腾爱好者',
  tagline: '一个持续生长的个人数字空间：写工程思考、收存光影切片、展示独立项目，也链接有趣的人。',
  location: 'Shanghai, CN',
  email: 'hello@xiey.site',
};

export const ARTICLES_DATA: readonly ArticleRecord[] = [
  {
    id: 'art-strict-monorepo',
    slug: 'strict-react-hono-monorepo',
    title: '把强约束全打开：React + Hono + Bun 个人站骨架笔记',
    excerpt:
      '为什么一开始就把 exactOptionalPropertyTypes、ESLint 类型感知检查与 Hono RPC 拉满？谈谈长期维护个人站点的复利。',
    category: '工程实践',
    tags: ['TypeScript', 'Hono', '架构'],
    publishedAt: '2026-12-10',
    readingMinutes: 6,
    featured: true,
    sections: [
      {
        id: 'why-strict',
        heading: '为什么个人站点也要把强约束拉满',
        paragraphs: [
          '个人网站最容易陷入的困境不是「第一版写不出来」，而是半年后想加一个新板块时，发现前后端字段早已悄悄漂移、随手写的工具函数不敢重构。',
          '把 TypeScript 的 noUncheckedIndexedAccess、exactOptionalPropertyTypes 与 erasableSyntaxOnly 一次性打开，等于在第一天就为后续几年的迭代立下清晰边界。',
        ],
      },
      {
        id: 'shared-ssot',
        heading: '用共享 Zod Schema 与 Hono RPC 打通端到端契约',
        paragraphs: [
          '通过把共享 Zod Schema 沉淀到 packages/shared，再让 Hono 后端把 AppType 暴露给前端的 hc<AppType>() 客户端，接口字段的每一次改名或类型收紧都会在编译期立刻暴露。',
          '后端同时以纯工厂函数 createApp 装配路由，避免前端仅做类型引用时把服务端环境变量或 Node/Bun 全局类型带进浏览器上下文。',
        ],
      },
      {
        id: 'quality-gate',
        heading: '自动化门禁带来的长期复利',
        paragraphs: [
          '配合 ESLint 9 的 strictTypeChecked 与 pre-commit 门禁，很多原本要等到上线后才发现的空值访问、悬空 Promise 或错误分支，在提交前就被拦截下来。初期多花半小时搭好护栏，后面每次扩展内容都会非常轻快。',
        ],
      },
    ],
  },
  {
    id: 'art-light-and-geometry',
    slug: 'observing-light-and-geometry',
    title: '城市散步里的光影与几何：我的低饱和摄影清单',
    excerpt: '相比追逐大场面，我更喜欢在傍晚四点半之后寻找墙面斜影、潮湿路面和安静的构图秩序。',
    category: '影像随笔',
    tags: ['摄影', '审美', '观察'],
    publishedAt: '2026-11-24',
    readingMinutes: 4,
    featured: false,
    sections: [
      {
        id: 'prime-lens',
        heading: '轻便定焦与步行的节奏',
        paragraphs: [
          '带一台轻便定焦相机出门，最大的好处是逼迫自己用脚步去调整视角，而不是站在原地拧变焦环。',
          '走得慢一点，眼睛才会注意到转角栏杆的影子、刚停雨的石板反光，以及玻璃窗里叠印出的行人轮廓。',
        ],
      },
      {
        id: 'low-saturation',
        heading: '把叙事留给明暗交界线',
        paragraphs: [
          '在建筑立面与街角之间，光线方向往往比主体本身更有叙事感。稍微降低高光与饱和度，把注意力留给明暗交界线，画面会自然沉淀下来。',
          '画廊板块不只是成品陈列柜，更像是给自己留下的视觉日记——记录不同季节里让我停下脚步的瞬间。',
        ],
      },
    ],
  },
  {
    id: 'art-small-sharp-tools',
    slug: 'building-small-sharp-tools',
    title: '做小而锋利的工具：从自用脚本到公开项目',
    excerpt: '很多好用的软件都源于一个很小的个人痛点：先满足自己每天高频使用，再慢慢打磨边界体验。',
    category: '产品思考',
    tags: ['独立开发', '工具', '设计'],
    publishedAt: '2026-11-02',
    readingMinutes: 5,
    featured: false,
    sections: [
      {
        id: 'start-small',
        heading: '只切一个具体痛点',
        paragraphs: [
          '以前总想一上来就做一个大而全的平台，结果需求越膨胀越难收尾。后来改变策略：只解决自己手头最具体的一个问题，把核心交互做到顺手、零废话。',
        ],
      },
      {
        id: 'dogfooding',
        heading: '连续自用三个月的检验标准',
        paragraphs: [
          '当一个工具自己连续用满三个月依然觉得顺滑，它往往已经具备了分享给别人的价值。项目集里的作品大多遵循这个节奏，从实验原型一步步演化而来。',
          '在打磨阶段，我会刻意减少配置项、优化默认行为，并补上清晰的错误提示与快捷键，让工具像一支趁手的自动铅笔一样拿起来就能用。',
        ],
      },
    ],
  },
  {
    id: 'art-typography-on-web',
    slug: 'editorial-rhythm-for-personal-sites',
    title: '中英文混排与网页阅读节奏的几个小习惯',
    excerpt: '行长控制、等宽数字对齐、留白比例与细线纸感表面，让长文和图集在同一个页面里和谐共处。',
    category: '界面与排版',
    tags: ['排版', 'CSS', '设计'],
    publishedAt: '2026-10-15',
    readingMinutes: 4,
    featured: false,
    sections: [
      {
        id: 'grid-unity',
        heading: '用统一的网格与细线收拢多板块内容',
        paragraphs: [
          '当一个首页同时承载文章、画廊、项目与友链时，最怕各板块各自为政、视觉噪音互相打架。',
          '统一网格基准线、收敛色板层级，再用细微的 1px 石墨边框与等宽元信息标签建立秩序，不同密度的内容就能在同一套呼吸感里自然切换。',
        ],
      },
      {
        id: 'reading-comfort',
        heading: '独立文章页的专注阅读体验',
        paragraphs: [
          '列表页强调信息扫描效率，而进入独立文章页后，核心目标会切换为「沉浸式阅读」。合适的正文行宽、舒适的行距，以及右侧安静跟随的目录大纲，能显著降低长文阅读的疲劳感。',
        ],
      },
    ],
  },
];

export function toArticleSummary(article: ArticleRecord): ArticleSummary {
  return {
    id: article.id,
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt,
    category: article.category,
    tags: [...article.tags],
    publishedAt: article.publishedAt,
    readingMinutes: article.readingMinutes,
    featured: article.featured,
  };
}

function toArticleNavItem(article: ArticleRecord | undefined): ArticleNavItem | null {
  if (article === undefined) {
    return null;
  }
  return {
    slug: article.slug,
    title: article.title,
    publishedAt: article.publishedAt,
  };
}

export function findArticleDetail(slug: string): ArticleDetail | undefined {
  const index = ARTICLES_DATA.findIndex((article) => article.slug === slug);
  if (index === -1) {
    return undefined;
  }
  const current = ARTICLES_DATA[index];
  if (current === undefined) {
    return undefined;
  }
  return {
    ...toArticleSummary(current),
    sections: current.sections.map((section) => ({
      id: section.id,
      heading: section.heading,
      paragraphs: [...section.paragraphs],
    })),
    prev: toArticleNavItem(ARTICLES_DATA[index - 1]),
    next: toArticleNavItem(ARTICLES_DATA[index + 1]),
  };
}

export const GALLERY_DATA: readonly GalleryItem[] = [
  {
    id: 'gal-mist-ridge',
    title: '晨雾山脊',
    caption: '日出前二十分钟，蓝调冷雾与远处微弱暖光在山脊线上交汇。',
    location: '浙西 · 太子尖',
    takenAt: '2026-11-18',
    category: 'landscape',
    aspect: 'landscape',
    imageUrl: '/gallery/mist-ridge.jpg',
    cameraNote: '35mm · f/4 · 1/250s · ISO 200',
  },
  {
    id: 'gal-night-tram',
    title: '雨夜电车',
    caption: '末班车掠过湿润柏油路，暖色车灯拉出一条柔软的反射带。',
    location: '上海 · 外滩支路',
    takenAt: '2026-10-29',
    category: 'street',
    aspect: 'portrait',
    imageUrl: '/gallery/night-tram.jpg',
    cameraNote: '50mm · f/1.8 · 1/80s · ISO 1600',
  },
  {
    id: 'gal-concrete-shadow',
    title: '斜影几何',
    caption: '午后三点半的阳光把楼梯与清水混凝土切成干净的明暗三角形。',
    location: '杭州 · 美术馆东翼',
    takenAt: '2026-09-14',
    category: 'minimal',
    aspect: 'square',
    imageUrl: '/gallery/concrete-shadow.jpg',
    cameraNote: '28mm · f/5.6 · 1/1000s · ISO 100',
  },
  {
    id: 'gal-ceramic-tea',
    title: '素陶茶席',
    caption: '窗边散射光落在粗陶杯沿，安静的桌面器物练习。',
    location: '工作室 · 窗台',
    takenAt: '2026-08-22',
    category: 'studio',
    aspect: 'square',
    imageUrl: '/gallery/ceramic-tea.jpg',
    cameraNote: '50mm · f/2.8 · 1/160s · ISO 400',
  },
  {
    id: 'gal-coastal-dusk',
    title: '退潮黄昏',
    caption: '潮水退去后留下镜面般的浅滩，天空从琥珀色缓慢沉入深靛蓝。',
    location: '舟山 · 东极岛',
    takenAt: '2026-07-09',
    category: 'landscape',
    aspect: 'landscape',
    imageUrl: '/gallery/coastal-dusk.jpg',
    cameraNote: '40mm · f/4 · 1/125s · ISO 200',
  },
  {
    id: 'gal-rainy-arcade',
    title: '骑楼微雨',
    caption: '廊柱排成纵深透视，行人撑伞经过一盏微微发亮的暖色灯箱。',
    location: '广州 · 恩宁路',
    takenAt: '2026-06-03',
    category: 'street',
    aspect: 'portrait',
    imageUrl: '/gallery/rainy-arcade.jpg',
    cameraNote: '35mm · f/2 · 1/125s · ISO 800',
  },
];

export const PROJECTS_DATA: readonly ProjectItem[] = [
  {
    id: 'prj-xiey-site',
    name: 'xiey.site',
    tagline: '强约束 React + Hono + Bun 个人网站',
    description:
      '整合文章阅读、摄影画廊、项目档案与友情链接的个人主场，采用 Monorepo 分层与端到端类型安全契约。',
    year: 2026,
    status: 'active',
    techStack: ['React 19', 'Hono', 'Bun', 'Tailwind v4', 'Zod'],
    highlights: ['Hono RPC 端到端类型推断', 'ESLint 9 strictTypeChecked 零警告门禁'],
    repoUrl: 'https://github.com/huntersxy/xiey',
  },
  {
    id: 'prj-frame-note',
    name: 'FrameNote',
    tagline: '极简 EXIF 边框与照片集整理 CLI',
    description:
      '自动读取相机元数据、按拍摄地与胶片模拟归档图片，并生成适合个人画廊的 WebP 缩略图与清单 JSON。',
    year: 2026,
    status: 'shipped',
    techStack: ['Bun', 'TypeScript', 'Sharp'],
    highlights: ['单命令批量输出多尺寸画廊素材', '内置隐私位置模糊开关'],
    repoUrl: 'https://github.com/huntersxy/framenote',
    liveUrl: 'https://example.com/framenote',
  },
  {
    id: 'prj-pulse-rss',
    name: 'PulseDeck',
    tagline: '低噪音个人 RSS 与友链聚合阅读器',
    description:
      '把常看的独立博客和朋友站点聚合成每日一份安静的简报，支持关键词过滤与 Markdown 摘录导出。',
    year: 2025,
    status: 'shipped',
    techStack: ['Hono', 'SQLite', 'React', 'TanStack Router'],
    highlights: ['支持 OPML 导入与友链活跃状态检测', '纯键盘快捷键阅读流'],
    repoUrl: 'https://github.com/huntersxy/pulsedeck',
    liveUrl: 'https://example.com/pulsedeck',
  },
  {
    id: 'prj-shader-atlas',
    name: 'Shader Atlas',
    tagline: '可交互程序化纹理与胶片颗粒实验台',
    description: '收集日常随手写的光晕、噪点、纸张肌理与音频响应着色器片段，可直接导出参数预设。',
    year: 2025,
    status: 'experiment',
    techStack: ['WebGL2', 'GLSL', 'Vite', 'TypeScript'],
    highlights: ['实时滑块调参并导出 PNG / JSON', '零外部运行时依赖'],
    liveUrl: 'https://example.com/shader-atlas',
  },
];

export const FRIENDS_DATA: readonly FriendLink[] = [
  {
    id: 'frd-lin',
    name: '林深处',
    handle: '@linshen.design',
    bio: '独立设计师，持续研究排版、微交互与克制的数字产品界面。',
    url: 'https://example.com/linshen',
    initials: 'LS',
    tags: ['设计', '排版'],
  },
  {
    id: 'frd-chen',
    name: '陈序的笔记本',
    handle: '@chenxu.dev',
    bio: '写编译器、Rust 工具链与系统性能调优笔记的长期主义者。',
    url: 'https://example.com/chenxu',
    initials: 'CX',
    tags: ['系统', 'Rust'],
  },
  {
    id: 'frd-momo',
    name: '暗房纪事',
    handle: '@darkroom.log',
    bio: '胶片摄影、冲洗配方与城市夜游地图，偶尔分享手工书装帧。',
    url: 'https://example.com/darkroom',
    initials: 'DF',
    tags: ['摄影', '胶片'],
  },
  {
    id: 'frd-kai',
    name: 'Kai Workshop',
    handle: '@kai.builds',
    bio: '全栈工程师与开源维护者，专注边缘计算、Web 标准与小工具。',
    url: 'https://example.com/kai',
    initials: 'KW',
    tags: ['开源', '全栈'],
  },
  {
    id: 'frd-yue',
    name: '月台电波',
    handle: '@platform.fm',
    bio: '环境音乐、城市声景采集与周末书影音漫谈。',
    url: 'https://example.com/platform',
    initials: 'YT',
    tags: ['声音', '书影音'],
  },
  {
    id: 'frd-su',
    name: '苏木实验室',
    handle: '@sumu.lab',
    bio: '创意编程、生成艺术与硬件小装置的实验记录。',
    url: 'https://example.com/sumu',
    initials: 'SM',
    tags: ['生成艺术', '硬件'],
  },
];
