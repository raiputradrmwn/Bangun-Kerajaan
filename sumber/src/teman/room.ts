/* Room untuk main dengan teman. */
import { SULIT } from '../data/malam';
import { kini, nanti } from '../inti/kini';
import { $ } from '../inti/dasar';
import { NET, S, VNET, guest } from '../inti/kerajaan';
import { MAPS, clamp, petaBaru } from '../peta/peta';
import { floats, toast } from '../antarmuka/pesan';
import { MAXP, cap, clean, keepSave, lastMap, lob, lobChanged, mem, paintLobby, view } from '../antarmuka/lobi';

/* ===== MAIN DENGAN TEMAN =====
   Halaman pembuat room (host) menghitung seluruh permainan. Lima kali per detik ia mengirim yang berubah lewat topik 's', dan layar teman (guest) hanya menggambarnya. Perintah teman ditaruh di presence-nya sebagai antrean bernomor sampai host mengakuinya, jadi tidak ada yang hilang walaupun sambungannya putus sebentar.
   Pembuat room mengumumkan roomnya di presence ruang utama: {r:{c: kode, n: nama, k: jumlah kerajaan, s: 1 = sedang bermain}}. Isi satu room: host {h:{g: 1 = sudah mulai, R: baris, b: benih susunan peta, v: VNET}}, teman {g:{id,n,v}, w:[warna, aliansi, nomor], f: minta semua data, q: antrean perintah}.
   Semua yang diterima dianggap belum tentu benar: jenis, nomor, dan namanya diperiksa dulu sebelum dipakai */
Object.assign(NET, {
  last: new Map(),
  full: new Map(),
  sent: new Map(),
  st: new Map(),
  ids: new Set(),
  ban: new Set(),
  /* tua = teman yang sudah diberi tahu bahwa versi gamenya berbeda */ tua: new Set(),
  want: null,
  fr: 0,
  dirty: false,
  seen: 0,
  heard: 0,
  hn: '',
  busy: false
});
const wait = ms => new Promise(f => setTimeout(f, ms)),
  quiet = p => {
    try {
      p?.catch?.(() => {});
    } catch (e) {}
  },
  code6 = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), v => 'abcdefghjkmnpqrstuvwxyz23456789'[v % 31]).join('');
/* --- WEBSITE SENDIRI ---
   WEB = halaman ini dibuka di website biasa, bukan di claude.ai. Di sana tidak ada layanan room, jadi webRoom menyediakan fungsi yang sama (emit, on, presence, peers, onPeers, connected, join, leave) lewat sambungan langsung antar browser (WebRTC, pustaka PeerJS).
   Tuan room menjadi pusatnya: teman hanya tersambung ke tuan room, bukan ke teman lain. Server PeerJS hanya mempertemukan keduanya lewat kode room; isi permainan tidak disimpan di sana.
   Pesannya teks JSON: {k:'p',p} = presence pengirim, {k:'e',t,d} = emit, {k:'b'} = room ditutup, {k:'.'} = tanda masih ada */
const WEB = !window.claude && top === self,
  PJS = [
    'https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.5/peerjs.min.js',
    'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js'
  ],
  WID = 'bangun-kerajaan-',
  codeOk = c => /^[a-z0-9]{6}$/.test(c || ''),
  hashCode = () => {
    const c = location.hash.slice(1).toLowerCase();
    return codeOk(c) ? c : '';
  };
nanti.WEB = WEB;
nanti.codeOk = codeOk;
nanti.hashCode = hashCode;

const webRoom = async () => {
  const fail = (code, message = '') => ({ code, message }),
    me = code6() + code6();
  if (!window.RTCPeerConnection) return null;
  for (const src of PJS) {
    if (window.Peer) break;
    await new Promise(f => {
      const s = document.createElement('script');
      s.src = src;
      s.crossOrigin = 'anonymous';
      s.onload = s.onerror = f;
      document.head.append(s);
      setTimeout(f, 12000);
    });
  }
  if (!window.Peer) return null;
  const join = (name, host, lagi) =>
    new Promise((yes, no) => {
      const id = WID + name,
        C = new Map(),
        T = [],
        L = [];
      let mine = {},
        minAt = Date.now(),
        snap = null,
        open = false,
        dead = false,
        due = 0,
        tm = 0,
        peer = null,
        tries = 0;
      const others = () => [...C.values()].filter(c => c.ok),
        row = (peer, presence, updatedAt) =>
          Object.freeze({ peer, by: null, isMe: peer === me, sameTab: peer === me, kind: 'viewer', guest: false, presence, updatedAt });
      const say = (c, s) => {
          try {
            /* teman yang sambungannya macet diputus, lalu ia menyambung lagi sendiri dan menerima semuanya dari awal */ if (
              (c.dataChannel?.bufferedAmount || 0) > 2e6
            ) {
              drop(c);
              return;
            }
            if (c.open) c.send(s);
          } catch (e) {}
        },
        all = o => {
          const s = JSON.stringify(o);
          for (const c of others()) say(c.c, s);
        };
      const fire = () => {
        snap = null;
        for (const o of [...L])
          try {
            o.f({ peers: room.peers(), joined: [], left: [], updated: [] });
          } catch (e) {
            console.error(e);
          }
      };
      const drop = c => {
        const k = [...C].find(([, o]) => o.c === c)?.[0];
        if (k != null) C.delete(k);
        try {
          c.close();
        } catch (e) {}
        fire();
      };
      /* berakhir: room-nya terputus (l = beri tahu gamenya supaya mencoba lagi) atau gagal dibuka */
      const end = (e?, l?) => {
        if (dead) return;
        dead = true;
        clearInterval(tm);
        clearTimeout(lim);
        const cs = [...C.values()];
        C.clear();
        snap = null;
        /* ditunda sebentar supaya pesan terakhir sempat terkirim */ setTimeout(() => {
          for (const o of cs)
            try {
              o.c.close();
            } catch (x) {}
          try {
            peer?.destroy();
          } catch (x) {}
        }, 300);
        removeEventListener('pagehide', bye);
        if (!open) no(e);
        else if (l) for (const o of L) o.x?.(e);
      };
      const bye = () => {
        try {
          peer?.destroy();
        } catch (e) {}
      };
      addEventListener('pagehide', bye);
      const room: any = {
        name,
        peers: () => (snap ??= Object.freeze([row(me, mine, minAt), ...others().map(o => row(o.id, o.p, o.at))])),
        async emit(t, d) {
          if (dead) throw fail('upstream_error');
          all({ k: 'e', t, d });
        },
        on(t, f) {
          const o = { t, f };
          T.push(o);
          return () => T.splice(T.indexOf(o), 1);
        },
        async presence(q) {
          if (dead) throw fail('upstream_error');
          const o = { ...mine };
          for (const k in q)
            if (q[k] === null) delete o[k];
            else o[k] = q[k];
          mine = Object.freeze(JSON.parse(JSON.stringify(o)));
          minAt = Date.now();
          snap = null;
          due ||= setTimeout(() => {
            due = 0;
            if (!dead) all({ k: 'p', p: mine });
          }, 33);
        },
        onPeers(f, x) {
          const o = { f, x };
          L.push(o);
          return () => L.splice(L.indexOf(o), 1);
        },
        connected: () => !dead && (host ? !!peer?.open || others().length > 0 : others().length > 0),
        async leave() {
          if (dead) return;
          all({ k: 'b' });
          end();
        }
      };
      /* sambungan baru c dari atau ke k. Yang memakai pengenal sama menggantikan yang lama */
      const wire = (c, k) => {
        const o = { c, id: k, p: Object.freeze({}), at: Date.now(), seen: performance.now(), ok: false };
        c.on('open', () => {
          const old = C.get(k);
          C.set(k, o);
          if (old && old.c !== c)
            try {
              old.c.close();
            } catch (e) {}
          o.ok = true;
          o.seen = performance.now();
          say(c, JSON.stringify({ k: 'p', p: mine }));
          if (!host && !open) {
            open = true;
            clearTimeout(lim);
            yes(room);
          }
          fire();
        });
        c.on('data', s => {
          if (dead || typeof s !== 'string' || s.length > 65536) return;
          o.seen = performance.now();
          let m;
          try {
            m = JSON.parse(s);
          } catch (e) {
            return;
          }
          if (!m || typeof m !== 'object') return;
          if (m.k === 'p' && m.p && typeof m.p === 'object' && !Array.isArray(m.p)) {
            o.p = Object.freeze(m.p);
            o.at = Date.now();
            fire();
          } else if (m.k === 'e') {
            for (const t of [...T])
              if (t.t === m.t) t.f({ topic: m.t, data: m.d, peer: k, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false });
          } else if (m.k === 'b') {
            if (!host) room.shut = true;
            gone(true);
          }
        });
        const gone = (shut?) => {
          if (C.get(k) !== o) return;
          C.delete(k);
          try {
            c.close();
          } catch (e) {}
          fire();
          /* teman kehilangan tuan room: coba lagi, kecuali room-nya memang ditutup */ if (!host && !shut)
            end(fail('upstream_error'), true);
        };
        c.on('close', () => gone());
        c.on('error', () => gone());
      };
      const lim = setTimeout(() => end(fail(host || !peer?.open ? 'net' : 'blocked')), host ? 20000 : lagi ? 7000 : 16000);
      const boot = () => {
        peer = host ? new window.Peer(id, { debug: 0 }) : new window.Peer(WID + 't-' + me + '-' + code6(), { debug: 0 });
        const p = peer;
        p.on('open', () => {
          if (dead || p !== peer) return;
          if (host) {
            if (!open) {
              open = true;
              clearTimeout(lim);
              yes(room);
            }
          } else if (!C.size) wire(p.connect(id, { reliable: true, serialization: 'raw', metadata: { i: me } }), id);
        });
        if (host)
          p.on('connection', c => {
            const i = c.metadata?.i;
            if (dead || C.size >= 24 || !/^[a-z0-9]{12}$/.test(i || '')) {
              c.on('open', () => c.close());
              return;
            }
            wire(c, i);
          });
        /* server penghubungnya putus: sambungan yang sudah jadi tetap jalan, dan tuan room menyambung lagi supaya teman bisa masuk */
        p.on('disconnected', () => {
          if (host && open && !dead && p === peer)
            setTimeout(() => {
              if (!dead && !p.destroyed && p.disconnected)
                try {
                  p.reconnect();
                } catch (e) {}
            }, 3000);
        });
        p.on('error', e => {
          if (dead || p !== peer) return;
          const t = e.type;
          if (t === 'peer-unavailable') {
            if (!open) end(fail('no_room'));
          } else if (t === 'unavailable-id' && !open) {
            /* room ini baru saja ditutup di tab lain atau halamannya dimuat ulang */ if (++tries > 5) end(fail('taken'));
            else {
              p.destroy();
              setTimeout(() => !dead && boot(), 2500);
            }
          } else if (!open && /network|server-error|socket|ssl|browser/.test(t)) end(fail('net'));
          else if (host && open && t === 'network' && !p.destroyed)
            setTimeout(() => {
              if (!dead && p.disconnected)
                try {
                  p.reconnect();
                } catch (x) {}
            }, 5000);
        });
      };
      try {
        boot();
      } catch (e) {
        end(fail('net'));
      }
      tm = setInterval(() => {
        const t = performance.now();
        if (t - beat > 6000) /* tab ini baru bangun: beri waktu dulu */ for (const o of C.values()) o.seen = t;
        beat = t;
        all({ k: '.' });
        for (const o of [...C.values()])
          if (t - o.seen > 12000) {
            if (host) drop(o.c);
            else {
              end(fail('upstream_error'), true);
              return;
            }
          }
      }, 2000);
      let beat = performance.now();
    });
  return { peers: () => [], async presence() {}, onPeers: () => () => {}, connected: () => true, join };
};
const NO_WEB = 'Bagian untuk main bersama gagal dimuat. Periksa internetmu, lalu muat ulang halaman.',
  webErr = {
    no_room: 'Room dengan kode itu tidak ditemukan. Periksa kodenya, dan pastikan halaman tuan room masih terbuka.',
    blocked:
      'Room-nya tidak bisa dijangkau. Jaringanmu atau jaringan tuan room mungkin memblokir sambungan langsung. Coba lagi, atau pindah ke jaringan lain, misalnya hotspot HP.',
    taken: 'Room ini masih terbuka di tab atau perangkat lain. Tutup dulu di sana, lalu coba lagi.',
    net: 'Layanan penghubungnya belum bisa dijangkau. Periksa internetmu, lalu coba lagi.'
  };
const NO_ROOM = WEB
    ? NO_WEB
    : 'Kamu belum tersambung ke pemain lain. Masuk ke akun Claude, lalu minta pemilik halaman mengundang email akunmu lewat tombol Share. Link saja belum cukup untuk main bersama.',
  note = t => {
    $('r-note').textContent = t;
  };
const netApi = () =>
  (NET.wait ??= (async () => {
    try {
      NET.api = WEB ? await webRoom() : (await window.claude?.use?.('room')) || null;
    } catch (e) {
      NET.api = null;
    }
    NET.ready = true;
    NET.api?.onPeers(
      () => paintRooms(),
      () => {
        NET.dead = true;
        paintRooms();
      }
    );
    paintRooms();
    return NET.api;
  })());
nanti.netApi = netApi;

const errT = e =>
  WEB
    ? webErr[e?.code] || 'Sambungannya belum bisa dibuat. Coba lagi sebentar.'
    : e?.code === 'not_permitted'
      ? 'Akunmu belum boleh membuat room di halaman ini. Minta pemilik halaman menaikkan aksesmu menjadi Contributor, atau gabung ke room temanmu.'
      : e?.code === 'not_granted' || e?.code === 'revoked'
        ? NO_ROOM
        : e?.code === 'limit_reached'
          ? 'Terlalu banyak room yang terbuka. Coba lagi sebentar.'
          : 'Roomnya belum bisa dibuka. Coba lagi sebentar.';
/* room yang sedang diumumkan orang lain */
const rooms = () =>
  (NET.api?.peers() || []).flatMap(p => {
    const r = p.presence?.r;
    return p.sameTab || !r || !/^[a-z0-9]{6}$/.test(r.c)
      ? []
      : [{ c: r.c, n: clean(r.n) || 'Teman', x: clamp(r.x | 0 || MAXP, 1, MAXP), k: clamp(r.k | 0, 1, MAXP), s: r.s ? 1 : 0, p: p.peer }];
  });
const paintRooms: (() => void) & { h?: string } = () => {
  if (!kini.demo || lob.view !== 'room') return;
  if (WEB) {
    const no = NET.ready && !NET.api;
    $('r-make').disabled = $('r-join').disabled = no;
    if (no && !$('r-note').textContent) note(NO_WEB);
    return;
  }
  const l = rooms(),
    mine = mem.get('code'),
    h =
      l
        .map(
          r =>
            `<div><b>Room ${r.n}</b><small>${r.k} dari ${r.x} tempat terisi${r.s ? ', sedang bermain' : ''}</small>${(r.s && mine !== r.c) || (!r.s && r.k >= r.x) ? '' : `<button data-c="${r.c}">${r.s ? 'Masuk lagi' : 'Gabung'}</button>`}</div>`
        )
        .join('') ||
      `<p>${NET.ready && !NET.api ? NO_ROOM : NET.dead ? errT({ code: 'not_granted' }) : !NET.api?.connected() ? 'Menyambungkan...' : 'Belum ada room. Buat room, lalu undang email temanmu lewat tombol Share supaya ia bisa bergabung.'}</p>`;
  if (paintRooms.h !== h) $('r-list').innerHTML = paintRooms.h = h;
  $('r-make').disabled = (NET.ready && !NET.api) || !!NET.dead;
};
nanti.paintRooms = paintRooms;

setInterval(paintRooms, 1000);
$('r-list').onclick = e => {
  const b = e.target.closest('[data-c]'),
    r = b && rooms().find(r => r.c === b.dataset.c);
  if (r) joinRoom(r.c, r.p, r.n);
};
/* di website sendiri: gabung dengan kode dari link (#kode) atau yang diketik. Link utuh yang ditempel ke kotak kode juga diterima */
if (WEB) {
  document.body.classList.add('web');
  $('r-code').oninput = () => {
    const v = $('r-code').value.toLowerCase(),
      c = v.includes('#') ? v.split('#').pop() : v;
    $('r-code').value = c.replace(/[^a-z0-9]/g, '').slice(0, 6);
  };
  $('r-join').onclick = () => {
    const c = $('r-code').value;
    if (!codeOk(c)) {
      note('Tulis 6 huruf atau angka kode room dari temanmu.');
      $('r-code').focus();
      return;
    }
    joinRoom(c, WID + 'bk-' + c, '');
  };
  for (const k of ['r-code', 'r-name'])
    $(k).onkeydown = e => {
      if (e.key === 'Enter' && codeOk($('r-code').value)) $('r-join').click();
    };
  $('l-url').onfocus = e => e.target.select();
  $('l-copy').onclick = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText($('l-url').value);
      ok = true;
    } catch (e) {
      $('l-url').focus();
      $('l-url').select();
      try {
        ok = document.execCommand('copy');
      } catch (x) {}
    }
    $('l-copy').textContent = ok ? 'Tersalin' : 'Salin manual';
    setTimeout(() => ($('l-copy').textContent = 'Salin'), 1800);
  };
  addEventListener('hashchange', () => {
    const c = hashCode();
    if (c && kini.demo && !NET.role) {
      $('r-code').value = c;
      view('room');
    }
  });
}
$('r-make').onclick = () => makeRoom();
$('r-back').onclick = () => view('start');
$('r-name').onchange = () => {
  const n = ($('r-name').value = clean($('r-name').value));
  mem.set('name', n);
};
const myName = () => {
  const n = clean($('r-name').value);
  if (!n) {
    note('Tulis nama kamu dulu.');
    $('r-name').focus();
    return '';
  }
  $('r-name').value = n;
  mem.set('name', n);
  return n;
};
/* masuk ke room bernomor c, host = sebagai pembuatnya. Hasilnya teks kesalahan, kosong kalau berhasil */
const openRoom = async (c, host?, lagi?) => {
  const a = await netApi();
  if (!a) return NO_ROOM;
  try {
    const r = await (WEB ? a.join('bk-' + c, !!host, lagi) : a.join('bk-' + c));
    /* sudah keluar atau pindah room selagi menyambung ulang */ if (lagi && (!NET.role || NET.code !== c)) {
      quiet(r.leave());
      return '';
    }
    NET.room = r;
    r.on(
      's',
      m => {
        if (guest() && m.peer === NET.host) nanti.netTake(m.data);
      },
      () => {}
    );
    r.onPeers(
      () => {},
      () => {
        if (NET.room === r) lostRoom();
      }
    );
    pulse();
    return '';
  } catch (e) {
    return errT(e);
  }
};
/* room terputus oleh layanannya: masuk lagi dengan kode yang sama */
const lostRoom = async () => {
  if (NET.re || !NET.role) return;
  NET.re = true;
  const c = NET.code;
  for (let i = 0; i < (WEB ? 30 : 15) && NET.role && NET.code === c; i++) {
    await wait(1500);
    if (!NET.role || NET.code !== c) break;
    if (!(await openRoom(c, NET.role === 'host', true))) {
      if (!NET.role || NET.code !== c) break;
      NET.sent.clear();
      NET.st.clear();
      NET.fr++;
      NET.dirty = true;
      if (NET.role === 'host') publish();
      break;
    }
  }
  NET.re = false;
};
const resetNet = (o?) =>
  Object.assign(
    NET,
    {
      role: '',
      proxy: 0,
      live: false,
      on: false,
      room: null,
      code: '',
      host: '',
      hn: '',
      q: [],
      seq: 0,
      ev: [],
      say: [],
      want: null,
      fr: 0,
      dirty: false,
      listed: false,
      going: false,
      t0: undefined,
      last: new Map(),
      full: new Map(),
      sent: new Map(),
      st: new Map(),
      ids: new Set(),
      ban: new Set(),
      tua: new Set(),
      beda: '',
      k: 0,
      acc: 0
    },
    o
  );
const leaveRoom = () => {
  const r = NET.room;
  if (NET.role === 'host') quiet(NET.api?.presence({ r: null }));
  if (r) {
    quiet(r.presence({ h: null, g: null, q: null, w: null }));
    quiet(r.leave());
  }
  resetNet();
  nanti.EN.clear();
};
nanti.leaveRoom = leaveRoom;

/* lagi = kode room dari permainan yang dilanjutkan */
const makeRoom = async (lagi?) => {
  const nm = lagi ? S.name : myName();
  if (!nm || NET.busy) return;
  NET.busy = true;
  note('Membuka room...');
  const c = lagi || code6();
  let e = await openRoom(c, true);
  if (!e)
    try {
      await NET.room.emit('s', { t: 0 });
    } catch (x) {
      e = errT(x);
      quiet(NET.room.leave());
      NET.room = null;
    }
  NET.busy = false;
  if (!e && (lagi ? kini.demo : lob.view !== 'room')) {
    quiet(NET.room.leave());
    NET.room = null;
    return;
  }
  if (e) {
    note(e);
    if (lagi) toast('Room untuk temanmu belum bisa dibuka lagi. ' + e, 8);
    return;
  }
  const r = NET.room;
  resetNet({ role: 'host', code: c, room: r, name: nm });
  note('');
  if (WEB && location.hash)
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch (x) {}
  if (lagi) {
    goLive();
    return;
  }
  lob.mode = 'host';
  lob.map = lastMap();
  lob.mlm = 1;
  lob.sl = SULIT[mem.get('sulit')] ? +mem.get('sulit') : 2;
  lob.cut = [];
  lob.rows = [{ l: 0, id: 'me', name: nm, col: 0, team: 0, w: 0 }];
  view('lobby');
  lobChanged();
};
nanti.makeRoom = makeRoom;

/* baris yang dibagikan ke semua: [tingkat bot, id, nama, warna, aliansi, nomor permintaan, titik mulai] */
const publish = () => {
  if (NET.role !== 'host' || !NET.room) return;
  const R = NET.live
    ? [[0, 'host', S.name, S.col, S.team, 0, kini.SLOT], ...kini.bots.map(b => [b.l, b.id, b.name, b.col, b.team, 0, b.slot])]
    : lob.rows.map((r, i) => [r.l, i ? r.id : 'host', r.name, r.col, r.team, r.w || 0]);
  const M = NET.live ? kini.MAPK : lob.map;
  if (!NET.live) petaBaru(M);
  quiet(
    NET.room.presence({
      h: {
        g: NET.live ? 1 : 0,
        R,
        M,
        /* 0 = perang kerajaan, selain itu tingkat kesulitannya */ m: NET.live ? kini.mlm?.sl || 0 : lob.mlm ? lob.sl : 0,
        /* benih susunan petanya */ b: MAPS[M].pb || 0,
        v: VNET
      }
    })
  );
  quiet(NET.api.presence({ r: { c: NET.code, n: NET.name, k: R.length, x: cap(M), s: NET.live ? 1 : 0 } }));
};
nanti.publish = publish;

const goLive = () => {
  NET.live = true;
  NET.sent.clear();
  NET.st.clear();
  NET.ids = new Set();
  publish();
};
nanti.goLive = goLive;

/* pengenal pemain di tab ini. Pengenal lama dipakai lagi untuk room yang sama, jadi tetap bisa masuk lagi walaupun tabnya sempat ditutup. Dikunci selama tabnya terbuka, supaya dua tab di browser yang sama tidak berebut satu kerajaan */
const claim: any = id =>
  !codeOk(id)
    ? false
    : claim.id === id || !navigator.locks
      ? true
      : new Promise(f =>
          navigator.locks
            .request('bk-' + id, { ifAvailable: true }, l => {
              f(!!l);
              if (l) {
                claim.id = id;
                return new Promise(() => {});
              }
            })
            .catch(() => f(true))
        );
const myId = async c => {
  let id = mem.get('pid', 1);
  if (!(await claim(id))) {
    id = c === mem.get('code') ? mem.get('mypid') : '';
    if (!(await claim(id))) await claim((id = code6()));
  }
  mem.set('pid', id, 1);
  return id;
};
const joinRoom = async (c, peer, hn) => {
  const nm = myName();
  if (!nm || NET.busy) return;
  NET.busy = true;
  note('Masuk ke room...');
  const id = await myId(c),
    e = await openRoom(c);
  NET.busy = false;
  if (!e && lob.view !== 'room') {
    quiet(NET.room.leave());
    NET.room = null;
    return;
  }
  if (e) {
    note(e);
    return;
  }
  const r = NET.room;
  resetNet({ role: 'guest', code: c, room: r, name: nm, host: peer, hn, pid: id, seen: performance.now(), dirty: true });
  note('');
  lob.mode = 'guest';
  lob.rows = [];
  lob.cut = [];
  view('lobby');
  paintLobby();
};
/* detak cadangan: browser menghentikan gambar di tab yang tertutup, padahal host harus terus menghitung untuk temannya */
let pulsing = false;
const netBeat = () => {
    const t = performance.now();
    if (!NET.role || t - kini.lt < (document.hidden ? 150 : 350)) return;
    const d = Math.min(1, (t - kini.lt) / 1000);
    kini.lt = t;
    floats.length = 0;
    nanti.sim(d);
    keepSave();
  },
  pulse = () => {
    if (pulsing) return;
    pulsing = true;
    const slow = () => setInterval(netBeat, 200);
    try {
      const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),200)'], { type: 'text/javascript' })));
      w.onmessage = netBeat;
      w.onerror = slow;
    } catch (e) {
      slow();
    }
  };

export { WEB, codeOk, goLive, hashCode, joinRoom, leaveRoom, makeRoom, netApi, note, paintRooms, publish, quiet };
