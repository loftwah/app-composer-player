import {
  v,
  origin,
  games,
  names,
  checked,
  create,
  change,
  verify,
  request,
  usable,
  profile,
  duration,
} from "./model.mjs";
const $ = (id) => document.getElementById(id);
const key = "arcade.card.1";
const game = location.hash.slice(1);
const parentWindow = window.opener;
const invited = !!parentWindow && Object.hasOwn(games, game);
const build = "__PLAYER_SOURCE__";
const proof = crypto.randomUUID();
const deadline = Date.now() + 120000;
let card,
  port,
  challenge,
  session,
  ended = false;
const now = () => Date.now();
const read = () => {
  const raw = localStorage.getItem(key);
  if (raw === null) return null;
  if (raw.length > 2048) throw Error();
  return checked(JSON.parse(raw));
};
function end(text) {
  ended = true;
  if (port) {
    port.postMessage({ v, op: "ended", game, challenge });
    port.close();
    port = null;
  }
  session = null;
  $("decision").hidden = true;
  $("note").textContent = text;
}
function unavailable() {
  end(
    "The card is unavailable. Keep playing as a guest. Check site storage before trying again.",
  );
  for (const id of ["manage", "choose", "card", "preview"]) $(id).hidden = true;
}
function render() {
  try {
    const updated = read();
    if (
      session &&
      (!updated ||
        updated.id !== session.id ||
        !usable(updated.links[game], now()) ||
        updated.links[game].token !== session.token)
    )
      end("This session ended. Return to your game to play as a guest.");
    const changed = card?.revision !== updated?.revision;
    card = updated;
    $("card").hidden = $("manage").hidden = !card;
    $("preview").hidden = !!card;
    $("choose").hidden = false;
    $("decision").hidden = !port || !card || !!session;
    $("rename").hidden = !card;
    $("save").textContent = card ? "Change name" : "Create local card";
    if (!card) {
      showSelection();
      return;
    }
    $("name").textContent = card.name;
    $("number").textContent = card.id;
    if (changed) {
      $("alias").value = card.name;
      showSelection();
    }
    const buttons = [];
    for (const [id, label] of Object.entries(games)) {
      const grant = card.links[id];
      if (!usable(grant, now())) continue;
      const div = document.createElement("div"),
        b = document.createElement("button");
      div.className = "game";
      b.className = "other";
      b.textContent = "Disconnect";
      b.setAttribute("aria-label", "Disconnect " + label);
      const revision = card.revision;
      b.onclick = () => update("unlink", revision, id);
      div.append(
        label +
          " · access ends at " +
          new Date(grant.start + duration).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
        b,
      );
      buttons.push(div);
    }
    // Preserve keyboard focus during routine liveness checks.
    const signature = card.revision + buttons.length;
    if ($("links").dataset.key !== signature) {
      $("links").dataset.key = signature;
      $("links").replaceChildren(
        ...(buttons.length ? buttons : ["No games have access to this card."]),
      );
    }
    $("logout").hidden = !buttons.length;
  } catch {
    unavailable();
  }
}
async function update(action, revision, id) {
  const name = $("alias").value;
  try {
    await navigator.locks.request(key, () => {
      const latest = read();
      if (latest?.revision !== revision) {
        render();
        $("note").textContent =
          "The card changed in another window. Check it before you try again.";
        return;
      }
      if (
        action === "link" &&
        (!port || ended || session || now() >= deadline || parentWindow.closed)
      )
        return end("Return to the game and ask again.");
      const next = latest
        ? change(latest, revision, action, id, name, now())
        : action === "create"
          ? create(name)
          : undefined;
      if (next === undefined) throw Error();
      if (next) localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
      if (read()?.revision !== next?.revision) throw Error();
      $("note").textContent =
        {
          create: "Card saved in this browser.",
          rename: "Name updated. Game sessions ended.",
          logout: "Signed out. The card stays in this browser.",
          delete: "Card deleted.",
          unlink: "Game disconnected.",
        }[action] ?? "";
      if (action === "link") {
        session = {
          id: next.id,
          game,
          token: next.links[game].token,
          seq: 0,
          challenge,
        };
        port.postMessage({ v, game, challenge, op: "accepted" });
        $("note").textContent =
          "Linked. Switch back to " +
          games[game] +
          " to play. Leave this window open.";
      }
      render();
      if (action === "create" && port) $("allow").focus();
    });
  } catch {
    unavailable();
  }
}
function drop() {
  const old = session;
  end("Session ended. Your game continues as a guest.");
  if (!old) return;
  try {
    const active = read();
    if (active?.links[game]?.token === old.token)
      update("unlink", active.revision, game);
  } catch {
    unavailable();
  }
}
function receive({ data }) {
  try {
    if (!session || !port) return drop();
    const reply = verify(read(), session, data, now());
    if (!reply || reply.op === "ended") return drop();
    session.seq = reply.seq;
    port.postMessage(reply);
  } catch {
    unavailable();
  }
}
function connect(event) {
  if (
    ended ||
    port ||
    !invited ||
    now() >= deadline ||
    !request(event, parentWindow, game, proof)
  )
    return;
  challenge = event.data.challenge;
  port = event.ports[0];
  port.onmessage = receive;
  port.onmessageerror = drop;
  $("title").textContent = games[game];
  $("intro").textContent =
    "Use a fictional card for " +
    (game === "arcade-wars"
      ? "player one. The second player stays a guest."
      : "this round. Your answers stay in the game.");
  $("game").textContent = games[game];
  $("note").textContent = "";
  render();
}
for (const name of names) $("alias").add(new Option(name, name));
function showSelection() {
  const alias = $("alias");
  if (!card && $("preview-name").textContent !== alias.value)
    $("preview-name").textContent = alias.value;
  const label = alias.value + " · " + (alias.selectedIndex + 1) + " of " + names.length;
  if ($("selection").textContent !== label) $("selection").textContent = label;
  $("save").disabled = !!card && card.name === alias.value;
}
$("alias").onchange = showSelection;
for (const [id, step] of [["previous", -1], ["next", 1]]) {
  $(id).onclick = () => {
    const alias = $("alias");
    alias.selectedIndex = (alias.selectedIndex + step + names.length) % names.length;
    showSelection();
  };
}
$("choose").onsubmit = (e) => {
  e.preventDefault();
  if (
    card &&
    ($("alias").value === card.name ||
      !confirm("Change name and end all sessions?"))
  )
    return;
  update(card ? "rename" : "create", card?.revision);
};
$("allow").onclick = () => update("link", card?.revision, game);
$("deny").onclick = () =>
  end("You can close this window. Your game stays in guest mode.");
$("logout").onclick = () => update("logout", card?.revision);
$("delete").onclick = () => {
  if (
    confirm(
      "Delete this browser’s card and end both sessions? This cannot be undone.",
    )
  )
    update("delete", card?.revision);
};
$("export").onclick = () => {
  try {
    const active = read();
    if (!active || active.revision !== card?.revision) return render();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ v, ...profile(active) }, null, 2)], {
        type: "application/json",
      }),
    );
    a.download = "player-card.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  } catch {
    unavailable();
  }
};
if (!navigator.locks || self !== top) unavailable();
else {
  render();
  addEventListener("storage", render);
  addEventListener("pagehide", drop);
  addEventListener("pageshow", render);
  setInterval(() => {
    if (port && (parentWindow.closed || (!session && now() >= deadline)))
      drop();
    render();
  }, 3000);
  if (invited) {
    addEventListener("message", connect);
    parentWindow.postMessage({ v, game, op: "ready", proof, build }, origin);
  }
}
