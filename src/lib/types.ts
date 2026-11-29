/** A link-only source: a site the user opens themselves. */
export interface Link {
  label: string;
  url: string;
  /** Chapter URL pattern with `{n}` where the chapter number goes, learned from a pasted link. */
  tpl?: string;
  /** The last chapter link the user pasted, so it can be reopened. */
  resume?: string;
  /** Chapter number of `resume`. */
  rn?: number;
  /** Hidden from the source chips. */
  h?: boolean;
}

/** A My Series shelf: the series' reading status. */
export type Shelf = 'reading' | 'plan' | 'done' | 'drop';

/** One series in the library. Field names match what is already saved in people's browsers. */
export interface Series {
  id: string;
  title: string;
  cover: string;
  /** MangaDex manga id. */
  md: string | null;
  /** AniList media id. */
  al: number | string | null;
  /** MangaDex source hidden. */
  mdh?: boolean;
  /** Selected source: 'md' or 'l<index>'. */
  src?: string;
  links: Link[];
  /** Last chapter read. */
  last: number;
  /** Last touched, for library order. */
  t: number;
  /** Shelf in My Series; Reading when not set. */
  shelf?: Shelf;
  /** AniList ranking kept with the series, with the AniList id it is for and when it was loaded. */
  info?: SavedRanking;
  /** Its genre and author from the Webtoon import, shown while AniList and MangaDex have nothing on it. */
  genre?: string;
  author?: string;
}

/** How a series stands on AniList. */
export interface Ranking {
  /** Average score out of 100, or null before enough people have scored it. */
  score: number | null;
  /** How many people have it on their AniList lists. */
  lists: number;
  /** Its places in AniList's rankings, such as '#12 Most popular all time', all-time ones first. */
  ranks: string[];
}

export interface SavedRanking extends Ranking {
  al: number;
  /** When it was loaded, in ms. */
  at: number;
}

export interface State {
  lib: Series[];
  sort?: 'asc' | 'desc';
}

/** A search result from MangaDex ('md') or AniList ('al'). */
export interface SearchResult {
  src: 'md' | 'al';
  ref: string | number;
  title: string;
  desc: string;
  cover: string;
  links?: { label: string; url: string }[];
  /** On MangaDex, the series' AniList id from MangaDex's links. */
  al?: number;
  /** 'Ongoing', 'Completed', … from MangaDex. */
  status?: string;
  /** AniList's average score out of 100. */
  score?: number;
}

/** More about a search result, for its details screen. */
export interface Details {
  /** Genres first, then other tags. */
  tags: string[];
  /** 'Ongoing', 'Completed', … or '' when unknown. */
  status: string;
  year: number | null;
  /** On MangaDex, the numbered English chapters; on AniList, the count once the series has finished. */
  chapters: number | null;
  authors: string[];
  /** AniList's average score out of 100. */
  score?: number | null;
  /** The synopsis, or '' when there is none. */
  desc: string;
  /** The AniList id these details are for, or on MangaDex the one it links the series to; null when there is none. */
  al?: number | null;
}

export interface Chapter {
  id: string;
  num: number;
  title: string;
  /** Official site URL when the chapter is hosted elsewhere. */
  ext: string;
  /** Scanlation group name(s), joined with ' & '. */
  grp: string;
  /** When it came out on MangaDex, as an ISO time. Missing on chapters loaded or saved before it was kept. */
  date?: string;
}

export interface ChapterList {
  chapters: Chapter[];
  /** English chapters MangaDex returned, before dropping unreadable ones. */
  listed: number;
}

export interface Page {
  /** Data-saver image. */
  a: string;
  /** Full-quality fallback. */
  b: string;
}

/** The newest readable chapter numbers MangaDex lists for a series, for the library's "new" badges. */
export interface Latest {
  nums: number[];
  /** The request came back full, so there may be more new chapters than `nums` holds. */
  full: boolean;
  at: number;
}
