/* Horizontal topic carousels shown in a white banner directly beneath the
 * blue header sitewide. Labels/order follow approved editorial
 * sequences. Category destinations are resolved against channels.ts at
 * build time — a target that doesn't exist (bad sub-topic, missing or
 * unlisted article) throws, so the carousel can never ship a dead link. */
import { subTopics, type ChannelId } from "./channels";

type Target =
  | { page: string } // existing top-level route, e.g. "/bible"
  | { channel: ChannelId; sub: string; article?: string };

interface CarouselEntry { label: string; to: Target }
export interface CarouselLink { label: string; path: string }

const t = (label: string, to: Target): CarouselEntry => ({ label, to });
const sub = (channel: ChannelId, s: string, article?: string): Target => ({ channel, sub: s, article });

const homeCarousel = {
  label: "Popular topics",
  items: [
    t("Discipleship", { page: "/resources/discipleship" }),
    t("Evangelism", { page: "/resources/evangelism" }),
    t("Bible", { page: "/bible" }),
    t("Knowing God", { page: "/knowing-god" }),
    t("Holy Spirit", { page: "/resources/holy-spirit" }),
    t("Identity in Christ", { page: "/resources/identity-in-christ" }),
    t("Sermon Tools", { page: "/resources/sermon-tools" }),
    t("Prayer", sub("growth", "prayer")),
    t("Attributes of God", sub("growth", "attributes-of-god")),
    t("Hope in Crisis", { page: "/resources/hope-in-times-of-crisis" }),
    t("Relationships", { page: "/resources/building-healthy-relationships" }),
  ],
};

function resolve(to: Target, label: string): string {
  if ("page" in to) return to.page;
  const s = subTopics.find(x => x.id === to.sub && x.channelId === to.channel);
  if (!s) throw new Error(`topicCarousels: "${label}" → unknown sub-topic ${to.channel}/${to.sub}`);
  if (!to.article) return `/categories/${to.channel}/${to.sub}`;
  const item = s.items?.find(i => i.articleId === to.article);
  if (!item || item.unlisted) throw new Error(`topicCarousels: "${label}" → missing article ${to.sub}/${to.article}`);
  return `/categories/${to.channel}/${to.sub}/${to.article}`;
}

/** Every page uses Home except Knowing God and Promises. */
export function getTopicCarousel(path: string): { label: string; links: CarouselLink[] } | null {
  const key = path.length > 1 ? path.replace(/\/+$/, "") : path;
  const excluded = ["/knowing-god", "/promises", "/categories/growth/bible-promises-hope"];
  if (excluded.some(root => key === root || key.startsWith(`${root}/`))) return null;
  const c = homeCarousel;
  return { label: c.label, links: c.items.map(i => ({ label: i.label, path: resolve(i.to, i.label) })) };
}
