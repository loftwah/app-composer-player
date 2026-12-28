import test from "node:test";
import assert from "node:assert/strict";
import {
  v,
  create,
  checked,
  change,
  verify,
  request,
  origin,
  duration,
} from "../public/model.mjs";
const game = "guess-year",
  other = "arcade-wars",
  proof = crypto.randomUUID(),
  challenge = crypto.randomUUID();
const now = 1700000000000;
const one = create("Echo Finch");
const linked = change(one, one.revision, "link", game, null, now);
const both = change(linked, linked.revision, "link", other, null, now);
const session = {
  game,
  challenge,
  id: one.id,
  token: linked.links[game].token,
  seq: 0,
};
const msg = {
  v,
  op: "read",
  game,
  challenge,
  seq: 1,
  nonce: crypto.randomUUID(),
};
test("exact window, origin, game, version and one port", () => {
  const opener = {};
  const data = { v, op: "request", proof, challenge, game };
  const event = { origin, isTrusted: true, source: opener, data, ports: [{}] };
  const accepts = (changes) =>
    request({ ...event, ...changes }, opener, game, proof);
  assert(accepts({}));
  for (const patch of [
    { origin: origin + ".example" },
    { source: {} },
    { ports: [] },
    { ports: [{}, {}] },
    { isTrusted: false },
    ...[
      { id: one.id },
      { op: "link" },
      { game: other },
      { challenge: "" },
      { proof: "" },
      { v: "other" },
    ].map((x) => ({ data: { ...data, ...x } })),
  ])
    assert(!accepts(patch));
});
test("read validates account, live scoped session, expiry, request order and nonce", () => {
  const result = verify(both, session, msg, now);
  assert.deepEqual(result.player, { id: one.id, name: "Echo Finch" });
  assert(!JSON.stringify(result).includes(session.token));
  assert.equal(verify(both, session, msg, now + duration), null);
  assert.equal(verify(both, session, msg, now - 100), null);
  assert.equal(verify(null, session, msg, now), null);
  for (const patch of [
    { id: crypto.randomUUID() },
    { token: "" },
    { token: both.links[other].token },
    { seq: 1 },
    { game: other },
  ])
    assert.equal(verify(both, { ...session, ...patch }, msg, now), null);
  for (const patch of [
    { game: other },
    { nonce: "x" },
    { challenge: "other" },
    { op: "save" },
    { player: { name: "Forged" } },
    { seq: 2 },
  ])
    assert.equal(verify(both, session, { ...msg, ...patch }, now), null);
});
test("replacement, rename, revoke, sign out and deletion cannot revive prior access", () => {
  const next = (action, id = game) =>
    change(both, both.revision, action, id, "Nova Fox", now);
  assert(verify(next("unlink", other), session, msg, now));
  for (const op of ["link", "rename", "unlink", "logout", "delete"])
    assert.equal(verify(next(op), session, msg, now), null);
  assert.equal(next("rename").id, one.id);
  assert.notEqual(create(one.name).id, one.id);
  assert.throws(() => change(both, one.revision, "delete"));
  assert.throws(() => next("link", "unreviewed"));
  for (const bad of [
    { id: "123" },
    { name: "Injected" },
    { token: "hidden" },
    { links: { unreviewed: {} } },
  ])
    assert.throws(() => checked({ ...both, ...bad }));
});
