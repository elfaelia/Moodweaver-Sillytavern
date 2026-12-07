// Where a feeling came from, by the words of its reason (4.5.0; engine module since 4.9.0).
// 4.9.1: a reason can come from more than one thing ("he cried while he punished her" is harm and vulnerability;
// "he threatened her, then held her gently" is threat and care), a denied word doesn't count ("he never hurt her"
// isn't harm), and a word that only sounds like captivity isn't ("kept her safe" is protection, "works at the
// facility" is nothing at all). Each kind is found where its words are in the reason, in that order.
export const ORIGINS = [
    ['captivity', /\b(lock(ed|s)? (her|him|them|me)( in| up)?|locked (in|up)|cage[ds]?\b|in a cell|captiv|confin|chain(ed)?\b|can.?t leave|won.?t let (her|him|them|me) (go|leave)|trapped|held (her|him|them) (prisoner|captive|there)|kept (her|him|them) (locked|prisoner|inside|there|from leaving|under)|not allowed (out|to leave)|took (her|him|them) (away|prisoner))/],
    ['harm', /\b(hit|hurt|grab(bed)?|slap(ped)?|struck|strike|cut (her|him|them)|bruis|chok|punish|cruel|humiliat|mock|insult|shov|beat)/],
    ['threat', /\b(threat|warn(ed)? (her|him|them) off|menac|gun|knife|scared? (her|him|them)|frighten(ed|s|ing)? (her|him|them|me)|intimidat)/],
    ['betrayal', /\b(lie[sd]?\b|lying|betray|cheat|deceiv|went behind|two.?tim|stole|steal)/],
    ['rejection', /\b(reject|ignor|walked out|left (her|him|them)|pushed (her|him|them) away|cold to|absent|didn.?t come|turned (her|him|them) down|chose (him|her|someone))/],
    ['jealousy', /\b(jealous|someone else|another (man|woman)|flirt|rival|other (man|woman))/],
    ['dependence', /\b(only one|depend|rescu|saved (her|him|them)|provid|paid|money|drugs?|supply|fix\b|needs? (him|her|them) to)/],
    ['protection', /\b(protect|defend|stood up for|shield|kill(ed)? (for|anyone|him for)|kept (her|him|them) safe|safe\b)/],
    ['desire', /\b(kiss|touch(ed)?\b|body|sex|slept with|bed\b|naked|arous|wanted (her|him|them)|undress)/],
    ['secrets', /\b(secret|hid\b|hidden|cover(ed)? for|alibi|lied for|nobody knows|between them)/],
    ['vulnerability', /\b(cried|cry(ing)?|wept|tears|broke down|confess|admitted|opened up|begg|pleaded)/],
    ['approval', /\b(prais|approv|proud of|pleased with|good girl|good boy)/],
    ['admiration', /\b(admir|impress|brilliant|talent|skill|favou?rite|famous|genius)/],
    ['repair', /\b(apolog|sorry|made amends|forgave|forgiv|made it up|gave (it|her ring|his ring|them|her|him) back|returned)/],
    ['care', /\b(car(e|ed|es|ing)\b|comfort|held (her|him|them)\b|sooth|tend(ed)?\b|nurs|looked after|fed\b|kind|gentl|tender|gift|brought|coat|soup|blanket)/],
    ['time together', /\b(laugh|joke|dinner|talked|danc|walk|together|stayed)/],
];
// A word just after "never", "didn't", "not", "no longer", "wouldn't" (within three words) is denied.
const DENY = /\b(never|didn.?t|did not|doesn.?t|does not|wouldn.?t|would not|won.?t|not|no longer|stopped)\s+(\w+\s+){0,2}$/;
// originsOfText(why): every kind found in the reason, in the order its words appear: ['harm', 'vulnerability'].
export function originsOfText(why) {
    const t = String(why ?? '').toLowerCase(), found = [];
    for (const [kind, rx] of ORIGINS) {
        const g = new RegExp(rx.source, 'g');
        for (const m of t.matchAll(g)) {
            if (DENY.test(t.slice(0, m.index))) continue;
            // "safe" on its own counts as protection only when someone kept them safe or they feel it.
            if (kind === 'protection' && m[0] === 'safe' && !/\b(kept|keep|keeps|made|feel|feels|felt)\b[^.]{0,20}safe/.test(t)) continue;
            found.push([m.index, kind]); break;
        }
    }
    return [...new Set(found.sort((a, b) => a[0] - b[0]).map(([, k]) => k))];
}
export const originOf = why => originsOfText(why)[0] ?? '';
