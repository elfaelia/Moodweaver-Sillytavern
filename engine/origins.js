// Where a feeling came from, by the words of its reason (4.5.0, moved here in 4.9.0 so engine code can use it).
export const ORIGINS = [
    ['captivity', /\b(lock(ed|s)?|cage|cell|captiv|kept her|kept him|trapped|confin|chain|can.?t leave|won.?t let|facility|ward)\b/],
    ['harm', /\b(hit|hurt|grab(bed)?|slap|struck|strike|cut|bruis|chok|punish|cruel|humiliat|mock|insult|shov|beat)/],
    ['threat', /\b(threat|warn(ed)?|menac|gun|knife|scared? (her|him)|frighten|intimidat)/],
    ['betrayal', /\b(lie[sd]?|lying|betray|cheat|deceiv|went behind|two.?tim)/],
    ['rejection', /\b(reject|ignor|walked out|left (her|him)|pushed (her|him) away|cold to|absent|didn.?t come|turned (her|him) down|chose (him|her|someone))/],
    ['jealousy', /\b(jealous|someone else|another (man|woman)|flirt|rival|other (man|woman))/],
    ['dependence', /\b(only one|depend|rescu|saved (her|him)|provid|paid|money|drugs?|supply|fix|needs? (him|her) to)/],
    ['protection', /\b(protect|defend|stood up for|shield|kill(ed)? (for|anyone|him for)|kept (her|him) safe)/],
    ['desire', /\b(kiss|touch|body|sex|slept with|bed|naked|arous|wanted (her|him)|undress)/],
    ['secrets', /\b(secret|hid|hidden|cover(ed)? for|alibi|lied for|nobody knows|between them)/],
    ['vulnerability', /\b(cried|wept|tears|broke down|confess|admitted|opened up|begg|pleaded)/],
    ['approval', /\b(prais|approv|proud of|pleased with|good girl|good boy)/],
    ['admiration', /\b(admir|impress|brilliant|talent|skill|favou?rite|famous|genius|work)/],
    ['repair', /\b(apolog|sorry|made amends|forgave|forgiv|made it up)/],
    ['care', /\b(car(e|ed|es|ing)\b|comfort|held (her|him)|sooth|tend|nurs|looked after|fed|kind|gentle|tender|gift|brought|coat|soup|blanket)/],
    ['time together', /\b(laugh|joke|dinner|talked|danc|walk|together|stayed)/],
];
export const originOf = why => ORIGINS.find(([, rx]) => rx.test(String(why ?? '').toLowerCase()))?.[0] ?? '';
