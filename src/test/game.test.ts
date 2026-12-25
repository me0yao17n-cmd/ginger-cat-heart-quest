import { describe, expect, it } from "vitest";
import { advance, basketDone, checkout, choose, endingTitle, getNode, pickItem, stageFor, startState, startStateAtAct, type GameState, finishSparks, finishLock, finishWalk, finishSearch } from "@/game/engine";
import { fillNames, pairTitle } from "@/game/names";
import { END_ID, NODES, SHOP_ITEMS, START_ID, type StoryNode } from "@/game/story";

function targets(node: StoryNode): string[] {
  return [
    ...(node.next ? [node.next] : []),
    ...(node.when ?? []).map((cond) => cond.next),
    ...(node.choices ?? []).map((choice) => choice.next),
  ];
}

const atBasket = (): GameState => ({ ...startState(), nodeId: "a2_basket" });
const pickAll = (state: GameState, ids: string[]) =>
  ids.reduce((acc, id) => pickItem(acc, id), state);

describe("имена", () => {
  it("переключает «Алина и Саша» на «Аля и Шура» во всех падежах", () => {
    expect(pairTitle("full")).toBe("Алина и Саша");
    expect(pairTitle("short")).toBe("Аля и Шура");
    expect(fillNames("пальцы {A:gen}, рукав {S:gen}", "full")).toBe("пальцы Алины, рукав Саши");
    expect(fillNames("пальцы {A:gen}, рукав {S:gen}", "short")).toBe("пальцы Али, рукав Шуры");
    expect(fillNames("{S:voc}, смотри на {A:acc}", "short")).toBe("Шур, смотри на Алю");
  });

  it("в тексте истории нет имён, написанных мимо переключателя", () => {
    const literal = /Алин|Саш|Шур|(^|[^а-яё])Ал[яюие]([^а-яё]|$)/i;
    const texts = [
      ...NODES.flatMap((n) => [n.text, ...(n.choices ?? []).flatMap((c) => [c.label, c.remember ?? ""])]),
      ...SHOP_ITEMS.map((item) => item.text),
    ];
    expect(texts.filter((text) => literal.test(text))).toEqual([]);
  });
});

describe("сюжет", () => {
  it("все переходы ведут в существующие сцены, и каждая сцена достижима", () => {
    const ids = new Set(NODES.map((n) => n.id));
    expect(ids.size).toBe(NODES.length);
    for (const node of NODES) {
      for (const target of targets(node)) expect(ids.has(target), `${node.id} → ${target}`).toBe(true);
      if (node.kind !== "end") expect(targets(node).length, node.id).toBeGreaterThan(0);
    }
    const seen = new Set<string>();
    const queue = [START_ID];
    while (queue.length > 0) {
      const id = queue.pop();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      queue.push(...targets(getNode(id)));
    }
    expect([...ids].filter((id) => !seen.has(id))).toEqual([]);
  });

  it("чердак открывает тайник только после трёх обязательных улик", () => {
    const state = { ...startState(), nodeId: "d2_search" };
    expect(finishSearch(state, ["trunk", "window"]).nodeId).toBe("d2_search");
    expect(finishSearch(state, ["trunk", "window", "papers"]).nodeId).toBe("d2_stash");
    expect(finishSearch(state, ["trunk", "window", "papers"]).flags['atticSearch']).toBe("done");
    expect(finishSearch(state, ["trunk", "window", "papers"]).sparks).toBe(1);
  });

  it("проходится от начала до финала через семь актов", () => {
    let state = startState();
    const acts: number[] = [];
    for (let i = 0; i < 300 && state.nodeId !== END_ID; i++) {
      const node = getNode(state.nodeId);
      if (!acts.includes(node.act)) acts.push(node.act);
      if (node.kind === "basket") {
        state = checkout(pickAll(state, ["pelmeni", "tea", "bulb", "sponge"]));
      } else if (node.kind === "sparks") {
        state = finishSparks(state, 3);
      } else if (node.kind === "lock") {
        state = finishLock(state, true);
      } else if (node.kind === "search") {
        state = finishSearch(state, ["trunk", "window", "papers"]);
      } else if (node.kind === "walk") {
        state = finishWalk(state, true);
      } else if (node.choices) {
        state = choose(state, 0);
      } else {
        state = advance(state);
      }
    }
    expect(state.nodeId).toBe(END_ID);
    expect(acts).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(state.sparks).toBeGreaterThan(0);
  });

  it("выбор места для лежанки запоминается и меняет финал", () => {
    const picked = choose({ ...startState(), nodeId: "a1_bed3" }, 1);
    expect(picked.flags["bedSpot"]).toBe("sofa");
    expect(advance({ ...picked, nodeId: "a3_home" }).nodeId).toBe("a3_home_sofa");
  });

  it("позволяет открыть любую главу напрямую", () => {
    for (let act = 1; act <= 7; act++) {
      const state = startStateAtAct(act);
      expect(getNode(state.nodeId).act).toBe(act);
    }
  });
});

describe("корзина", () => {
  it("Twix и Kinder Country можно взять один раз, но они не заменяют обязательные покупки", () => {
    const sweets = pickAll(atBasket(), ["twix", "kinder", "twix"]);
    expect(sweets.basket).toEqual(["twix", "kinder"]);
    expect(basketDone(sweets.basket)).toBe(false);
    expect(checkout(sweets).nodeId).toBe("a2_basket");
    expect(basketDone(pickAll(sweets, ["pelmeni", "tea", "bulb", "sponge"]).basket)).toBe(true);
  });
  it("готова только когда собраны все четыре товара из списка", () => {
    expect(SHOP_ITEMS.filter((item) => item.required).map((item) => item.id).sort()).toEqual(
      ["bulb", "pelmeni", "sponge", "tea"],
    );
    expect(basketDone(["pelmeni", "tea", "bulb"])).toBe(false);
    expect(basketDone(["pelmeni", "tea", "bulb", "pineapple", "chips", "catfood"])).toBe(false);
    expect(basketDone(["pelmeni", "tea", "bulb", "sponge"])).toBe(true);
  });

  it("не пускает на кассу с неполной корзиной и не кладёт товар дважды", () => {
    const partial = pickAll(atBasket(), ["pelmeni", "pelmeni", "tea"]);
    expect(partial.basket).toEqual(["pelmeni", "tea"]);
    expect(checkout(partial).nodeId).toBe("a2_basket");
    expect(advance(partial).nodeId).toBe("a2_basket");
  });

  it("корм для кота меняет реплику на кассе", () => {
    const list = ["pelmeni", "tea", "bulb", "sponge"];
    expect(checkout(pickAll(atBasket(), list)).nodeId).toBe("a2_cash_plain");
    const withFood = checkout(pickAll(atBasket(), [...list, "catfood"]));
    expect(withFood.nodeId).toBe("a2_cash_food");
    expect(withFood.flags["catFood"]).toBe("yes");
  });
});

describe("обновлённая интерактивная история", () => {
  it("машина появляется только на парковке, покупки — в магазине, касса — у кассы", () => {
    for (const node of NODES.filter((n) => n.stage.car)) expect(node.bg).toBe("parking");
    expect(getNode("a2_basket").bg).toBe("shop");
    expect(getNode("a2_cash_food").bg).toBe("checkout");
    expect(getNode("a3_home_sofa").bg).toBe("home");
  });

  it("поглаживание кота сохраняет доверие и даёт одну искру", () => {
    const state = { ...startState(), nodeId: "a3_touch" };
    const next = choose(state, 0);
    expect(next.nodeId).toBe("a3_pet");
    expect(next.flags["catTrust"]).toBe("yes");
    expect(next.sparks).toBe(1);
    expect(choose(next, 0).sparks).toBe(1);
    expect(choose(state, 1).nodeId).toBe("a3_wait");
  });

  it("выбранное имя кота сохраняется для последующих реплик", () => {
    const state = { ...startState(), nodeId: "a3_name" };
    expect(choose(state, 1).flags["catName"]).toBe("Персик");
    expect(choose(state, 2).flags["catName"]).toBe("Пиксель");
    expect(choose(state, 0).nodeId).toBe("a3_name2");
  });
});

describe("рисунки следуют за выбором", () => {
  const at = (nodeId: string, flags: Record<string, string> = {}) => stageFor(getNode(nodeId), flags);

  it("кто взял пакеты в магазине, тот и несёт их во дворе", () => {
    const bags = { ...startState(), nodeId: "a2_bags" };
    expect(choose(bags, 0).flags["bags"]).toBe("sasha");
    expect(choose(bags, 1).flags["bags"]).toBe("both");
    expect(choose(bags, 2).flags["bags"]).toBe("car");
    expect(getNode("a2_bags_sasha").stage.sasha).toBe("bags");
    expect(getNode("a2_bags_both").stage.scene).toBe("walk");
    expect(getNode("a2_bags_car2").stage.scene).toBe("carbags");
    expect(at("a3_hear", { bags: "sasha" }).props).toEqual(["bags-sasha"]);
    expect(at("a3_hear", { bags: "both" }).props).toEqual(["bags-both"]);
    expect(at("a3_hear", { bags: "car" }).props).toBeUndefined();
    expect(at("a2_plan", { bags: "sasha" }).props).toBeUndefined();
  });

  it("лежанка сначала в руках, потом стоит там, куда её поставили", () => {
    expect(getNode("a1_bed3").stage.alina).toBe("bed");
    expect(at("a1_bed3").props).toBeUndefined();
    expect(at("a1_bed_window", { bedSpot: "window" }).props).toEqual(["bed-window"]);
    expect(at("a1_bed_sofa", { bedSpot: "sofa" }).props).toEqual(["bed-sofa"]);
    expect(at("a1_bed_box", { bedSpot: "box" }).props).toEqual(["bed-box"]);
    expect(getNode("a3_home_window").stage.scene).toBe("home-window");
    expect(getNode("a3_home_sofa").stage.scene).toBe("home-sofa");
    expect(getNode("a3_home_box").stage.scene).toBe("home-box");
  });

  it("у каждой полноценной сцены есть запасной состав героев", () => {
    for (const node of NODES.filter((n) => n.stage.scene)) {
      const { duo, alina, sasha, cat, car } = node.stage;
      expect(Boolean(duo || alina || sasha || cat || car), node.id).toBe(true);
      expect(stageFor(node, { bags: "sasha", bedSpot: "sofa" }).props, node.id).toBeUndefined();
    }
  });

  it("грустная эмоция Алины не сбрасывает выбранную домашнюю одежду", () => {
    expect(at("a4_talk", { alinaWear: "acdc", sashaWear: "black" }).sprite).toEqual({
      alina: "alina-home-acdc-sad",
    });
    expect(at("a4_talk", { alinaWear: "pajama", sashaWear: "grey" }).sprite).toBeUndefined();
  });

  it("после открытия коробки объятие использует выбранную одежду обоих", () => {
    const hug = at("d2_love_hug", { alinaDay: "dress", sashaDay: "flannel" });
    expect(hug.scene).toBeUndefined();
    expect(hug.duo).toBe("hug");
    expect(hug.sprite).toEqual({
      alina: "alina-day-dress-happy",
      sasha: "sasha-day-flannel-happy",
    });
  });

  it("акт 7 проходит в отдельной оранжерее", () => {
    expect(getNode("d2_room").bg).toBe("greenhouse");
    expect(NODES.filter((node) => node.act === 7).every((node) => node.bg === "greenhouse")).toBe(true);
  });
});


describe("ответы влияют на сюжет", () => {
  const walkToEnd = (flags: Record<string, string>, pick: number) => {
    let state: GameState = { ...startState(), nodeId: "f_bell", flags };
    const seen: string[] = [state.nodeId];
    for (let i = 0; i < 60 && state.nodeId !== END_ID; i++) {
      state = getNode(state.nodeId).choices ? choose(state, pick) : advance(state);
      seen.push(state.nodeId);
    }
    return { state, seen };
  };

  it("реплики появляются только после своих ответов", () => {
    const none = walkToEnd({}, 2).seen;
    expect(none).toEqual(["f_bell", "f_rosa", "f_move", "f_choice", "f_guest", "f_last", END_ID]);
    const all = walkToEnd({ garland: "lit", postcard: "yes", atticChoice: "plants", comfort: "hug", toy: "pika", bags: "sasha" }, 2).seen;
    for (const id of ["f_lit", "f_post", "f_post2", "f_plants", "f_hug", "f_toy_pika", "f_bags"]) expect(all).toContain(id);
    for (const id of ["f_dim", "f_lights", "f_joke", "f_toy_monkey", "f_team"]) expect(all).not.toContain(id);
  });

  it("финал зависит от ответа и от доверия кота", () => {
    const trusted = walkToEnd({ catTrust: "yes" }, 0);
    expect(trusted.seen).toContain("f_free_yes");
    expect(endingTitle(trusted.state.sparks, trusted.state.flags)).toBe("Он выбрал вас");
    const shy = walkToEnd({}, 0);
    expect(shy.seen).toContain("f_free_no");
    expect(endingTitle(shy.state.sparks, shy.state.flags)).toBe("Кот на два дома");
    const gave = walkToEnd({}, 1);
    expect(endingTitle(gave.state.sparks, gave.state.flags)).toBe("Воскресный пирог");
    const guest = walkToEnd({}, 2);
    expect(endingTitle(guest.state.sparks, guest.state.flags)).toBe("Большая семья");
  });
});

describe("прогулка по квартире внутри истории", () => {
  it("без задания дальше не пройти, а итог запоминается", () => {
    const at = { ...startState(), nodeId: "a1_walk" };
    expect(advance(at).nodeId).toBe("a1_walk");
    expect(finishWalk(at, true).nodeId).toBe("a1_lit");
    expect(finishWalk(at, true).sparks).toBe(1);
    expect(finishWalk(at, false).nodeId).toBe("a1_hungry");
    expect(finishWalk({ ...startState(), nodeId: "a3_walk" }, true, true).flags["photo"]).toBe("yes");
  });
});
