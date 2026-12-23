<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game structure
- Story content is data in `src/game/story.ts`; game rules are pure functions in `src/game/engine.ts`, tested in `src/test/game.test.ts`. Why: new acts are added without touching UI code.
- Character names in story text are written only as `{A}` / `{S}` tokens (with cases, `{A:acc}`), resolved by `src/game/names.ts`. Why: the name toggle must change every line.
- Every sprite and background is rendered through `Sprite` / `Backdrop`, which draw a pixel fallback when the image fails. Why: the game must stay playable without the CDN images.
- Sound is synthesised in `src/game/audio.ts` with the Web Audio API; no audio files. Why: the soundtrack must work offline and stay tiny.
- Anything drawn because of an earlier choice (props, carried items) is added by `stageFor` in `src/game/engine.ts` from the saved flags, never by node-id checks in UI code. Why: the pictures must stay consistent with choices in every later scene.
- A full-frame illustration is `stage.scene`; the same stage keeps a cast, which is drawn if the illustration fails. Why: same fallback rule as sprites.
