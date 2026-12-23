import { createFileRoute } from "@tanstack/react-router";
import { Game } from "@/components/game/Game";

const TITLE = "Рыжая искра — история Алины и Саши";
const DESCRIPTION =
  "Интерактивная пиксельная новелла: переезд, поход в магазин и рыжий кот с первой магической искрой.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <Game />;
}
