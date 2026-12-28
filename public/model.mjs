export const games = {
  "guess-year": "Guess the Year",
  "arcade-wars": "Arcade Wars",
};
export const names = ["Nova Fox", "Echo Finch", "Pixel Koala", "Orbit Wren"];
export const v = "player-card/1";
export const origin = "https://composer.loftwah.com";
export const duration = 900000;
export const uuid = (value) =>
  typeof value === "string" &&
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(
    value,
  );
export const exact = (o, keys) =>
  o !== null &&
  typeof o === "object" &&
  !Array.isArray(o) &&
  Object.keys(o).sort().join("|") === keys.split(" ").sort().join("|") &&
  keys.split(" ").every((k) => Object.hasOwn(o, k));
const check = (ok) => {
  if (!ok) throw Error("Invalid player card");
};
export function checked(card) {
  check(
    exact(card, "v name id revision links") &&
      card.v === v &&
      uuid(card.id) &&
      names.includes(card.name) &&
      uuid(card.revision) &&
      card.links &&
      typeof card.links === "object" &&
      !Array.isArray(card.links),
  );
  for (const [key, value] of Object.entries(card.links))
    check(
      Object.hasOwn(games, key) &&
        exact(value, "token start") &&
        uuid(value.token) &&
        Number.isSafeInteger(value.start) &&
        value.start > 0,
    );
  return card;
}
export const create = (name) =>
  checked({
    v,
    id: crypto.randomUUID(),
    name,
    revision: crypto.randomUUID(),
    links: {},
  });
export const usable = (link, now) =>
  !!link && link.start <= now && now < link.start + duration;
export const profile = (card) => ({ id: card.id, name: card.name });
export function change(current, revision, action, game, name, now) {
  check(checked(current).revision === revision);
  const card = structuredClone(current);
  card.revision = crypto.randomUUID();
  switch (action) {
    case "rename":
      card.name = name;
      card.links = {};
      break;
    case "link":
      check(Object.hasOwn(games, game));
      card.links[game] = { token: crypto.randomUUID(), start: now };
      break;
    case "unlink":
      check(Object.hasOwn(games, game));
      delete card.links[game];
      break;
    case "logout":
      card.links = {};
      break;
    case "delete":
      return null;
    default:
      throw Error("Unsupported action");
  }
  return checked(card);
}
export function request(event, opener, game, proof) {
  const x = event.data;
  return (
    event.isTrusted &&
    opener &&
    event.source === opener &&
    event.origin === origin &&
    event.ports.length === 1 &&
    Object.hasOwn(games, game) &&
    exact(x, "v op game proof challenge") &&
    x.v === v &&
    x.op === "request" &&
    x.game === game &&
    x.proof === proof &&
    uuid(x.challenge)
  );
}
export function verify(stored, session, msg, now) {
  const x = stored && checked(stored).links[session.game];
  if (
    !usable(x, now) ||
    x.token !== session.token ||
    session.id !== stored.id ||
    !exact(msg, "v op game challenge seq nonce") ||
    msg.v !== v ||
    msg.game !== session.game ||
    msg.challenge !== session.challenge ||
    msg.seq !== session.seq + 1 ||
    !uuid(msg.nonce) ||
    !["read", "leave"].includes(msg.op)
  )
    return null;
  return {
    v,
    op: msg.op === "read" ? "profile" : "ended",
    game: session.game,
    challenge: session.challenge,
    seq: msg.seq,
    nonce: msg.nonce,
    ...(msg.op === "read"
      ? { player: profile(stored), expires: x.start + duration }
      : {}),
  };
}
