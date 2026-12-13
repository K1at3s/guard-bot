// Davet kullanımını tespit etmek için sunucu başına davet "uses" sayacı tutar.
const cache = new Map();

function snapshot(invites) {
  return new Map([...invites.values()].map((invite) => [invite.code, invite.uses ?? 0]));
}

export async function refresh(guild) {
  const invites = await guild.invites.fetch().catch(() => null);
  if (!invites) return null;
  cache.set(guild.id, snapshot(invites));
  return invites;
}

export async function prime(guild) {
  return refresh(guild);
}

export async function primeAll(client) {
  for (const guild of client.guilds.cache.values()) await prime(guild);
}

export async function detectUsed(guild) {
  const before = cache.get(guild.id);
  const invites = await guild.invites.fetch().catch(() => null);
  if (!invites) return null;
  let used = null;
  if (before) {
    for (const invite of invites.values()) {
      const previous = before.get(invite.code) ?? 0;
      if ((invite.uses ?? 0) > previous) {
        used = { invite, previous };
        break;
      }
    }
  }
  cache.set(guild.id, snapshot(invites));
  return used;
}
