import { Sparkles, User, Star, Laugh, Box, Palette, Mountain, Wand2, Drama, Tv } from '@lucide/vue'

export const categories = [
  {
    id: 'all',
    nameZh: '全部',
    nameEn: 'All',
    icon: Sparkles,
    gradient: 'from-slate-400/30 to-slate-600/30',
    badge: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  },
  {
    id: 'portrait',
    nameZh: '人像髮型',
    nameEn: 'Portrait',
    icon: User,
    gradient: 'from-rose-400/40 via-pink-400/30 to-fuchsia-400/30',
    badge: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200',
  },
  {
    id: 'anime',
    nameZh: '動畫卡通',
    nameEn: 'Anime',
    icon: Star,
    gradient: 'from-pink-400/40 via-purple-400/30 to-indigo-400/30',
    badge: 'bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-200',
  },
  {
    id: 'anime_jp',
    nameZh: '日系動漫',
    nameEn: 'JP Anime',
    icon: Drama,
    gradient: 'from-red-400/40 via-pink-400/30 to-orange-400/30',
    badge: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-200',
  },
  {
    id: 'anime_us',
    nameZh: '美系卡通',
    nameEn: 'US Cartoon',
    icon: Tv,
    gradient: 'from-blue-400/40 via-sky-400/30 to-teal-400/30',
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-200',
  },
  {
    id: 'meme',
    nameZh: '迷因梗圖',
    nameEn: 'Meme',
    icon: Laugh,
    gradient: 'from-yellow-300/50 via-amber-300/40 to-orange-300/30',
    badge: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-200',
  },
  {
    id: 'figure',
    nameZh: '3D 公仔',
    nameEn: '3D Figure',
    icon: Box,
    gradient: 'from-amber-400/40 via-orange-400/30 to-red-400/30',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  },
  {
    id: 'art',
    nameZh: '藝術風格',
    nameEn: 'Art Style',
    icon: Palette,
    gradient: 'from-violet-400/40 via-purple-400/30 to-blue-400/30',
    badge: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200',
  },
  {
    id: 'scene',
    nameZh: '場景概念',
    nameEn: 'Scene',
    icon: Mountain,
    gradient: 'from-emerald-400/40 via-teal-400/30 to-cyan-400/30',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  {
    id: 'remix',
    nameZh: '趣味改造',
    nameEn: 'Remix',
    icon: Wand2,
    gradient: 'from-cyan-400/40 via-sky-400/30 to-blue-400/30',
    badge: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-200',
  },
]

export const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c]))

export const getCategory = (id) => categoryMap[id] || categoryMap.all
