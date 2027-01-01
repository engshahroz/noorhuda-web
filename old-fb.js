const V = "https://www.gstatic.com/firebasejs/13.5.1/firebase-";
const b6 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), u6 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), RS = { name: "RSA-OAEP", hash: "SHA-256" };
async function openCred(d) {
  let k;
  try {
    k = JSON.parse(localStorage.nhlk);
  } catch (e) {
    return null;
  }
  localStorage.removeItem("nhlk");
  if (!k || Date.now() - k.t > 9e5) return null;
  const [w, iv, c] = d.split(".").map(u6), key = await crypto.subtle.importKey("jwk", k.j, RS, false, ["decrypt"]), aes = await crypto.subtle.importKey("raw", await crypto.subtle.decrypt(RS, key, w), "AES-GCM", false, ["decrypt"]);
  const o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, aes, c)));
  return o.p == k.p ? o : null;
}
const toCred = (U, o) => o && (o.p == "facebook" ? U.FacebookAuthProvider.credential(o.a) : U.GoogleAuthProvider.credential(o.i || null, o.a || null));
async function appCred(U, p) {
  const k = await crypto.subtle.generateKey({ ...RS, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ["encrypt", "decrypt"]);
  localStorage.nhlk = JSON.stringify({ t: Date.now(), p, j: await crypto.subtle.exportKey("jwk", k.privateKey) });
  const l = (() => {
    try {
      return JSON.parse(localStorage.noor).ui || "";
    } catch (e) {
      return "";
    }
  })(), u = "https://noorhuda.com/applogin.html#" + new URLSearchParams({ p, l, k: b6(await crypto.subtle.exportKey("spki", k.publicKey)) });
  const d = await new Promise((r) => {
    let t;
    const f = (e) => {
      removeEventListener("nhlogin", f);
      document.removeEventListener("visibilitychange", v);
      clearTimeout(t);
      r((e == null ? void 0 : e.detail) || null);
    }, v = () => {
      clearTimeout(t);
      if (!document.hidden) t = setTimeout(f, 4e3);
    };
    addEventListener("nhlogin", f);
    document.addEventListener("visibilitychange", v);
    window.__nhWait = 1;
    NHApp.login(window.__nh, u);
  });
  window.__nhWait = 0;
  return d ? toCred(U, await openCred(d)) : null;
}
async function start(cfg, providers, rvOn, soon = [], cmOn = false) {
  const [A, U, F] = await Promise.all([import(V + "app.js"), import(V + "auth.js"), import(V + "firestore-lite.js")]);
  const app = A.initializeApp(cfg), auth = U.getAuth(app), db = F.getFirestore(app);
  await auth.authStateReady();
  const make = { google: () => new U.GoogleAuthProvider(), facebook: () => new U.FacebookAuthProvider(), apple: () => new U.OAuthProvider("apple.com") };
  const kind = (u) => {
    var _a;
    return { "google.com": "google", "facebook.com": "facebook", "apple.com": "apple" }[(_a = u.providerData[0]) == null ? void 0 : _a.providerId] || "google";
  };
  const user = () => {
    var _a;
    const u = auth.currentUser;
    return u ? { id: u.uid, name: u.displayName || ((_a = u.providerData[0]) == null ? void 0 : _a.displayName) || "Noor Huda", provider: kind(u), email: u.email || "", photo: u.photoURL || "" } : null;
  };
  let own = false;
  const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const ref = () => F.doc(db, "saves", auth.currentUser.uid), R = (status, o = {}) => ({ ok: status < 300, status, json: async () => o });
  const api = {
    me: async () => {
      const u = user(), c = auth.currentUser;
      own = !!(u && c.emailVerified && u.email && await sha(u.email.toLowerCase()) == OWH);
      if (u) u.own = own;
      return R(200, { user: u, providers, soon });
    },
    get: async () => {
      const d = await F.getDoc(ref());
      return R(200, d.exists() ? { v: d.data().v, data: JSON.parse(d.data().body) } : { v: 0, data: null });
    },
    data: async (b) => {
      const r = ref();
      return F.runTransaction(db, async (t) => {
        const d = await t.get(r), v = d.exists() ? d.data().v : 0;
        if (v !== b.v && (v || b.v === 0)) return R(409);
        t.set(r, { v: v + 1, body: JSON.stringify(b.data) });
        return R(200, { v: v + 1 });
      });
    },
    logout: async () => {
      await U.signOut(auth);
      return R(200);
    },
    delete: async () => {
      const u = auth.currentUser;
      if (Date.now() - Date.parse(u.metadata.lastSignInTime) > 24e4) {
        if (window.NHApp) {
          const c = await appCred(U, kind(u));
          if (!c) throw 0;
          await U.reauthenticateWithCredential(u, c);
        } else await U.reauthenticateWithPopup(u, make[kind(u)]());
      }
      await u.getIdToken(true);
      const r = ref(), old = await F.getDoc(r);
      await F.deleteDoc(r);
      try {
        if (rvOn) await F.deleteDoc(F.doc(db, "reviews", u.uid));
        if (community) await community.clear();
        await U.deleteUser(u);
      } catch (e) {
        if (old.exists()) await F.setDoc(r, old.data()).catch(() => {
        });
        throw e;
      }
      return R(200);
    }
  };
  const rv = F.collection(db, "reviews"), rd = (i) => F.doc(db, "reviews", i), out = (d) => {
    var _a, _b;
    return { id: d.id, ...d.data(), at: ((_b = (_a = d.data().at) == null ? void 0 : _a.toMillis) == null ? void 0 : _b.call(_a)) || 0 };
  }, OWH = "5e8549c6e5bfcde6bfe6ac1fc562b194b878314966f5990a5f4c9f29a7117599";
  const reviews = {
    owner: () => own,
    list: async () => (await F.getDocs(F.query(rv, F.where("ok", "==", true), F.limit(100)))).docs.map(out),
    wait: async () => (await F.getDocs(F.query(rv, F.where("ok", "==", false), F.limit(100)))).docs.map(out),
    mine: async () => {
      const d = await F.getDoc(rd(auth.currentUser.uid));
      return d.exists() ? out(d) : null;
    },
    save: async (n, stars, b) => F.setDoc(rd(auth.currentUser.uid), { n, s: stars, b, ok: false, at: F.serverTimestamp() }),
    approve: async (i) => F.updateDoc(rd(i), { ok: true }),
    remove: async (i) => F.deleteDoc(rd(i))
  };
  const cm = F.collection(db, "community"), cd = (i) => F.doc(db, "community", i);
  const community = cmOn ? {
    owner: () => own,
    list: async () => {
      const q = [F.where("ok", "==", true)];
      return (await F.getDocs(F.query(cm, ...q, F.orderBy("at", "desc"), F.limit(100))).catch(() => F.getDocs(F.query(cm, ...q, F.limit(100))))).docs.map(out);
    },
    wait: async () => (await F.getDocs(F.query(cm, F.where("ok", "==", false), F.limit(100)))).docs.map(out),
    add: async (n, t, b) => F.setDoc(F.doc(cm), { n, t, b, uid: auth.currentUser.uid, ok: false, at: F.serverTimestamp(), c0: 0, c1: 0, c2: 0, c3: 0, c4: 0, c5: 0 }),
    reply: async (i, k) => {
      const w = F.writeBatch(db);
      w.set(F.doc(db, "community", i, "r", auth.currentUser.uid), { k });
      w.update(cd(i), { ["c" + k]: F.increment(1) });
      return w.commit();
    },
    approve: async (i) => F.updateDoc(cd(i), { ok: true }),
    remove: async (i) => F.deleteDoc(cd(i)),
    clear: async () => {
      for (; ; ) {
        const L = (await F.getDocs(F.query(cm, F.where("uid", "==", auth.currentUser.uid), F.limit(300)))).docs;
        for (const d of L) await F.deleteDoc(d.ref);
        if (L.length < 300) return;
      }
    }
  } : null;
  const late = async (d) => {
    const c = toCred(U, await openCred(d));
    if (c) await U.signInWithCredential(auth, c);
  };
  if (window.NHApp) {
    if (window.__nhLate) {
      const d = window.__nhLate;
      window.__nhLate = null;
      await late(d).catch(() => {
      });
    }
  }
  const plan = async () => {
    const u = auth.currentUser;
    if (!u) return 0;
    const d = await F.getDoc(F.doc(db, "premium", u.uid));
    return d.exists() && Number(d.data().until) || 0;
  };
  return {
    reviews,
    community,
    plan,
    late,
    call: async (p, b) => p != "me" && !auth.currentUser ? R(401) : api[p](b),
    login: async (p) => {
      try {
        if (window.NHApp) {
          const c = await appCred(U, p);
          if (!c) return "cancel";
          await U.signInWithCredential(auth, c);
          return "ok";
        }
        await U.signInWithPopup(auth, make[p]());
        return "ok";
      } catch (e) {
        return /popup-closed|cancelled|user-cancel/.test(e.code) ? "cancel" : e.code == "auth/account-exists-with-different-credential" ? "other" : e.code == "auth/popup-blocked" ? "popup" : "fail";
      }
    }
  };
}
export {
  openCred,
  start
};
