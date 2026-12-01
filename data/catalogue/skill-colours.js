// How a strong feeling or a defining trait bends a skill that's already in play (2.0.45). One line at most per person
// per reply, sharing the slot with the two-skill combos, and only for a skill the scene already calls on, so it costs
// nothing on replies without one. Keyed by skill group (data/catalogue/skills.js SKILL_GROUPS order) and then by mood
// family (feelings) or by trait kind. Plain descriptions, no quoted lines.

// Which skill group each SKILL_GROUPS entry is, by its position.
export const GROUP_KEYS = ['charm', 'manners', 'mind', 'bed', 'medicine', 'violence', 'crime', 'body', 'body', 'outdoors', 'knowledge', 'work', 'faith', 'style', 'arts', 'care'];

// Feelings at clear or stronger (61+), by mood family.
export const FEEL_COLOURS = {
    charm: {
        angry: 'the charm goes sharp and brittle, compliments with an edge and patience running out mid-smile',
        scared: 'overdone and a beat too eager, laughing too quickly and watching for how it lands',
        sad: 'muted and effortful, the warmth there but tired, slipping when nobody is looking',
        desire: 'turned on one person only, everything aimed and a little too obvious',
        happy: 'easy and generous, spilling over onto everyone in reach',
        cold: 'polished and empty, every move correct and none of it felt',
        cruel: 'charm as bait, warmth offered so it can be taken away',
        bold: 'reckless and showy, pushing further than is wise because it keeps working',
    },
    mind: {
        angry: 'blunt and impatient, going for the wound instead of the slow angle, and easier to see through',
        scared: 'defensive, reading everyone for threat and misreading kindness as a trap',
        sad: 'sloppy and half-hearted, the games dropped or played on autopilot',
        desire: 'aimed at getting closer, every read and every move bent toward the one they want',
        cold: 'precise and patient, nothing wasted and nothing given away',
        cruel: 'played for the pleasure of it, pressing exactly where it hurts most',
        calm: 'unhurried and patient, letting silence and time do the work',
        bold: 'overplayed, taking risks with the lie or the push because they feel untouchable',
    },
    bed: {
        angry: 'rougher and more possessive, less patience for the build, the skill coming out as force and control',
        scared: 'hesitant and checking, holding back what they know how to do, easily thrown',
        sad: 'slow and clinging, reaching for closeness more than pleasure',
        desire: 'hungry and less careful, technique slipping because they want it too much',
        happy: 'playful, laughing, trying things, nothing taken too seriously',
        cold: 'skilled and detached, doing everything right while keeping themselves out of it',
        cruel: 'the skill used to tease, deny and unravel the other on purpose',
        calm: 'patient and deliberate, taking all the time in the world',
        closeness: 'tender and attentive, the skill spent on the other person rather than on showing off',
        bold: 'daring, pushing new limits and taking the lead without asking',
    },
    medicine: {
        angry: 'brusque and rough-handed, competent but with no gentleness left',
        scared: 'shaky hands and second-guessing, the knowledge there but hard to reach',
        sad: 'going through the motions, careful but far away',
        cold: 'clinical and exact, the person on the table treated as a case',
        cruel: 'knowledge of the body used to hurt, frighten or control',
        calm: 'steady and sure, calming the room by being calm',
        closeness: 'gentle and over-careful, every touch slowed by how much they care',
    },
    violence: {
        angry: 'harder and faster than needed, committing to every blow and leaving openings, power over precision',
        scared: 'wild and defensive, flinching and lashing out, the training half-forgotten',
        sad: 'heavy and slow, fighting like someone who does not care much how it ends',
        cold: 'economical and exact, no wasted motion and no hesitation',
        cruel: 'drawn out on purpose, hurting more than it takes to win',
        calm: 'patient and controlled, waiting for the opening and taking only that',
        closeness: 'protective, putting themselves between the danger and the one they love, holding back from killing',
        bold: 'reckless, taking the fight further and closer than sense says',
    },
    crime: {
        angry: 'careless and loud, cutting corners and leaving traces',
        scared: 'jumpy and rushed, overchecking, ready to bolt at a sound',
        cold: 'meticulous and unbothered, every detail handled',
        bold: 'cocky, taking risks for the thrill of it',
        calm: 'slow and sure, at home in it',
    },
    body: {
        angry: 'strength without control, grip too hard, things knocked over or broken',
        scared: 'adrenaline lending speed and strength, but clumsy and badly judged',
        sad: 'heavy, slow and quick to tire',
        happy: 'loose and easy, showing off a little',
        bold: 'pushing the body past sense',
    },
    arts: {
        angry: 'violent and raw, the work rough and loud',
        sad: 'everything comes out mournful, the work slower and truer',
        desire: 'the work turns into a way of looking at one person',
        happy: 'quick, playful and generous',
        cold: 'technically perfect and lifeless',
    },
    care: {
        angry: 'done with banging and resentment, still done',
        sad: 'neglected, or done obsessively to keep from feeling',
        closeness: 'done with extra care for the one they love',
        cold: 'done correctly and without warmth',
    },
    style: { crude: 'loud, cheap and proud of it', glamour: 'immaculate, considered and expensive-looking', innocent: 'neat and sweet, dressed by someone else\u2019s rules', bratty: 'dressed to provoke', shy: 'dressed not to be noticed', plain: 'practical clothes that never pretend' },
};

// Defining traits (core, or at clear or stronger). Each kind lists the trait ids that count.
export const TRAIT_KINDS = {
    dark: ['evil_with_code', 'lawful_evil', 'neutral_evil', 'chaotic_evil', 'ruthless', 'cruel', 'abusive', 'predatory', 'psychopathic', 'sociopathic', 'malignant_narcissism', 'sadistic_personality', 'moral_disengagement', 'charming_predator', 'soft_spoken_sadist', 'pragmatic_villain', 'cult_leader', 'black_widow', 'manipulative', 'selective_empathy', 'emotionless'],
    warm: ['kind_hearted', 'empathetic', 'soft_hearted', 'nurturing', 'gentle', 'selfless', 'lawful_good', 'neutral_good', 'chaotic_good'],
    volatile: ['volatile', 'hot_headed', 'unpredictable', 'moody'],
    exacting: ['control_freak', 'perfectionist', 'fastidious', 'methodical', 'disciplined'],
    vain: ['arrogant', 'prideful', 'vain', 'snobbish', 'entitled', 'status_obsessed'],
    // 2.3.1: more kinds, for the traits she uses most.
    crude: ['crude', 'vulgar', 'trashy', 'politically_incorrect', 'dirty_old_man', 'slutty'],
    glamour: ['glamouring', 'pretentious', 'aesthetic_gatekeeper', 'auteur', 'femme_fatale', 'suave', 'jaded_charmer'],
    innocent: ['innocent', 'sheltered', 'ingenue', 'good_girl', 'damsel', 'gullible', 'trusting_nature', 'muse', 'corrupted_innocent'],
    guardian: ['protector_role', 'fatherly', 'dirty_handed_protector', 'devoted_captor', 'self_sacrificing'],
    cold: ['cold_blooded', 'pragmatic_cruelty', 'contempt_for_weakness', 'aloof', 'insensitive', 'mask_of_sanity', 'torturer'],
    sly: ['social_chameleon', 'manipulator', 'cunning'],
    dreamy: ['romanticising', 'hopeless_romantic', 'imaginative', 'mad_artist', 'quirky'],
    bratty: ['spoiled_brat', 'whiny', 'rebellious', 'prissy', 'party_animal'],
    shy: ['introverted', 'self_conscious', 'cant_say_it', 'sensitive', 'humble', 'modest', 'clumsy', 'slow'],
    unhinged: ['unhinged_nature', 'creepy', 'stalker', 'romantic_stalker'],
    plain: ['down_to_earth', 'honest', 'composed', 'cynical', 'jaded', 'burnout', 'brooding_hero', 'bad_boy'],
};
export const TRAIT_COLOURS = {
    charm: { dark: 'a predator\u2019s charm, warmth used as a lure and switched off once it has done its job', warm: 'real warmth, people trusting it because it is meant', vain: 'charm that needs an audience and sulks without one', volatile: 'dazzling one minute and cutting the next', crude: 'charm with a dirty mouth, landing because it says what others only think', glamour: 'polished to a shine, every line and look staged like a photograph', innocent: 'charming without trying, the sweetness doing the work', guardian: 'charm as reassurance, steady and a little paternal', cold: 'charm worn like a coat, put on for the job and taken off after', sly: 'charm that shifts shape to match whoever it is pointed at', dreamy: 'charm wrapped in a story, making the moment bigger than it is', bratty: 'charm as a demand, sweet only while getting its way', shy: 'charm that comes out sideways, in small dry lines and a quick look away', unhinged: 'charm that is a little too intense, holding a look or a hand a beat too long', plain: 'charm without polish, believable because it does not try' },
    mind: { dark: 'every read becomes leverage, kept for later', warm: 'reading people to help them, even when it is not wanted', exacting: 'patient, planned and tidy, every move thought three steps ahead', vain: 'too sure of their own reads to notice being played', crude: 'reads people for what they want and says it out loud', glamour: 'reads people by their taste and judges them on it', innocent: 'reads people kindly and too generously, missing the lie', guardian: 'reads people for danger first, watching who might hurt the ones in their care', cold: 'reads people as parts, noting weakness without pity', sly: 'reads the room and becomes what it wants', dreamy: 'reads people as characters, filling the gaps with a better story than the truth', bratty: 'reads exactly which button gets a rise', shy: 'reads people closely from the edge, noticing far more than they ever say', unhinged: 'reads people obsessively, keeping every detail', plain: 'reads people without illusions, expecting the worst and mostly right' },
    bed: { dark: 'skill as a way of owning the other person', warm: 'generous and attentive, the other person\u2019s pleasure first', exacting: 'precise, demanding and in charge of every detail', vain: 'performing, wanting to be the best they ever had', volatile: 'all over the place, tender and rough in turns', crude: 'filthy-mouthed and unembarrassed, saying exactly what they want', glamour: 'staged and beautiful, aware of every angle and the light', innocent: 'eager and unpractised, surprised by their own body', guardian: 'careful and watchful, checking on the other person throughout', cold: 'technically perfect and emotionally elsewhere', sly: 'giving each lover the exact version of themselves that lover wants', dreamy: 'turning it into a scene from a film, slow and meaningful', bratty: 'pushing and testing, wanting to be made to', shy: 'hesitant to ask and quietly thrilled when it happens anyway', unhinged: 'too intense, all-consuming and a little frightening', plain: 'unshowy and honest, more interested in the person than the performance' },
    medicine: { dark: 'treatment as power, in what they choose to fix, withhold or try out', warm: 'gentle bedside manner, explaining and comforting', exacting: 'meticulous and intolerant of mess or error', cold: 'clinical and detached, the patient as a case', guardian: 'fierce about the patient, a bad enemy to anyone who hurts them', shy: 'gentle hands and very few words' },
    violence: { dark: 'no hesitation and no remorse, doing what it takes and sometimes more', warm: 'reluctant, using only as much as needed and hating it after', volatile: 'explosive, going from nothing to full force at once', exacting: 'controlled and clean, never more than planned', crude: 'dirty and unglamorous, whatever works', guardian: 'fighting only for someone else, and fighting hardest then', cold: 'efficient and indifferent to pain, theirs or anyone else\u2019s', bratty: 'scrappy and loud, more noise than harm', shy: 'avoided until it can\u2019t be, then shockingly sudden', unhinged: 'out of proportion and hard to predict', plain: 'practical, no flourish and no hesitation' },
    crime: { dark: 'no line they won\u2019t cross to cover it', exacting: 'flawless planning, every risk accounted for', vain: 'can\u2019t resist leaving a signature', crude: 'sloppy and brazen, betting nobody cares', glamour: 'stylish, leaving the job looking like a story', sly: 'blending in until it is done', cold: 'calm and unbothered by the cost to anyone', unhinged: 'erratic and frightening, with no clear line' },
    arts: { dark: 'drawn to ugliness and to people as material', vain: 'needing praise for every piece', exacting: 'never satisfied, working it over and over', crude: 'deliberately ugly and shocking, to get a reaction', glamour: 'beautiful surfaces and fierce opinions about taste', innocent: 'sincere and unguarded work', dreamy: 'romantic and lost in its own world', shy: 'private work, rarely shown', unhinged: 'obsessive, consuming and disturbing', plain: 'honest work about ordinary things' },
    care: { dark: 'care as control, the other fed, kept and watched', warm: 'caring as naturally as breathing', exacting: 'everything just so, and cross when it isn\u2019t', crude: 'rough-handed care with a running commentary of jokes', glamour: 'care as presentation, the tray laid out beautifully', innocent: 'earnest and clumsy care, trying very hard', guardian: 'care as duty and devotion, never off the clock', cold: 'correct care with no comfort in it', dreamy: 'care that imagines the other person far more fragile than they are', bratty: 'care given grudgingly and expecting thanks', shy: 'quiet care, done before anyone notices', unhinged: 'smothering care that will not take no', plain: 'no-nonsense care, a plate and a blanket and no fuss' },
    style: { crude: 'loud, cheap and proud of it', glamour: 'immaculate, considered and expensive-looking', innocent: 'neat and sweet, dressed by someone else\u2019s rules', bratty: 'dressed to provoke', shy: 'dressed not to be noticed', plain: 'practical clothes that never pretend' },
};
