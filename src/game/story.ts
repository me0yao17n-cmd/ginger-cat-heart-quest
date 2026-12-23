// Story content as data. Names are never written literally: use {A} / {S}
// tokens (with cases, e.g. {A:acc}) so the name toggle works everywhere.

export type AlinaEmo = "neutral" | "shy" | "confused" | "happy" | "sad" | "headphones" | "sparkle" | "bed";
export type SashaEmo = "neutral" | "annoyed" | "confused" | "blush" | "headphones" | "thinking" | "bags";
export type DuoPose = "together" | "kiss" | "hug" | "sleep" | "bench" | "cheek" | "peek" | "tap" | "chocolate";
export type BgId =
  | "title" | "parking" | "living" | "kitchen" | "bedroom" | "shop" | "checkout" | "yard" | "home"
  | "morning" | "stairs" | "attic" | "cinema";
export type CatPose = "sit" | "walk" | "happy" | "key";
/** Full-frame illustrations. The cast in the same stage is the fallback if the picture fails. */
export const ALINA_WEAR = ["acdc", "pajama", "hoodie"] as const;
export const SASHA_WEAR = ["grey", "black"] as const;
export type AlinaWear = (typeof ALINA_WEAR)[number];
export type SashaWear = (typeof SASHA_WEAR)[number];
/** Day clothes picked on the morning of day two; worn in every later scene of that day. */
export const ALINA_DAY = ["overalls", "sweater", "dress"] as const;
export const SASHA_DAY = ["zip", "grey", "bomber"] as const;
export type AlinaDay = (typeof ALINA_DAY)[number];
export type SashaDay = (typeof SASHA_DAY)[number];
/** The first act of day two: from there on the people wear their day clothes. */
export const DAY_TWO_ACT = 5;
/** The sleep picture drawn for one pair of chosen night clothes. */
export type SleepScene = `sleep-${AlinaWear}-${SashaWear}`;
/** "sleep" is written in the story; `stageFor` turns it into the picture for the chosen clothes. */
export type SceneId =
  | "sleep" | SleepScene | "walk" | "carbags" | "catmeet" | "spark"
  | "home-window" | "home-sofa" | "home-box" | "home-moment"
  | "hug" | "toys" | "film" | "opera"
  /** "hug-day" is written in the story; `stageFor` turns it into the hug in the jacket he picked. */
  | "hug-day" | `hug-${SashaDay}`;
/** Things drawn into a scene because of an earlier choice; added by `stageFor` in the engine. */
export type Prop = "bed-window" | "bed-sofa" | "bed-box" | "bags-sasha" | "bags-both" | "garland-lit" | "garland-dim" | "toys";
export type Speaker = "alina" | "sasha" | "cat" | "narrator";
export type ActId = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type NodeKind = "line" | "card" | "basket" | "sparks" | "search" | "lock" | "end";
export type Flags = Record<string, string>;

export interface Stage {
  alina?: AlinaEmo;
  sasha?: SashaEmo;
  duo?: DuoPose;
  cat?: boolean;
  catPose?: CatPose;
  car?: boolean;
  scene?: SceneId;
  props?: Prop[];
  /** The people are in the night clothes the player picked; `stageFor` fills in `wear`. */
  home?: boolean;
  wear?: { alina: AlinaWear; sasha: SashaWear };
  /** Day clothes on day two; `stageFor` fills them in from the morning choice. */
  outfit?: { alina: AlinaDay; sasha: SashaDay };
  fx?: "spark";
  /** How lit the room is: the lamp pops in act one, and the secret room is dark until the film starts. */
  light?: Light;
  /** Sprite names once clothes and the emotion are known; `stageFor` fills them in. */
  sprite?: { alina?: string; sasha?: string };
}

export type Light = "dusk" | "pop" | "dark" | "phone" | "garland";

export interface Cond {
  flag: string;
  eq: string;
  next: string;
}

export interface Choice {
  label: string;
  next: string;
  set?: Flags;
  sparks?: number;
  /** Sprite shown on the choice card, so an outfit can be picked by its picture. */
  preview?: string;
}

export interface StoryNode {
  id: string;
  act: ActId;
  bg: BgId;
  kind: NodeKind;
  speaker: Speaker;
  text: string;
  stage: Stage;
  next?: string;
  when?: Cond[];
  choices?: Choice[];
}

export interface ShopItem {
  id: string;
  name: string;
  required: boolean;
  speaker: Speaker;
  text: string;
  stage: Stage;
}

export interface SearchSpot {
  id: string;
  name: string;
  /** A clue that leads to the cat's stash; the rest are just things to look at. */
  required: boolean;
  speaker: Speaker;
  text: string;
  stage: Stage;
  /** Centre of the spot in percent of the attic picture. */
  x: number;
  y: number;
}

export const ACTS: Record<ActId, string> = {
  1: "Переезд", 2: "Магазин", 3: "Рыжий кот", 4: "Первая ночь",
  5: "Утро и коробки", 6: "Рыжий вор", 7: "За железной дверью",
};

type To = string | Choice[] | { when: Cond[]; next: string } | null;

function scene(act: ActId, bg: BgId) {
  return (
    id: string,
    speaker: Speaker,
    text: string,
    stage: Stage,
    to: To,
    kind: NodeKind = "line",
  ): StoryNode => {
    const base: StoryNode = { id, act, bg, kind, speaker, text, stage };
    if (to === null) return base;
    if (typeof to === "string") return { ...base, next: to };
    if (Array.isArray(to)) return { ...base, choices: to };
    return { ...base, when: to.when, next: to.next };
  };
}

const pair = (alina: AlinaEmo, sasha: SashaEmo): Stage => ({ alina, sasha });
const withCat = (alina: AlinaEmo, sasha: SashaEmo, catPose: CatPose = "sit"): Stage => ({ alina, sasha, cat: true, catPose });

const street1 = scene(1, "parking");
const flat1 = scene(1, "living");
const shop = scene(2, "shop");
const yard = scene(3, "yard");
const flat3 = scene(3, "home");
const kitchen1 = scene(1, "kitchen");
const night = scene(4, "bedroom");
const atHome = (alina: AlinaEmo, sasha: SashaEmo, cat = false): Stage => ({ alina, sasha, home: true, ...(cat ? { cat: true } : {}) });
const asleep: Stage = { duo: "sleep", cat: true, scene: "sleep" };
const morning = scene(5, "morning");
const flat6 = scene(6, "morning");
const stairs = scene(6, "stairs");
const attic = scene(6, "attic");
const cinema = scene(7, "cinema");
const film: Stage = { duo: "together", cat: true, scene: "film" };
const invite: Stage = { duo: "together", scene: "opera" };
const inLight = (stage: Stage, light: Light): Stage => ({ ...stage, light });

export const START_ID = "a1_card";
/** Where day one used to stop; saves made there carry on into day two. */
const NIGHT_END_ID = "end";
export const END_ID = "d2_end";

export const NODES: StoryNode[] = [
  // ── Акт 1 · Переезд ──────────────────────────────────────────────
  flat1("a1_card", "narrator", "Новая квартира. Сорок коробок. Один комплект ключей — и тот куда-то делся.", {}, "a1_car", "card"),
  street1("a1_car", "narrator", "Розовая машина, набитая коробками до самой крыши, тормозит у подъезда.", { car: true }, "a1_arrive"),
  street1("a1_arrive", "alina", "Приехали! Наш подъезд. Наш двор. Наша личная лужа!", pair("happy", "neutral"), "a1_keys"),
  street1("a1_keys", "alina", "Я опять потеряла ключи. Они точно были… где-то. Только не смейся.", pair("sad", "neutral"), [
    { label: "Проверить свой карман", next: "a1_keys_pocket", sparks: 1 },
    { label: "Проверить свой рюкзак", next: "a1_keys_alina" },
    { label: "«Может, под ковриком?»", next: "a1_keys_mat" },
  ]),
  street1("a1_keys_pocket", "sasha", "В твоём кармане. В левом. Ты всегда кладёшь их в левый, когда волнуешься.", pair("happy", "blush"), "a1_keys_pocket2"),
  street1("a1_keys_pocket2", "alina", "Ты что, запоминаешь мои привычки? …Не отвечай. Мне нравится.", pair("shy", "blush"), "a1_enter"),
  street1("a1_keys_alina", "alina", "Та-дам! Лежали у меня в рюкзаке.", pair("sparkle", "confused"), "a1_keys_alina2"),
  street1("a1_keys_alina2", "sasha", "Под зарядкой, блокнотом и тремя резинками для волос. Я бы там тоже потерялся.", pair("sparkle", "annoyed"), "a1_keys_alina3"),
  street1("a1_keys_alina3", "alina", "Ещё один саркастичный комментарий — и получишь по плечу. Легонько. Выше я всё равно не достану.", { duo: "tap" }, "a1_enter"),
  street1("a1_keys_mat", "sasha", "{A:voc}, у нас ещё нет коврика.", pair("neutral", "confused"), "a1_keys_mat2"),
  street1("a1_keys_mat2", "alina", "Значит, и ключей под ним нет. Логично.", pair("confused", "confused"), "a1_keys_mat3"),
  street1("a1_keys_mat3", "sasha", "Нашёл. В твоём кармане. Ключи спасены, хозяйка тоже.", pair("happy", "blush"), "a1_enter"),
  flat1(
    "a1_enter",
    "narrator",
    "Дверь открывается. Пахнет свежей краской и чужим ремонтом.",
    {},
    "a1_boxes",
  ),
  flat1("a1_boxes", "alina", "Сорок коробок. С какой начнём?", pair("confused", "neutral"), [
    { label: "С коробки «Кухня»", next: "a1_box_kitchen", sparks: 1 },
    { label: "С коробки «Разное»", next: "a1_box_misc" },
    { label: "С коробки «НЕ ОТКРЫВАТЬ»", next: "a1_box_secret", sparks: 1 },
  ]),
  flat1(
    "a1_box_kitchen",
    "sasha",
    "Открываю «Кухню». Тут один дуршлаг… и твои наушники.",
    pair("confused", "thinking"),
    "a1_box_kitchen2",
  ),
  flat1(
    "a1_box_kitchen2",
    "alina",
    "Нашлись!!! Я думала, они остались в прошлой жизни.",
    pair("headphones", "neutral"),
    "a1_bed",
  ),
  flat1(
    "a1_box_misc",
    "alina",
    "В «Разном» лежит ещё одна коробка. На ней написано «Разное».",
    pair("confused", "neutral"),
    "a1_box_misc2",
  ),
  flat1("a1_box_misc2", "sasha", "Рекурсия. Уважаю.", pair("confused", "thinking"), "a1_bed"),
  flat1(
    "a1_box_secret",
    "sasha",
    "А это кто подписал?",
    pair("shy", "annoyed"),
    "a1_box_secret2",
  ),
  flat1(
    "a1_box_secret2",
    "alina",
    "Я. Там твой подарок на Новый год. Закрой и забудь.",
    pair("shy", "confused"),
    "a1_box_secret3",
  ),
  flat1("a1_box_secret3", "sasha", "…Закрыл. Забыл. Жду.", pair("happy", "blush"), "a1_bed"),
  flat1(
    "a1_bed",
    "narrator",
    "На дне последней коробки обнаруживается мягкая лежанка. Кошачья.",
    pair("bed", "confused"),
    "a1_bed2",
  ),
  flat1("a1_bed2", "sasha", "{A:voc}. У нас нет кота.", pair("bed", "confused"), "a1_bed3"),
  flat1(
    "a1_bed3",
    "alina",
    "ПОКА нет. Лежанка должна настояться. Куда поставим?",
    pair("bed", "neutral"),
    [
      { label: "У окна — смотреть на птиц", next: "a1_bed_window", set: { bedSpot: "window" } },
      {
        label: "У дивана — поближе к нам",
        next: "a1_bed_sofa",
        set: { bedSpot: "sofa" },
        sparks: 1,
      },
      { label: "В коробку. Коты любят коробки", next: "a1_bed_box", set: { bedSpot: "box" } },
    ],
  ),
  flat1("a1_bed_window", "sasha", "Хороший выбор. Птицы — это кошачий телевизор.", { sasha: "thinking" }, "a1_dusk"),
  flat1("a1_bed_sofa", "sasha", "Чтобы ему не было одиноко. Гипотетическому ему.", { sasha: "blush" }, "a1_dusk"),
  flat1("a1_bed_box", "sasha", "Лежанка в коробке. Гениально. И коробка при деле.", { sasha: "thinking" }, "a1_dusk"),

  // Вечер: гаснет свет, дома нечего есть — вот зачем нужен магазин.
  flat1("a1_dusk", "narrator", "К вечеру распакованы три коробки из сорока. За окном темнеет, и {A} щёлкает выключателем.", inLight(pair("neutral", "neutral"), "dusk"), "a1_pop"),
  flat1("a1_pop", "narrator", "Пух! Единственная лампочка, оставшаяся от прежних жильцов, вспыхивает и гаснет. Квартира тонет в сиреневых сумерках.", inLight(pair("confused", "confused"), "pop"), "a1_dark"),
  flat1("a1_dark", "alina", "Ой. Это не я. Это она сама.", inLight(pair("shy", "confused"), "dark"), [
    { label: "Включить фонарик на телефоне", next: "a1_dark_phone", sparks: 1 },
    { label: "Нащупать гирлянду в коробке", next: "a1_dark_garland" },
    { label: "Сидеть в темноте и смеяться", next: "a1_dark_laugh" },
  ]),
  flat1("a1_dark_phone", "sasha", "Так лучше. Держи повыше — я хоть увижу, обо что спотыкаюсь.", inLight(pair("happy", "neutral"), "phone"), "a1_hungry"),
  flat1("a1_dark_garland", "alina", "Нашла гирлянду! Горит… ровно три огонька из двадцати. Уютно, но ужин при таком свете не найти.", inLight(pair("sparkle", "thinking"), "garland"), "a1_hungry"),
  flat1("a1_dark_laugh", "narrator", "Они сидят на полу между коробок и смеются, пока у {S:gen} не урчит в животе — на всю пустую квартиру.", inLight({ duo: "together" }, "dark"), "a1_hungry"),
  kitchen1("a1_hungry", "sasha", "Мы с утра ели только кофе с заправки. Что у нас в холодильнике?", pair("confused", "thinking"), "a1_fridge"),
  kitchen1("a1_fridge", "alina", "Свет. И эхо. Зато хоть тут свет!", pair("confused", "thinking"), "a1_kettle"),
  kitchen1("a1_kettle", "sasha", "Чайник я нашёл. Чая нет. Кружки в пыли от коробок, а мыть их нечем.", pair("neutral", "annoyed"), "a1_list"),
  kitchen1("a1_list", "alina", "Значит, список: лампочка, ужин, чай и губка. Магазин у дома работает до одиннадцати!", pair("sparkle", "neutral"), "a1_time"),
  kitchen1("a1_time", "sasha", "На часах 22:38. Обуваемся.", pair("happy", "neutral"), "a2_card"),

  // ── Акт 2 · Магазин ──────────────────────────────────────────────
  shop("a2_card", "narrator", "Магазин у дома. До закрытия двадцать минут. Список из четырёх пунктов. Что может пойти не так?", {}, "a2_plan", "card"),
  shop("a2_plan", "sasha", "План простой: лампочка, пельмени, чай, губка. Зашли и вышли.", pair("neutral", "neutral"), "a2_plan2"),
  shop("a2_plan2", "alina", "Конечно. Только по списку.", pair("sparkle", "neutral"), "a2_plan3"),
  shop("a2_plan3", "narrator", "В это не верит никто. Даже список.", pair("sparkle", "neutral"), "a2_basket"),
  shop(
    "a2_basket",
    "narrator",
    "Собери корзину: нажимай на товары на полке. В списке — пельмени, чай, лампочка и губка.",
    pair("neutral", "neutral"),
    { when: [{ flag: "catFood", eq: "yes", next: "a2_cash_food" }], next: "a2_cash_plain" },
    "basket",
  ),
  shop("a2_cash_food", "sasha", "Итого: пельмени, чай, лампочка, губка… и корм для кота, которого нет.", pair("happy", "confused"), "a2_cash_food2"),
  shop("a2_cash_food2", "alina", "Лежанка есть, корм есть. Вселенная поймёт намёк.", pair("sparkle", "blush"), "a2_cash_close"),
  shop("a2_cash_plain", "sasha", "Всё по списку. Ну, почти. Я нами горжусь.", pair("happy", "neutral"), "a2_cash_plain2"),
  shop("a2_cash_plain2", "alina", "Мы взрослые, ответственные люди с губкой по имени Геннадий.", pair("sparkle", "thinking"), "a2_cash_close"),
  shop("a2_cash_close", "narrator", "Кассирша пробивает последний товар и гасит половину света. Успели — за две минуты до закрытия.", pair("happy", "blush"), "a2_bags"),
  shop(
    "a2_bags",
    "narrator",
    "Два пакета. Сорок метров до подъезда. Кто несёт?",
    pair("confused", "thinking"),
    [
      { label: "{S} — оба, он сильный", next: "a2_bags_sasha", set: { bags: "sasha" } },
      { label: "Поровну — мы же команда", next: "a2_bags_both", set: { bags: "both" }, sparks: 1 },
      { label: "Пакеты поедут в машине", next: "a2_bags_car", set: { bags: "car" } },
    ],
  ),
  shop(
    "a2_bags_sasha",
    "sasha",
    "Я не против. Но запомни этот момент.",
    pair("happy", "bags"),
    "a3_card",
  ),
  shop(
    "a2_bags_both",
    "narrator",
    "Они берут по пакету. Свободные руки находят друг друга сами.",
    { duo: "together", scene: "walk" },
    "a3_card",
  ),
  shop(
    "a2_bags_car",
    "sasha",
    "До подъезда сорок метров.",
    pair("shy", "confused"),
    "a2_bags_car2",
  ),
  shop(
    "a2_bags_car2",
    "alina",
    "Она скучает одна на парковке. Пусть покатается.",
    { car: true, scene: "carbags" },
    "a3_card",
  ),

  // ── Акт 3 · Рыжий кот ────────────────────────────────────────────
  yard(
    "a3_card",
    "narrator",
    "Ночной двор. Мокрый асфальт. Кто-то внимательно наблюдает из-под скамейки.",
    {},
    "a3_lamp",
    "card",
  ),
  yard(
    "a3_lamp",
    "narrator",
    "Фонарь у подъезда мигает розовым. Раньше он так не делал.",
    { duo: "together" },
    "a3_hear",
  ),
  yard("a3_hear", "alina", "Ты слышал?", pair("confused", "headphones"), "a3_hear2"),
  yard("a3_hear2", "sasha", "Что? У меня музыка.", pair("confused", "headphones"), "a3_cat"),
  yard(
    "a3_cat",
    "narrator",
    "Из-под скамейки выходит кот. Рыжий, как закат с выкрученной насыщенностью.",
    { ...withCat("sparkle", "headphones", "walk"), scene: "catmeet" },
    "a3_meow",
  ),
  yard("a3_meow", "cat", "Мр-р-ряу.", withCat("sparkle", "headphones"), [
    { label: "Присесть и протянуть руку", next: "a3_hand", sparks: 1 },
    { label: "Чем-нибудь угостить", next: "a3_feed" },
    { label: "«{S:voc}, сними наушники»", next: "a3_phones" },
  ]),
  yard(
    "a3_hand",
    "narrator",
    "{A} садится на корточки. Кот думает секунды три — и делает шаг навстречу.",
    withCat("shy", "neutral", "walk"),
    "a3_touch",
  ),
  yard("a3_feed", "alina", "Сейчас-сейчас, у нас же был пакет…", withCat("confused", "thinking"), {
    when: [{ flag: "catFood", eq: "yes", next: "a3_feed_food" }],
    next: "a3_feed_none",
  }),
  yard(
    "a3_feed_food",
    "alina",
    "Корм! НА ВСЯКИЙ СЛУЧАЙ! Я же говорила!",
    withCat("sparkle", "confused"),
    "a3_feed_food2",
  ),
  yard(
    "a3_feed_food2",
    "sasha",
    "…Ладно. Ты была права. Запишу в календарь.",
    withCat("happy", "blush", "happy"),
    "a3_touch",
  ),
  yard(
    "a3_feed_none",
    "sasha",
    "У нас есть замороженные пельмени, лампочка и губка.",
    withCat("confused", "thinking"),
    "a3_feed_none2",
  ),
  yard(
    "a3_feed_none2",
    "narrator",
    "Кот смотрит на губку с уважением, но без аппетита. И всё равно подходит.",
    withCat("happy", "neutral", "walk"),
    "a3_touch",
  ),
  yard("a3_phones", "sasha", "О. Кот.", withCat("happy", "confused"), "a3_phones2"),
  yard("a3_phones2", "cat", "Мя.", withCat("happy", "blush"), "a3_touch"),
  yard(
    "a3_touch",
    "narrator",
    "Кот нюхает пальцы {A:gen}, потом рукав {S:gen} — и трётся лбом о них обоих сразу. Он вам доверяет.",
    withCat("happy", "blush", "happy"),
    [
      { label: "Погладить кота", next: "a3_pet", sparks: 1, set: { catTrust: "yes" } },
      { label: "Подождать — пусть привыкнет", next: "a3_wait" },
    ],
  ),
  yard("a3_pet", "narrator", "Ладони встречаются в тёплой рыжей шерсти. Кот закрывает глаза. На секунду весь двор становится тише.", withCat("shy", "blush", "happy"), "a3_spark"),
  yard("a3_wait", "narrator", "Они не торопят его. Кот сам кладёт лапу на их руки — как будто скрепляет договор.", withCat("happy", "neutral", "happy"), "a3_spark"),
  yard(
    "a3_spark",
    "narrator",
    "Щёлк. Между ними троими проскакивает искра — розовая, тёплая и совсем не статическая.",
    { alina: "sparkle", sasha: "confused", cat: true, catPose: "happy", fx: "spark", scene: "spark" },
    "a3_spark2",
  ),
  yard("a3_spark2", "alina", "Ты это видел?!", withCat("sparkle", "confused"), "a3_spark3"),
  yard(
    "a3_spark3",
    "sasha",
    "Фонарь перестал мигать. И у меня наушники играют… без телефона.",
    withCat("sparkle", "headphones"),
    [
      { label: "«Это магия»", next: "a3_magic", sparks: 1 },
      { label: "«Это статика. От куртки»", next: "a3_static" },
      { label: "Спросить у кота", next: "a3_ask", sparks: 1 },
    ],
  ),
  yard("a3_magic", "sasha", "Я не знаю, как это работает. И впервые мне не хочется разбираться — пусть просто будет.", withCat("happy", "thinking", "happy"), "a3_dark"),
  yard("a3_static", "narrator", "Кот смотрит на {S:acc} с жалостью. Так смотрят на тех, кто ещё не понял.", withCat("happy", "annoyed"), "a3_dark"),
  yard("a3_ask", "cat", "…Мр-р.", { alina: "sparkle", sasha: "confused", cat: true, catPose: "happy", fx: "spark" }, "a3_ask2"),
  yard("a3_ask2", "narrator", "Искра вспыхивает ещё раз. Кажется, это было «да».", withCat("happy", "blush"), "a3_dark"),

  // Сложная мини-игра внутри истории: зажечь погасшую гирлянду над подъездом.
  yard("a3_dark", "narrator", "И тут фонарь гаснет совсем. А вместе с ним — гирлянда над подъездом. Двор проваливается в темноту.", withCat("confused", "confused"), "a3_dark2"),
  yard("a3_dark2", "cat", "Мр-ряу!", { alina: "sparkle", sasha: "confused", cat: true, catPose: "happy", fx: "spark" }, "a3_dark3"),
  yard("a3_dark3", "alina", "С его хвоста разлетаются искры! Розовые — тёплые, лови их. А голубые не трогай: они кусаются холодом.", withCat("sparkle", "neutral", "happy"), "a3_game"),
  yard(
    "a3_game",
    "narrator",
    "Зажги гирлянду над подъездом: поймай шестнадцать розовых искр. Они гаснут быстро, а голубых стало больше.",
    withCat("sparkle", "neutral", "happy"),
    { when: [{ flag: "garland", eq: "lit", next: "a3_game_won" }], next: "a3_game_lost" },
    "sparks",
  ),
  yard("a3_game_won", "narrator", "Гирлянда вспыхивает от первого до последнего огонька. Двор снова тёплый, а кот выглядит так, будто всё это придумал он.", withCat("sparkle", "blush", "happy"), "a3_home"),
  yard("a3_game_lost", "narrator", "Искры ускользают, и гирлянда остаётся тёмной. Кот вздыхает, трогает лапой провод — и над дверью загорается один упрямый огонёк. Дорогу видно.", withCat("shy", "neutral"), "a3_home"),
  yard(
    "a3_home",
    "narrator",
    "Кот идёт за ними до самой двери — так, будто знает дорогу.",
    { duo: "together", cat: true, catPose: "walk" },
    {
      when: [
        { flag: "bedSpot", eq: "sofa", next: "a3_home_sofa" },
        { flag: "bedSpot", eq: "box", next: "a3_home_box" },
      ],
      next: "a3_home_window",
    },
  ),
  flat3(
    "a3_home_window",
    "narrator",
    "В квартире он сразу находит лежанку у окна, сворачивается и смотрит на ночной город. Будто она всегда была его.",
    { cat: true, scene: "home-window" },
    "a3_name",
  ),
  flat3(
    "a3_home_sofa",
    "narrator",
    "В квартире он сразу находит лежанку у дивана, ложится и строго смотрит на них: мол, садитесь уже рядом.",
    { cat: true, scene: "home-sofa" },
    "a3_name",
  ),
  flat3(
    "a3_home_box",
    "narrator",
    "В квартире он сразу находит коробку с лежанкой, залезает внутрь и торчит оттуда одними ушами.",
    { cat: true, scene: "home-box" },
    "a3_name",
  ),
  flat3("a3_name", "alina", "Лежанка была не зря. Как назовём нашего маленького волшебника?", { duo: "cheek", cat: true, scene: "home-moment" }, [
    { label: "Искра — за первое чудо", next: "a3_name2", set: { catName: "Искра" } },
    { label: "Персик — за рыжие щёки", next: "a3_name2", set: { catName: "Персик" } },
    { label: "Пиксель — маленький, но важный", next: "a3_name2", set: { catName: "Пиксель" } },
  ]),
  flat3(
    "a3_name2",
    "sasha",
    "{catName}. Звучит как имя того, кто уже считает эту квартиру своей. И, честно, я не против.",
    { duo: "hug", cat: true, scene: "home-moment" },
    "a3_tail",
  ),
  flat3("a3_tail", "narrator", "Кот зевает. С кончика хвоста сыплются розовые искры.", { duo: "hug", cat: true, fx: "spark", scene: "home-moment" }, "a4_card"),

  // ── Акт 4 · Первая ночь ──────────────────────────────────────────
  night("a4_card", "narrator", "Полночь. Пельмени съедены, чай заварен, лампочка вкручена. Осталось самое сложное — найти, в чём спать.", {}, "a4_box", "card"),
  night("a4_box", "alina", "Коробка «Одежда» где-то в середине башни. Под рукой только то, что лежало сверху. В чём я сплю?", pair("confused", "thinking"), [
    { label: "В футболке {S:gen} с AC/DC", next: "a4_a_acdc", set: { alinaWear: "acdc" }, sparks: 1, preview: "alina-home-acdc" },
    { label: "В своей розовой пижаме со звёздами", next: "a4_a_pajama", set: { alinaWear: "pajama" }, preview: "alina-home-pajama" },
    { label: "В огромном худи {S:gen}", next: "a4_a_hoodie", set: { alinaWear: "hoodie" }, preview: "alina-home-hoodie" },
  ]),
  night("a4_a_acdc", "alina", "Серая, мягкая, до колен и с красным AC/DC во всю грудь. Всё. Она теперь моя.", { alina: "happy", home: true }, "a4_s"),
  night("a4_a_pajama", "alina", "Звёздочки на месте, чай в руках. Я официально дома.", { alina: "happy", home: true }, "a4_s"),
  night("a4_a_hoodie", "alina", "Рукава на ладонь длиннее рук. Идеально. Обратно не отдам.", { alina: "happy", home: true }, "a4_s"),
  night("a4_s", "sasha", "А мне что осталось?", { sasha: "thinking" }, [
    { label: "Тёплая серая пижама и чёрные штаны", next: "a4_s_grey", set: { sashaWear: "grey" }, sparks: 1, preview: "sasha-home-grey" },
    { label: "Чёрная футболка и клетчатые штаны", next: "a4_s_black", set: { sashaWear: "black" }, preview: "sasha-home-black" },
  ]),
  night("a4_s_grey", "sasha", "Тёплая. Как знал, что батареи тут пока только делают вид.", atHome("happy", "blush"), {
    when: [{ flag: "alinaWear", eq: "acdc", next: "a4_shirt" }], next: "a4_warm",
  }),
  night("a4_s_black", "sasha", "Футболка привычная, штаны в клетку. К первой ночи готов.", atHome("happy", "neutral"), {
    when: [{ flag: "alinaWear", eq: "acdc", next: "a4_shirt" }], next: "a4_warm",
  }),
  night("a4_shirt", "sasha", "Вообще-то это была моя любимая футболка.", atHome("happy", "blush"), "a4_shirt2"),
  night("a4_shirt2", "alina", "Была. Теперь в ней живу я.", atHome("happy", "blush"), "a4_warm"),
  night("a4_warm", "narrator", "Батареи еле тёплые. {S} молча накидывает на {A:acc} плед — и обнимает её вместе с пледом, так что наружу торчит одна макушка.", { duo: "hug", cat: true, scene: "hug" }, "a4_warm2"),
  night("a4_warm2", "alina", "…Всё. Я передумала мёрзнуть.", { duo: "hug", cat: true, scene: "hug" }, "a4_tea"),
  night("a4_tea", "narrator", "Чай с бергамотом пахнет как «всё будет хорошо». {catName} обходит спальню по кругу и принимает её.", atHome("happy", "neutral", true), "a4_talk"),
  night("a4_talk", "alina", "Знаешь, чего я боялась? Что в новой квартире будет чужое эхо.", atHome("sad", "neutral", true), [
    { label: "Обнять её", next: "a4_hug", sparks: 1 },
    { label: "Пошутить про коробки", next: "a4_joke" },
    { label: "Спросить у кота", next: "a4_askcat" },
  ]),
  night("a4_hug", "narrator", "{S} молча обнимает её — крепко, вместе с пледом и всеми её страхами.", { duo: "hug", cat: true, scene: "hug" }, "a4_hug2"),
  night("a4_hug2", "sasha", "Эхо уже наше. Оно сегодня весь день смеялось твоим голосом.", { duo: "hug", cat: true, scene: "hug" }, "a4_bed"),
  night("a4_joke", "sasha", "Какое эхо? Тут тридцать семь коробок, звуку негде развернуться.", atHome("happy", "thinking", true), "a4_bed"),
  night("a4_askcat", "cat", "Мрр.", atHome("happy", "confused", true), "a4_askcat2"),
  night("a4_askcat2", "narrator", "В пустой комнате мурчание звучит в два раза громче. Хорошее эхо. Своё.", atHome("happy", "blush", true), "a4_bed"),
  night("a4_bed", "narrator", "Свет гаснет. {catName} перебирается с лежанки на одеяло и сворачивается у них в ногах.", asleep, "a4_bed2"),
  night("a4_bed2", "alina", "{S:voc}… а завтра разберём остальные коробки?", asleep, "a4_bed3"),
  night("a4_bed3", "sasha", "Завтра. Или послезавтра. Мы же дома.", asleep, {
    when: [{ flag: "garland", eq: "lit", next: "a4_out_lit" }], next: "a4_out_dim",
  }),
  night("a4_out_lit", "narrator", "За окном горит гирлянда, которую они зажгли втроём. Весь двор спит под её розовым светом.", asleep, NIGHT_END_ID),
  night("a4_out_dim", "narrator", "За окном, над подъездом, горит один упрямый огонёк. Этой ночью его хватает.", asleep, NIGHT_END_ID),
  night(NIGHT_END_ID, "narrator", "Ночь проходит тихо. А утро начинается с солнца во всё окно: штор у них пока нет.", asleep, "d2_card"),

  // ── День второй · Акт 5 · Утро и коробки ─────────────────────────
  morning("d2_card", "narrator", "Утро второго дня. Солнце, тридцать семь коробок и рыжий будильник без кнопки «отложить».", {}, "d2_wake", "card"),
  morning("d2_wake", "narrator", "{catName} будит обоих ровно в восемь: садится {S:dat} на грудь и смотрит в упор, пока тот не откроет глаза.", atHome("happy", "confused", true), "d2_wake2"),
  morning("d2_wake2", "sasha", "Доброе утро. Кажется, у нас завёлся будильник. Рыжий. И он хочет завтрак.", atHome("happy", "blush", true), "d2_dress"),
  morning("d2_dress", "alina", "Коробка «Одежда» нашлась! Она стояла под коробкой «Одежда-2». Что мне сегодня надеть?", { alina: "happy", home: true }, [
    { label: "Комбинезон", next: "d2_a_overalls", set: { alinaDay: "overalls" }, preview: "alina-day-overalls" },
    { label: "Лавандовый свитер", next: "d2_a_sweater", set: { alinaDay: "sweater" }, preview: "alina-day-sweater" },
    { label: "Чёрное платье", next: "d2_a_dress", set: { alinaDay: "dress" }, preview: "alina-day-dress" },
  ]),
  morning("d2_a_overalls", "alina", "Комбинезон! В нём шесть карманов. Сегодня я не потеряю ни одного ключа.", { alina: "happy" }, "d2_s"),
  morning("d2_a_sweater", "alina", "Лавандовый. Мягкий, как облако, и рукава можно натянуть на ладони.", { alina: "happy" }, "d2_s"),
  morning("d2_a_dress", "alina", "Чёрное платье. Да, чтобы разбирать коробки. Коробки тоже заслуживают красоты.", { alina: "happy" }, "d2_s"),
  morning("d2_s", "sasha", "А мне что? Только не говори «что-нибудь по размеру».", { sasha: "thinking", home: true }, [
    { label: "Чёрная зипка с белыми линиями", next: "d2_s_zip", set: { sashaDay: "zip" }, preview: "sasha-day-zip", sparks: 1 },
    { label: "Серое худи на три размера больше", next: "d2_s_grey", set: { sashaDay: "grey" }, preview: "sasha-day-grey" },
    { label: "Широкий вишнёвый бомбер", next: "d2_s_bomber", set: { sashaDay: "bomber" }, preview: "sasha-day-bomber" },
  ]),
  morning("d2_s_zip", "sasha", "Зипка. Никто не знает, что на ней нарисовано: молнии, корни или кардиограмма. Я тоже. За это и люблю.", pair("happy", "blush"), "d2_look"),
  morning("d2_s_grey", "sasha", "Худи на три размера больше. В рукавах можно прятать руки, отвёртку и при желании кота.", pair("happy", "blush"), "d2_look"),
  morning("d2_s_bomber", "sasha", "Бомбер. Широкий, как мои планы на сегодня: разобрать хотя бы одну коробку.", pair("happy", "blush"), "d2_look"),
  morning("d2_look", "alina", "Ну вот. Теперь мы похожи на людей, которые умеют разбирать коробки.", pair("happy", "blush"), "d2_boxes"),
  morning("d2_boxes", "sasha", "Предлагаю систему: я открываю, а ты говоришь «ой, это же…» — и пропадаешь на полчаса.", pair("neutral", "thinking"), "d2_boxes2"),
  morning("d2_boxes2", "alina", "Это не система. Это просто я.", pair("happy", "neutral"), "d2_find"),
  morning("d2_find", "narrator", "{A} срезает скотч с коробки без подписи, заглядывает внутрь — и замирает.", pair("confused", "neutral"), "d2_find2"),
  morning("d2_find2", "alina", "Ой… {S:voc}. Смотри, кто тут.", pair("shy", "confused"), "d2_toys"),
  morning("d2_toys", "narrator", "В коробке, прижавшись друг к другу, сидят трое: жёлтый Пикачу, Май Мелоди в розовом капюшоне и плюшевая обезьянка с длинными лапами. Доехали. Все.", { alina: "happy", sasha: "blush", scene: "toys" }, "d2_toys2"),
  morning("d2_toys2", "alina", "Мои хорошие… Кого достать первым?", { alina: "happy", sasha: "blush", scene: "toys" }, [
    { label: "Пикачу", next: "d2_pika", set: { toy: "pika" } },
    { label: "Май Мелоди", next: "d2_melody", set: { toy: "melody" } },
    { label: "Обезьянку", next: "d2_monkey", set: { toy: "monkey" } },
  ]),
  morning("d2_pika", "alina", "Пикачу! Помнишь? Ты принёс его просто так, без повода. Сказал: «Он жёлтый, как твоё настроение по утрам».", pair("happy", "blush"), "d2_pika2"),
  morning("d2_pika2", "sasha", "По утрам после кофе. Важное уточнение.", pair("happy", "thinking"), "d2_love"),
  morning("d2_melody", "alina", "Май Мелоди. Ты подарил её, когда мне было грустно, и сказал, что у неё работа — слушать.", pair("happy", "blush"), "d2_melody2"),
  morning("d2_melody2", "sasha", "Она справлялась лучше меня. Я только чай носил.", pair("shy", "blush"), "d2_love"),
  morning("d2_monkey", "alina", "А обезьянка! Ты сказал, что она похожа на меня: обнимает всё, до чего дотянется.", pair("happy", "blush"), "d2_monkey2"),
  morning("d2_monkey2", "sasha", "И не отпускает. Я не жаловался.", pair("shy", "blush"), "d2_love"),
  morning("d2_love", "alina", "Знаешь, почему они самые любимые? Не потому что мягкие. Потому что каждого из них подарил ты.", pair("shy", "blush"), "d2_love2"),
  morning("d2_love2", "alina", "Я всю дорогу боялась, что эта коробка потеряется. Всё остальное можно купить заново. А их — нет.", pair("sad", "neutral"), [
    { label: "Обнять её — вместе со всеми тремя", next: "d2_love_hug", set: { toys: "out" }, sparks: 1 },
    { label: "Посадить их на самое видное место", next: "d2_love_shelf", set: { toys: "out" } },
    { label: "Пообещать им четвёртого друга", next: "d2_love_new", set: { toys: "out" }, sparks: 1 },
  ]),
  morning("d2_love_hug", "narrator", "{S} обнимает её вместе с Пикачу, Май Мелоди и обезьянкой. Обезьянка оказывается зажата посередине и, кажется, совершенно счастлива.", { duo: "hug", scene: "hug-day" }, "d2_love3"),
  morning("d2_love_shelf", "sasha", "Тогда им — лучшее место в доме. На подоконник: пусть первыми видят, как мы возвращаемся.", pair("happy", "neutral"), "d2_love3"),
  morning("d2_love_new", "sasha", "Никуда они не денутся. И вообще, им нужен четвёртый — для компании. Я займусь.", pair("happy", "blush"), "d2_love3"),
  morning("d2_love3", "alina", "Всё. Теперь тут точно дом. Они на месте — значит, и я на месте.", pair("happy", "blush"), "d2_thief_card"),

  // ── Акт 6 · Рыжий вор ────────────────────────────────────────────
  stairs("d2_thief_card", "narrator", "Старая одесская парадная. Чугунные перила, цветные стёкла — и один рыжий вор.", {}, "d2_key", "card"),
  flat6("d2_key", "narrator", "На дне коробки что-то звякает. Старый ключ с витой головкой — тяжёлый, тёмный и явно не от этой квартиры. На головке выбита крошечная кошка.", pair("confused", "thinking"), "d2_key2"),
  flat6("d2_key2", "sasha", "Не наш. Наверное, остался от прежних жильцов. Интересно, что он открывает.", pair("confused", "thinking"), "d2_key3"),
  flat6("d2_key3", "narrator", "{catName} смотрит на ключ. Ключ блестит. Секунда — и ключ уже в зубах, а рыжий хвост мелькает в дверях.", withCat("confused", "confused", "key"), "d2_key4"),
  flat6("d2_key4", "alina", "Нет-нет-нет! {catName}, вернись! Он же потеряется, он тут всего второй день!", pair("sad", "confused"), "d2_key5"),
  flat6("d2_key5", "sasha", "Дверь! Мы не закрыли дверь. Бежим.", pair("sad", "annoyed"), "d2_st"),
  stairs("d2_st", "narrator", "Вчера, в темноте, они проскочили парадную не глядя. А она старше их обоих вместе взятых: стёртый мрамор ступеней, чугунные завитки перил и витраж, который красит стены в жёлтое и синее.", pair("sparkle", "neutral"), "d2_st2"),
  stairs("d2_st2", "alina", "Как тут красиво… И мы здесь живём?", pair("sparkle", "blush"), "d2_st3"),
  stairs("d2_st3", "narrator", "Где-то наверху звякает железо. Дзынь. Дзынь. Ключ считает ступеньки.", pair("confused", "thinking"), [
    { label: "Бежать наверх на звук", next: "d2_run" },
    { label: "Заглянуть за старые почтовые ящики", next: "d2_mail", set: { postcard: "yes" }, sparks: 1 },
    { label: "Позвать: «кс-кс-кс»", next: "d2_call" },
  ]),
  stairs("d2_run", "sasha", "Третий этаж… четвёртый… Кто придумал дома без лифта?", pair("happy", "annoyed"), "d2_up"),
  stairs("d2_mail", "narrator", "За рядом жестяных ящиков застряла пожелтевшая открытка: «С новосельем! Пусть в этом доме вас всегда кто-нибудь ждёт».", pair("happy", "thinking"), "d2_mail2"),
  stairs("d2_mail2", "alina", "Кто-то тоже когда-то сюда въезжал. И его тоже ждали. Оставим на месте — пусть приносит удачу.", pair("shy", "blush"), "d2_up"),
  stairs("d2_call", "narrator", "Между прутьями перил этажом выше показывается рыжая морда с ключом. Смотрит. Убеждается, что за ней идут. Исчезает.", withCat("happy", "annoyed", "key"), "d2_call2"),
  stairs("d2_call2", "sasha", "Он не убегает. Он нас ведёт.", pair("confused", "thinking"), "d2_up"),
  stairs("d2_up", "narrator", "Последний этаж. Выше — только узкая лесенка и приоткрытая дверь. Из щели торчит кончик рыжего хвоста — и втягивается внутрь.", pair("confused", "confused"), "d2_attic"),
  attic("d2_attic", "narrator", "Чердак пахнет пылью, сухим деревом и немножко морем. Из слухового окна падает столб света, и в нём медленно кружатся пылинки.", pair("sparkle", "neutral"), "d2_attic2"),
  attic("d2_attic2", "alina", "Его нигде нет… А вдруг он залез туда, откуда не сможет слезть?", pair("sad", "thinking"), "d2_attic3"),
  attic("d2_attic3", "sasha", "Он кот. Он слезет откуда угодно. Давай искать: я слева, ты справа.", pair("sad", "neutral"), "d2_search"),
  attic("d2_search", "narrator", "Обыщи чердак: нажимай на отметки. Где-то здесь кот устроил тайник — ищи следы лап и рыжую шерсть. Нужны три улики.", {}, "d2_stash", "search"),
  attic("d2_stash", "narrator", "За газетами — гнездо из старого шарфа, а в нём сокровища: пуговицы, чайная ложка, ёлочный шарик, одинокая серёжка и обрывок киноплёнки. И {catName}, очень довольный собой.", withCat("happy", "confused", "happy"), "d2_stash2"),
  attic("d2_stash2", "alina", "Так вот куда в этом доме пропадают вещи!", withCat("sparkle", "confused", "happy"), "d2_stash3"),
  attic("d2_stash3", "narrator", "Кот встаёт, потягивается, берёт ключ — и кладёт его у низкой железной двери в конце чердака. На двери висит старый замок.", withCat("confused", "thinking", "key"), "d2_stash4"),
  attic("d2_stash4", "alina", "Он его не украл. Он показывает, от чего этот ключ!", withCat("sparkle", "confused"), "d2_stash5"),
  attic("d2_stash5", "sasha", "Замок заржавел. Тут нужна не сила, а терпение: поворачивать, только когда бегунок встанет в светлую зону.", withCat("happy", "thinking"), "d2_lock"),
  attic(
    "d2_lock",
    "narrator",
    "Открой старый замок: нажимай «Повернуть ключ», когда бегунок в светлой зоне. Нужно три щелчка, и с каждым бегунок быстрее.",
    withCat("happy", "thinking"),
    { when: [{ flag: "lock", eq: "picked", next: "d2_lock_won" }], next: "d2_lock_cat" },
    "lock",
  ),
  attic("d2_lock_won", "narrator", "Щёлк. Щёлк. Щёлк. Замок сдаётся и падает {S:dat} в ладонь — тяжёлый и тёплый.", withCat("sparkle", "blush", "happy"), "d2_room_card"),
  attic("d2_lock_cat", "narrator", "Замок упрямится. {catName} вздыхает, трогает дужку лапой — проскакивает розовая искра, и замок открывается сам. Кот делает вид, что так и было задумано.", { ...withCat("sparkle", "confused", "happy"), fx: "spark" }, "d2_room_card"),

  // ── Акт 7 · За железной дверью ───────────────────────────────────
  cinema("d2_room_card", "narrator", "За железной дверью должна была быть крыша. Но у этого дома на всё своё мнение.", {}, "d2_room", "card"),
  cinema("d2_room", "narrator", "Дверь открывается со вздохом. Ни неба, ни голубей. Темнота, запах старого бархата — и два кресла, развёрнутые к белой простыне на стене.", inLight(pair("confused", "confused"), "dark"), "d2_room2"),
  cinema("d2_room2", "alina", "Это… кинотеатр? На чердаке? На двоих?!", inLight(pair("sparkle", "confused"), "dark"), "d2_room3"),
  cinema("d2_room3", "sasha", "Проектор. Плёночный. Ему лет шестьдесят — и на нём ни пылинки. Кто-то за ним ухаживает.", inLight(pair("confused", "thinking"), "dark"), "d2_room4"),
  cinema("d2_room4", "narrator", "На жестяной коробке от плёнки — выцветшая надпись от руки: «Кв. 12. Наши новоселья». Двенадцатая квартира — это их квартира.", inLight(pair("shy", "thinking"), "dark"), "d2_room5"),
  cinema("d2_room5", "sasha", "Плёнка уже заряжена. Только проводка тут мёртвая. Как его запустить?", inLight(withCat("confused", "thinking"), "dark"), [
    { label: "Покрутить ручку проектора", next: "d2_crank" },
    { label: "Поискать рубильник", next: "d2_switch", sparks: 1 },
    { label: "Попросить кота", next: "d2_askcat", sparks: 1 },
  ]),
  cinema("d2_crank", "sasha", "Идёт туго… Есть один кадр. И ещё один. Такими темпами досмотрим к следующему новоселью.", inLight(withCat("happy", "annoyed"), "dark"), "d2_spark"),
  cinema("d2_switch", "narrator", "{A} находит за креслом щиток. Внутри вместо пробок — клочок рыжей шерсти и записка: «Не чинить. Он сам».", inLight(withCat("confused", "thinking"), "dark"), "d2_spark"),
  cinema("d2_askcat", "alina", "{catName}, ты же у нас главный по электричеству. Покажешь?", inLight(withCat("happy", "confused"), "dark"), "d2_spark"),
  cinema("d2_spark", "narrator", "{catName} запрыгивает на проектор и кладёт хвост на корпус лампы. Щёлк — розовая искра. Проектор вздрагивает и начинает стрекотать.", { ...withCat("sparkle", "confused", "happy"), fx: "spark" }, "d2_film"),
  cinema("d2_film", "narrator", "Они опускаются в кресла, {catName} устраивается между ними. На простыне проступает чёрно-белый двор. Их двор — только деревья вдвое ниже.", film, "d2_film2"),
  cinema("d2_film2", "narrator", "Двое тащат в парадную сундук — тот самый, с чердака. Девушка смеётся, роняет ключи, а потом ищет их везде, кроме собственного кармана.", film, "d2_film3"),
  cinema("d2_film3", "alina", "Ищет ключи… {S:voc}, это же я. Вчера.", film, "d2_film4"),
  cinema("d2_film4", "narrator", "Плёнка щёлкает, и годы меняются: другие платья, другие причёски, другие пары. Одна и та же дверь. Одни и те же сорок коробок. И в каждом кадре, с самого краю, сидит рыжий кот.", film, "d2_film5"),
  cinema("d2_film5", "sasha", "Один и тот же кот. С искрой на хвосте. Но коты столько не живут.", film, "d2_film6"),
  cinema("d2_film6", "cat", "Мр-р.", film, [
    { label: "«Это ты нас выбрал?»", next: "d2_chose", sparks: 1 },
    { label: "«Сколько же тебе лет?!»", next: "d2_age" },
    { label: "Молча почесать его за ухом", next: "d2_scratch", sparks: 1 },
  ]),
  cinema("d2_chose", "narrator", "Кот медленно моргает. На кошачьем это значит «да», «давно» и «не задавайте глупых вопросов».", film, "d2_blank"),
  cinema("d2_age", "narrator", "Кот зевает во всю пасть. Вопрос признан невежливым и остаётся без ответа.", film, "d2_blank"),
  cinema("d2_scratch", "narrator", "Мурчание заглушает стрёкот проектора. Некоторые тайны не обязательно разгадывать — достаточно почесать их за ухом.", film, "d2_blank"),
  cinema("d2_blank", "narrator", "Последний кадр — пустой. Белый прямоугольник и подпись от руки: «А здесь будете вы».", pair("shy", "thinking"), {
    when: [{ flag: "postcard", eq: "yes", next: "d2_blank_card" }], next: "d2_cam",
  }),
  cinema("d2_blank_card", "alina", "Тот же почерк, что на открытке в парадной! «Пусть вас всегда кто-нибудь ждёт»… Нас ждали. Буквально.", pair("sparkle", "blush"), "d2_cam"),
  cinema("d2_cam", "narrator", "На полке под проектором лежит старый фотоаппарат с моментальной печатью. Внутри — одна-единственная карточка.", pair("happy", "thinking"), "d2_pose"),
  cinema("d2_pose", "alina", "Один кадр. Без права на дубль. Как снимаемся?", withCat("happy", "neutral"), [
    { label: "Все втроём, с котом на руках", next: "d2_pose_all", set: { photo: "all" }, sparks: 1 },
    { label: "Корчим рожицы", next: "d2_pose_faces", set: { photo: "faces" }, sparks: 1 },
    { label: "Серьёзно, как на паспорт", next: "d2_pose_serious", set: { photo: "serious" } },
  ]),
  cinema("d2_pose_all", "narrator", "{A} подхватывает кота, {S} вытягивает руку с фотоаппаратом. {catName} смотрит точно в объектив. Щёлк.", withCat("happy", "blush", "happy"), "d2_photo"),
  cinema("d2_pose_faces", "narrator", "{A} показывает язык, {S} изображает глубокую задумчивость. Кот не изображает ничего: он выше этого. Щёлк.", withCat("sparkle", "thinking"), "d2_photo"),
  cinema("d2_pose_serious", "narrator", "Три серьёзных лица. На счёт «три» {A} всё-таки фыркает, но затвор успевает раньше. Щёлк.", withCat("neutral", "neutral"), "d2_photo"),
  cinema("d2_photo", "narrator", "Карточка проявляется медленно, как рассвет: сначала рыжее пятно, потом они двое.", withCat("happy", "blush"), "d2_pin"),
  cinema("d2_pin", "narrator", "Они прикалывают снимок под пустым кадром — рядом с десятком чужих новоселий. Стена принимает его так, будто место было оставлено заранее.", withCat("shy", "blush", "happy"), "d2_reel"),
  cinema("d2_reel", "narrator", "И тут проектор, которого никто не трогал, выдаёт ещё метр плёнки. Цветной. Сегодняшней.", pair("confused", "confused"), "d2_opera"),
  cinema("d2_opera", "narrator", "На простыне — вечерняя площадь и колонны Оперного театра. На ступенях сидит рыжий кот. А между креслами, где он только что лежал, висит одна искра.", { ...invite, fx: "spark" }, "d2_opera2"),
  cinema("d2_opera2", "alina", "Он же секунду назад был тут! …{S:voc}. Там внизу подпись.", invite, "d2_opera3"),
  cinema("d2_opera3", "narrator", "«Завтра. Семь вечера. Приходите вдвоём. За кота не волнуйтесь — он уже на месте».", invite, "d2_opera4"),
  cinema("d2_opera4", "sasha", "Нам только что назначил свидание кот. Через кинопроектор.", invite, "d2_opera5"),
  cinema("d2_opera5", "alina", "У нас на завтра были только коробки. Коробки подождут.", invite, END_ID),
  cinema(END_ID, "narrator", "Продолжение следует… у Оперного.", invite, null, "end"),
].map((node): StoryNode => {
  if (node.stage.car) return { ...node, bg: "parking" };
  if (node.id.startsWith("a2_cash") || node.id.startsWith("a2_bags")) return { ...node, bg: "checkout" };
  return node;
});

/** The yard lamp blinks pink until the first spark settles it. */
export const LAMP_FLICKER: ReadonlySet<string> = new Set(
  NODES.slice(0, NODES.findIndex((node) => node.id === "a3_spark"))
    .filter((node) => node.bg === "yard" && node.kind === "line")
    .map((node) => node.id),
);

export const GAME_TITLE = "Рыжая искра";
export const LOCATIONS: Record<BgId, string> = {
  title: "Наш город", parking: "Парковка у дома", living: "Новая квартира",
  kitchen: "Кухня", bedroom: "Спальня", shop: "Магазин у дома",
  checkout: "Касса", yard: "Ночной двор", home: "Наш дом",
  morning: "Утро в квартире", stairs: "Парадная", attic: "Чердак", cinema: "За железной дверью",
};

export const SCENE_ACTIONS: Record<string, { hint: string; labels: string[] }> = {
  a1_keys: { hint: "Помоги найти ключи · выбери, где искать", labels: ["Карман куртки", "Рюкзак", "Коврик"] },
  a1_boxes: { hint: "Распакуй первую коробку", labels: ["КУХНЯ", "РАЗНОЕ", "НЕ ОТКРЫВАТЬ"] },
  a1_bed3: { hint: "Выбери уголок для будущего кота", labels: ["У окна", "У дивана", "В коробке"] },
};

// ── Мини-квест «Собери корзину» ────────────────────────────────────
export const SHOP_ITEMS: ShopItem[] = [
  {
    id: "twix", name: "Twix", required: false, speaker: "sasha",
    text: "Твой Twix уже взял. Да, ещё до того, как ты попросила. Некоторые вещи я помню за нас двоих.",
    stage: { duo: "chocolate" },
  },
  {
    id: "kinder", name: "Kinder Country", required: false, speaker: "alina",
    text: "И Kinder Country, пожалуйста? — «Уже в корзине». — Вот за это я тебя и люблю.",
    stage: { duo: "chocolate" },
  },
  {
    id: "pineapple",
    name: "Ананас",
    required: false,
    speaker: "alina",
    text: "Он не в списке, но он на меня посмотрел. Теперь мы за него в ответе.",
    stage: pair("shy", "confused"),
  },
  {
    id: "pelmeni",
    name: "Пельмени",
    required: true,
    speaker: "sasha",
    text: "Пельмени — это ужин. На голодный желудок я коробки не разбираю.",
    stage: pair("happy", "thinking"),
  },
  {
    id: "chips",
    name: "Чипсы",
    required: false,
    speaker: "sasha",
    text: "Чипсы сами упали в корзину. Я свидетель.",
    stage: pair("confused", "blush"),
  },
  {
    id: "tea",
    name: "Чай",
    required: true,
    speaker: "alina",
    text: "Берём с бергамотом. Он пахнет как «всё будет хорошо».",
    stage: pair("happy", "neutral"),
  },
  {
    id: "bulb",
    name: "Лампочка",
    required: true,
    speaker: "sasha",
    text: "Тёплый свет. Холодный оставим для допросов.",
    stage: pair("confused", "neutral"),
  },
  {
    id: "catfood",
    name: "Корм коту",
    required: false,
    speaker: "alina",
    text: "Корм. На всякий случай. — «У нас нет…» — На. Всякий. Случай.",
    stage: pair("sparkle", "confused"),
  },
  {
    id: "sponge",
    name: "Губка",
    required: true,
    speaker: "alina",
    text: "Жёлтая губка. Первый житель нашей кухни. Назовём Геннадием.",
    stage: pair("sparkle", "annoyed"),
  },
];

// ── Мини-игра «Обыщи чердак» ───────────────────────────────────────
export const SEARCH_SPOTS: SearchSpot[] = [
  {
    id: "trunk", name: "Сундук", required: true, speaker: "sasha", x: 8, y: 55,
    text: "На крышке сундука в пыли — свежие следы лап. Ведут вправо, к окну.",
    stage: pair("happy", "thinking"),
  },
  {
    id: "cases", name: "Чемоданы", required: false, speaker: "alina", x: 26, y: 49,
    text: "В чемодане чьи-то ноты и засушенная ромашка. Положу обратно: это не наше.",
    stage: pair("shy", "neutral"),
  },
  {
    id: "lamp", name: "Торшер", required: false, speaker: "sasha", x: 38, y: 30,
    text: "Абажур с бахромой. Внутри только пыль. Много пыли. Апчхи.",
    stage: pair("happy", "annoyed"),
  },
  {
    id: "window", name: "Слуховое окно", required: true, speaker: "alina", x: 52, y: 22,
    text: "На подоконнике клочок рыжей шерсти. Он тут сидел и смотрел на город!",
    stage: pair("sparkle", "neutral"),
  },
  {
    id: "cage", name: "Птичья клетка", required: false, speaker: "alina", x: 69, y: 20,
    text: "Пустая клетка, дверца открыта. Надеюсь, птица просто улетела по своим делам.",
    stage: pair("sad", "neutral"),
  },
  {
    id: "papers", name: "Стопка газет", required: true, speaker: "sasha", x: 74, y: 58,
    text: "За газетами что-то блестит… и торчит кончик рыжего хвоста.",
    stage: pair("sparkle", "blush"),
  },
  {
    id: "door", name: "Железная дверь", required: false, speaker: "sasha", x: 93, y: 52,
    text: "Заперто. Навесной замок, старый и упрямый. Запомним.",
    stage: pair("confused", "thinking"),
  },
];
