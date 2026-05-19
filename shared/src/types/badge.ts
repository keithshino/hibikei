export type BadgeId =
  | "streak_7"
  | "streak_30"
  | "streak_100"
  | "streak_365"
  | "total_100"
  | "total_1000"
  | "perfect_10";

export type BadgeDefinition = {
  id: BadgeId;
  name: string;
  description: string;
  icon: string;
};

export type EarnedBadge = {
  userId: string;
  badgeId: BadgeId;
  earnedAt: string;
};

export const BADGES: BadgeDefinition[] = [
  { id: "streak_7", name: "一週間達人", description: "7日連続達成", icon: "🔥" },
  { id: "streak_30", name: "一ヶ月精勤", description: "30日連続達成", icon: "🌱" },
  { id: "streak_100", name: "百日精勤", description: "100日連続達成", icon: "🏅" },
  { id: "streak_365", name: "一年皆勤", description: "365日連続達成", icon: "👑" },
  { id: "total_100", name: "100問達成", description: "累積100問", icon: "📘" },
  { id: "total_1000", name: "1000問達成", description: "累積1000問", icon: "📚" },
  { id: "perfect_10", name: "パーフェクト10", description: "全問正解10日", icon: "✨" },
];
