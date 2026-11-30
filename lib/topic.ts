import { words } from './core/vocabulary'

/** Vulgar and pornographic words, without accents. Anatomy and sex education are school subjects and stay out of the list. */
const OBSCENE = new Set(
  `porno pornos pornografia pornografico pornografica pornochanchada porn pornhub xvideos redtube onlyfans hentai nudes
  putaria puta putas puto putos putinha prostituta vadia vadias vagabunda sacanagem safadeza suruba orgia
  foder fodendo fodido fodida foda fodase fuder fudendo fudido fudida transando trepada trepar
  caralho caralhos porra buceta bucetas boceta bocetas xoxota xereca xana piroca pirocas rola cacetao pinto
  punheta punheteiro siririca boquete chupeta gozada gozar gozando broxa tesao tesuda gostosa gostosas
  cuzao cuzona arrombado arrombada merda viado viados bicha sapatao traveco
  fuck fucks fucked fucker fuckers fucking motherfucker pussy pussies blowjob blowjobs handjob cumshot milf
  pornography pornographic xxx slut sluts whore whores cunt cunts dick dicks cock cocks dildo tits boobs
  horny wank wanker jerkoff gangbang deepthroat bitch bitches asshole shit bullshit faggot`.split(/\s+/),
)

/** Words in the list that are also everyday or school words: refused only when nothing else in the topic gives them another sense. */
const AMBIGUOUS = new Set(['rola', 'pinto', 'chupeta', 'gozar', 'bicha', 'xana', 'dick', 'cock', 'bitch', 'tits'])

/**
 * True when a topic uses a word of the list as a whole word, ignoring case and accents. It reads the words only:
 * a spelling that hides the word ("p0rn0") or a phrase with no listed word passes.
 */
export function isObscene(topic: string): boolean {
  const said = words(topic)
  return said.some((w) => OBSCENE.has(w) && (!AMBIGUOUS.has(w) || said.length === 1))
}
