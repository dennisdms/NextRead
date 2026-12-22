import { listApiTokens, requireUser } from "@/lib/auth";
import { genreColors, NO_GENRE } from "@/lib/palette";
import { allReads, countBy, usedGenres } from "@/lib/queries";
import { Account } from "./Account";
import { Apps } from "./Apps";
import { ReadingLog } from "./ReadingLog";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requireUser();
  // One entry per read, so a reread counts twice in the tallies and the log.
  const entries = allReads();

  return (
    <ReadingLog
      username={user.username}
      entries={entries}
      colors={genreColors(entries.map((e) => ({ id: e.bookId, genre: e.genre })))}
      genres={usedGenres()}
      byGenre={countBy(entries, (e) => e.genre ?? NO_GENRE)}
      byFormat={countBy(entries, (e) => e.format)}
      apps={<Apps apps={listApiTokens(user.id)} />}
      account={<Account user={user} />}
    />
  );
}
