  /* ======================================================================================================
     6.3 — وضع الدفاع: غزاة الصحراء
     Optional per city (settings). Every few days raiders ride in from the desert edge at dusk; walls slow
     them, watch-towers and catapults shoot, the knights of the barracks ride out, traps go off. A building
     the raiders bring down is left gutted (the same «burnt» state the fires leave) and is restored by the
     crew as usual; a shop or storage they bring down is looted. Win the wave and the bounty and gems are
     yours, with whatever they had taken.
     This block is inserted into src/game.js at build time, inside the game's own scope.
     ====================================================================================================== */
  var HW_DEF_TYPES = ["dwall", "dtower", "dcatapult", "dbarracks", "dtrap"];
  var HW_UNITS = {
    rider: { name: "خيّال", hp: 34, speed: 0.95, dps: 5, bounty: 60, cost: 1 },
    camel: { name: "جمّال", hp: 95, speed: 0.55, dps: 8, bounty: 130, cost: 2 },
    archer: { name: "رامي", hp: 28, speed: 0.8, dps: 4, bounty: 90, cost: 1.5, range: 2.6, shot: 7, reload: 1.4 },
    chief: { name: "زعيم الغزاة", hp: 520, speed: 0.5, dps: 18, bounty: 1500, cost: 8 },
  };
  var HW_DIRS = {
    n: { name: "الشمال", from: "من الشمال" },
    w: { name: "الغرب", from: "من الغرب" },
    e: { name: "الشرق", from: "من الشرق" },
  };
  var HW_SC = 1.55;   // raiders and knights a little larger than the townsfolk, to read in a fight
  var HW_RAID = { gap: 3, alertHour: 11, startHour: 17, maxTime: 95, maxUnits: 46, grace: 2 };
  // the defences: walls and traps go up at once anywhere on your land; the rest need a road like any building
  Object.assign(B, {
    dwall: {
      name: "سور", w: 1, d: 1, cost: 160, kind: "svc", jobs: 0, upkeep: 0.3, stages: [2, 2, 2, 2], noRoad: !0, instant: !0,
      def: { role: "wall", hp: 420 },
      desc: "سور طين وحجر يوقف الغزاة لين يكسرونه. ارسمه حول مدينتك وخل الطرق بوابات تحرسها الأبراج.",
    },
    dtower: {
      name: "برج حراسة", w: 1, d: 1, cost: 2600, kind: "svc", jobs: 2, upkeep: 6, stages: [6, 9, 5, 5],
      def: { role: "tower", hp: 520, range: 3.6, dmg: 10, reload: 1 },
      desc: "رماة فوق برج عالي يرمون السهام على أقرب غازي. كل تطوير يزيد مداه وقوته.",
    },
    dcatapult: {
      name: "منجنيق", w: 2, d: 2, cost: 9500, kind: "svc", jobs: 4, upkeep: 15, stages: [10, 14, 8, 8], th: 3,
      def: { role: "catapult", hp: 800, range: 6.5, min: 1.5, dmg: 46, splash: 1.25, reload: 3.6 },
      desc: "يقذف حجارة بعيدة على تجمعات الغزاة ويضرب كل اللي حول مكان السقوط. ما يقدر على اللي لاصقين فيه.",
    },
    dbarracks: {
      name: "ثكنة الفرسان", w: 2, d: 2, cost: 12500, kind: "svc", jobs: 6, upkeep: 18, stages: [10, 14, 8, 8], th: 4,
      def: { role: "barracks", hp: 900, knights: 2, khp: 70, kdmg: 11 },
      desc: "فرسان المدينة يطلعون على خيولهم ويلاحقون الغزاة. كل تطوير يزيد فارس ويقويهم.",
    },
    dtrap: {
      name: "فخ", w: 1, d: 1, cost: 450, kind: "svc", jobs: 0, upkeep: 0.2, stages: [2, 2, 2, 2], noRoad: !0, instant: !0,
      def: { role: "trap", dmg: 140, r: 0.95, rearm: 70 },
      desc: "حفرة مخفية تنفجر على أول غزاة يمرون فوقها. بعد الهجوم ينجهز من جديد بمبلغ بسيط.",
    },
  });
  Gd.push(...HW_DEF_TYPES);
  Pd.push({ id: "def", name: "دفاع", types: HW_DEF_TYPES });
  VT.add("dwall"), VT.add("dtrap"), VT.add("dtower"), VT.add("dcatapult");

  /* ---------- models ---------- */
  // a wall piece: mud and stone, crenellated, with its edges flush so pieces side by side read as one wall
  ZE.dwall = function (i, t, e = 1) {
    let h = 0.42 + 0.06 * (e - 1);
    (i.box(0, 0, 0, 1.0, h, 0.34, Cr), i.box(0, h, 0, 1.02, 0.03, 0.38, kr));
    for (let n = -2; n <= 2; n++) i.box(n * 0.2, h + 0.03, 0, 0.11, 0.08, 0.36, Cr);
    for (let n of [-0.32, 0.06, 0.4]) i.box(n, 0.1 + ((n * 7) % 0.12), 0.172, 0.12, 0.07, 0.004, 11968148);
    e >= 3 && (i.box(0, 0, 0.19, 1.0, 0.12, 0.04, 9208704), i.box(0, 0, -0.19, 1.0, 0.12, 0.04, 9208704));
    e >= 5 && i.box(0, h + 0.11, 0, 0.16, 0.05, 0.4, 14200143);
  };
  // a watch-tower: a tapering stone shaft, a wooden platform with a parapet, a flag; taller with each level
  ZE.dtower = function (i, t, e = 1) {
    i.rect(-0.46, -0.46, 0.46, 0.46, 0.004, 14271386);
    let h = 0.95 + 0.12 * (e - 1);
    (i.cyl(0, 0, 0, 0.2, 0.27, h, 8, Cr), i.cyl(0, h, 0, 0.33, 0.3, 0.05, 8, 8146484));
    for (let n = 0; n < 8; n++) {
      let s = (n / 8) * Math.PI * 2;
      i.box(Math.cos(s) * 0.3, h + 0.05, Math.sin(s) * 0.3, 0.07, 0.11, 0.07, Cr);
    }
    (i.cone(0, h + 0.26, 0, 0.34, 0.26, 8, 9849918), i.cyl(0, h + 0.5, 0, 0.008, 0.008, 0.3, 4, 13421772), i.box(0.07, h + 0.7, 0, 0.13, 0.08, 0.006, 1997645));
    for (let n of [0.32, 0.62]) i.box(0, n * h, 0.22, 0.05, 0.08, 0.02, 3811868, { glow: ot.winGlow });
    (i.box(0, 0, 0.255, 0.16, 0.26, 0.02, 7031342), e >= 4 && i.cyl(0, h + 0.05, 0, 0.36, 0.36, 0.02, 8, 14200143, { glow: 7889690 }));
  };
  // a catapult on a stone pad: a timber frame, the throwing arm cocked back with its sling and a stone ready
  ZE.dcatapult = function (i, t, e = 1) {
    (i.rect(-0.95, -0.95, 0.95, 0.95, 0.004, 13153178), i.rect(-0.7, -0.7, 0.7, 0.7, 0.008, 11903134));
    let n = 7031342, s = 5978654;
    for (let r of [-0.32, 0.32]) (i.box(r, 0.08, 0, 0.1, 0.1, 1.05, n), i.box(r, 0.18, 0.05, 0.08, 0.6, 0.08, n));
    (i.box(0, 0.75, 0.05, 0.76, 0.08, 0.1, n), i.box(0, 0.18, 0, 0.76, 0.08, 0.1, n));
    for (let [r, o] of [[-0.4, -0.45], [0.4, -0.45], [-0.4, 0.45], [0.4, 0.45]]) i.cyl(r, 0, o, 0.1, 0.1, 0.06, 10, s, { capColor: 3352874 });
    (i.box(0, 0.62, -0.25, 0.07, 0.07, 0.95, s), i.sphere(0, 0.68, -0.72, 0.09, 8158332, { lat: 4, lon: 7 }), i.box(0, 0.42, 0.42, 0.34, 0.24, 0.24, 6116182));
    for (let r = 0; r < 4; r++) i.sphere(-0.6 + (r % 2) * 0.16, 0.07, 0.62 - Math.floor(r / 2) * 0.16, 0.075, 8158332, { lat: 3, lon: 6 });
    e >= 3 && i.box(0, 0.86, 0.05, 0.84, 0.03, 0.14, 14200143);
  };
  // the knights' barracks: a long fortified hall, stables with horses at the rail, a banner, a training yard
  ZE.dbarracks = function (i, t, e = 1) {
    (i.rect(-0.97, -0.97, 0.97, 0.97, 0.004, 14271386), i.rect(-0.15, 0.1, 0.9, 0.9, 0.007, 14798505));
    (i.box(-0.38, 0, -0.35, 1.1, 0.62, 0.6, Cr), i.box(-0.38, 0.62, -0.35, 1.14, 0.03, 0.64, kr), Bs(i, -0.38, -0.35, 1.14, 0.64, 0.65, kr, 0.09));
    for (let n of [-0.7, -0.38, -0.06]) i.box(n, 0.25, -0.045, 0.1, 0.16, 0.012, 3811868, { glow: ot.winGlow });
    (i.box(-0.38, 0, -0.04, 0.22, 0.34, 0.02, 7031342), i.box(0.6, 0, -0.55, 0.62, 0.36, 0.4, 9849918), i.box(0.6, 0.36, -0.55, 0.68, 0.03, 0.46, 7031342));
    for (let n of [0.42, 0.6, 0.78]) (i.box(n, 0.06, -0.3, 0.06, 0.1, 0.18, [6044461, 1973790, 12364903][Math.round(n * 10) % 3]), i.box(n, 0.15, -0.21, 0.04, 0.07, 0.06, 6044461));
    (i.cyl(-0.9, 0, -0.75, 0.012, 0.012, 1.0, 5, 13421772), i.box(-0.81, 0.82, -0.75, 0.18, 0.12, 0.006, 1997645), i.box(-0.81, 0.86, -0.75, 0.08, 0.03, 0.007, 16777215));
    for (let n = 0; n < 5; n++) i.box(-0.1 + n * 0.25, 0, 0.92, 0.03, 0.12, 0.03, 7031342);
    (i.box(0.4, 0.1, 0.92, 1.0, 0.02, 0.02, 7031342), i.box(0.25, 0, 0.5, 0.04, 0.3, 0.04, 9849918), i.box(0.25, 0.22, 0.5, 0.2, 0.04, 0.04, 9849918));
    e >= 3 && Fe(i, -0.85, 0.75, 0.38, 1.1);
  };
  // a trap: a patch of loose sand with a few stakes showing; a spent one shows the open pit
  ZE.dtrap = function (i, t, e = 1) {
    (i.rect(-0.42, -0.42, 0.42, 0.42, 0.006, 13873766), i.rect(-0.3, -0.3, 0.3, 0.3, 0.009, 12428891));
    for (let n = 0; n < 6; n++) {
      let s = (n / 6) * Math.PI * 2 + 0.3;
      i.cone(Math.cos(s) * 0.2, 0.004, Math.sin(s) * 0.2, 0.02, 0.07 + 0.01 * e, 4, 7031342);
    }
    i.box(0.31, 0, 0.31, 0.03, 0.12, 0.03, 9849918), i.box(0.34, 0.1, 0.31, 0.08, 0.05, 0.005, 14492208);
  };

  // raiders, knights, arrows and stones are drawn with the same writer as the buildings
  function hwUnitGeo(kind) {
    hwUnitGeo.cache || (hwUnitGeo.cache = {});
    if (hwUnitGeo.cache[kind]) return hwUnitGeo.cache[kind];
    let i = new Zt(),
      horse = (c, k = 1) => {
        (i.box(0, 0.075 * k, 0, 0.06 * k, 0.06 * k, 0.17 * k, c), i.box(0, 0.11 * k, 0.095 * k, 0.04 * k, 0.07 * k, 0.05 * k, c), i.box(0, 0.15 * k, 0.12 * k, 0.034 * k, 0.03 * k, 0.06 * k, c));
        for (let [x, z] of [[-0.022, -0.06], [0.022, -0.06], [-0.022, 0.06], [0.022, 0.06]]) i.box(x * k, 0, z * k, 0.016 * k, 0.08 * k, 0.016 * k, c);
        i.box(0, 0.085 * k, -0.095 * k, 0.012 * k, 0.05 * k, 0.03 * k, 2236962);
      },
      rider = (robe, head, k = 1) => {
        (i.cyl(0, 0.13 * k, 0, 0.026 * k, 0.034 * k, 0.09 * k, 6, robe), i.sphere(0, 0.235 * k, 0, 0.022 * k, 12888422, { lat: 3, lon: 6 }), i.cone(0, 0.24 * k, 0, 0.03 * k, 0.04 * k, 6, head));
        i.box(0, 0.12 * k, -0.035 * k, 0.07 * k, 0.07 * k, 0.012 * k, robe);
      };
    if (kind === "rider") (horse(6044461), rider(2763306, 1973790), i.box(0.04, 0.16, 0.02, 0.008, 0.11, 0.008, 12632256), i.sphere(0.04, 0.27, 0.02, 0.012, 16750848, { lat: 2, lon: 5, glow: 16744448 }));
    else if (kind === "camel") {
      let c = 13084546;
      (i.box(0, 0.11, 0, 0.07, 0.07, 0.2, c), i.sphere(0, 0.19, -0.01, 0.045, c, { lat: 3, lon: 6, hemi: !0 }), i.box(0, 0.15, 0.12, 0.03, 0.1, 0.03, c), i.box(0, 0.24, 0.14, 0.035, 0.03, 0.06, c));
      for (let [x, z] of [[-0.025, -0.07], [0.025, -0.07], [-0.025, 0.07], [0.025, 0.07]]) i.box(x, 0, z, 0.016, 0.11, 0.016, c);
      (i.cyl(0, 0.2, -0.06, 0.026, 0.034, 0.09, 6, 7354896), i.sphere(0, 0.305, -0.06, 0.022, 12888422, { lat: 3, lon: 6 }), i.cone(0, 0.31, -0.06, 0.03, 0.04, 6, 1973790));
      i.box(0.05, 0.22, -0.04, 0.01, 0.16, 0.01, 7031342);
    } else if (kind === "archer") {
      (i.cyl(0, 0, 0, 0.022, 0.03, 0.12, 6, 4865330), i.cyl(0, 0.12, 0, 0.028, 0.026, 0.07, 6, 6964018), i.sphere(0, 0.21, 0, 0.022, 12888422, { lat: 3, lon: 6 }), i.cone(0, 0.215, 0, 0.03, 0.04, 6, 2763306));
      (i.box(0.04, 0.09, 0.02, 0.006, 0.15, 0.006, 7031342), i.box(-0.03, 0.12, -0.02, 0.02, 0.08, 0.02, 9849918));
    } else if (kind === "chief") (horse(1973790, 1.35), rider(9055202, 14200143, 1.35), i.box(0.06, 0.2, 0.02, 0.012, 0.18, 0.012, 14200143), i.box(0, 0.16, -0.06, 0.1, 0.12, 0.012, 9055202));
    else if (kind === "knight") (horse(15329769), rider(2052802, 15132390), i.box(0.045, 0.1, 0.06, 0.008, 0.008, 0.2, 13421772), i.box(-0.045, 0.12, 0, 0.012, 0.07, 0.06, 2052802));
    else if (kind === "arrow") (i.box(0, -0.004, -0.07, 0.006, 0.006, 0.14, 7031342), i.box(0, -0.006, 0.07, 0.01, 0.01, 0.025, 13421772));
    else if (kind === "stone") i.sphere(0, -0.06, 0, 0.06, 8158332, { lat: 4, lon: 7 });
    return (hwUnitGeo.cache[kind] = i.geometry());
  }

  class HwDef {
    constructor(scene, world) {
      ((this.scene = scene), (this.world = world), (this.units = []), (this.knights = []), (this.shots = []), (this.hp = new Map()), (this.cd = new Map()));
      ((this.active = null), (this.dist = null), (this.dirty = !0), (this.sndT = 0), (this.flashT = 0), (this.root = new pe()), scene.add(this.root));
    }
    get st() {
      let w = this.world;
      return (w.def || (w.def = HwDef.fresh()), w.def);
    }
    static fresh() {
      return { on: !1, wave: 0, next: 0, dir: "n", alerted: !1, won: 0, lost: 0, kills: 0, stolen: 0, back: 0, bounty: 0, best: 0, last: null };
    }
    static clean(d) {
      let o = HwDef.fresh();
      if (!d || typeof d != "object") return o;
      for (let k of ["wave", "next", "won", "lost", "kills", "stolen", "back", "bounty", "best"]) o[k] = Math.max(0, Number(d[k]) || 0);
      return ((o.on = !!d.on), (o.dir = HW_DIRS[d.dir] ? d.dir : "n"), (o.alerted = !!d.alerted), (o.last = d.last && typeof d.last == "object" ? { ...d.last } : null), o);
    }
    // off in missions, and off until the player turns it on for this city
    live() {
      return this.st.on && !this.world.scenario;
    }
    setOn(on) {
      let s = this.st;
      if (((s.on = !!on), on)) ((s.next = Math.max(s.next || 0, this.world.day + HW_RAID.grace)), (s.alerted = !1));
      else this.stop(!0);
      return s;
    }
    defs(role) {
      let out = [];
      for (let b of this.world.buildings.values()) {
        let t = B[b.type];
        t.def && (!role || t.def.role === role) && out.push(b);
      }
      return out;
    }
    working(b) {
      return b.stage >= 4 && !b.burnt && !b.removed && (B[b.type].noRoad || b.connected);
    }
    lvK(b) {
      return 1 + 0.35 * ((b.lv || 1) - 1);
    }
    // how strong the city's defence is, in the same units as a wave
    power() {
      let p = 0;
      for (let b of this.world.buildings.values()) {
        let t = B[b.type];
        if (!this.working(b)) continue;
        if (b.type === "fort") p += 9;
        if (!t.def) continue;
        let k = this.lvK(b), r = t.def.role;
        r === "tower" ? (p += 2.4 * k) : r === "catapult" ? (p += 5 * k) : r === "barracks" ? (p += (t.def.knights + (b.lv || 1) - 1) * 1.6 * k) : r === "trap" ? (p += b.sp ? 0 : 0.9 * k) : r === "wall" && (p += 0.12 * k);
      }
      return Math.round(p * 10) / 10;
    }
    // what the next wave will bring
    plan(n = this.st.wave + 1) {
      let w = this.world, pop = w.stats.pop | 0,
        budget = Math.min(HW_RAID.maxUnits * 1.6, (4 + 2.6 * n + pop / 140) * (w.D().inc || 1)),
        list = [];
      n % 5 === 0 && (list.push("chief"), (budget -= HW_UNITS.chief.cost));
      let i = 0;
      for (; budget >= 1 && list.length < HW_RAID.maxUnits; i++) {
        let k = n >= 3 && i % 4 === 2 ? "archer" : n >= 2 && i % 4 === 3 ? "camel" : "rider";
        (list.push(k), (budget -= HW_UNITS[k].cost));
      }
      let strength = list.reduce((a, k) => a + HW_UNITS[k].cost, 0);
      return { n, list, strength: Math.round(strength * 10) / 10 };
    }
    hpOf(b) {
      let t = B[b.type];
      if (t.def) return Math.round((t.def.hp || 200) * (1 + 0.6 * ((b.lv || 1) - 1)));
      return Math.round(80 + 55 * (b.w * b.d) + 35 * ((b.lv || 1) - 1));
    }
    // a building the raiders go for: not the walls or traps, not the city center or the landmarks, not a site
    goal(b) {
      let t = B[b.type];
      return !(!b || b.removed || b.burnt || b.stage < 4 || b.type === "center" || b.type === "camp" || t.legend || t.mega || (t.def && (t.def.role === "wall" || t.def.role === "trap")));
    }

    /* ---------- the map the raiders find their way by ---------- */
    // the distance from every tile to the nearest building they want, walls costing the time it takes to break
    field() {
      let w = this.world, N = ye * cn, d = this.dist && this.dist.length === N ? this.dist : new Float32Array(N), INF = 1e9;
      d.fill(INF);
      // a binary heap on typed arrays: no garbage, a few milliseconds even on a phone
      let cost = this.costBuf && this.costBuf.length === N ? this.costBuf : (this.costBuf = new Float32Array(N)),
        cap = N * 9, hk = this.hk && this.hk.length >= cap ? this.hk : (this.hk = new Float32Array(cap)), hi = this.hi && this.hi.length >= cap ? this.hi : (this.hi = new Int32Array(cap)), hn = 0,
        push = (i, v) => {
          let k = hn++;
          for (; k > 0;) {
            let q = (k - 1) >> 1;
            if (hk[q] <= v) break;
            ((hk[k] = hk[q]), (hi[k] = hi[q]), (k = q));
          }
          ((hk[k] = v), (hi[k] = i));
        },
        popV = 0,
        pop = () => {
          let top = hi[0];
          popV = hk[0];
          let v = hk[--hn], id = hi[hn], k = 0;
          for (;;) {
            let l = 2 * k + 1;
            if (l >= hn) break;
            let r = l + 1, m = r < hn && hk[r] < hk[l] ? r : l;
            if (hk[m] >= v) break;
            ((hk[k] = hk[m]), (hi[k] = hi[m]), (k = m));
          }
          return ((hk[k] = v), (hi[k] = id), top);
        };
      for (let i = 0; i < N; i++) {
        let tr = w.terr[i];
        if (tr === Ja.water || tr === Ja.rock) { cost[i] = INF; continue; }
        let o = w.occ[i];
        if (o === 0) { cost[i] = INF; continue; }
        if (o > 0) {
          let b = w.buildings.get(o);
          if (!b) { cost[i] = 1; continue; }
          let t = B[b.type];
          if (this.goal(b)) { ((cost[i] = 0), (d[i] = 0), push(i, 0)); continue; }
          if (t.def && t.def.role === "wall" && !b.burnt) { cost[i] = 2 + (this.hp.get(b.id) ?? this.hpOf(b)) / 45; continue; }
          cost[i] = b.burnt || (t.def && t.def.role === "trap") ? 1.4 : INF;
          continue;
        }
        cost[i] = 1;
      }
      for (; hn > 0;) {
        let i = pop(), v = popV;
        if (v > d[i]) continue;
        let x = i % ye, z = (i / ye) | 0;
        for (let k = 0; k < 8; k++) {
          let dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dz = [0, 0, 1, -1, 1, -1, 1, -1][k], nx = x + dx, nz = z + dz;
          if (nx < 0 || nz < 0 || nx >= ye || nz >= cn) continue;
          let j = nz * ye + nx, c = cost[j];
          if (c >= INF || c === 0) continue;
          if (k >= 4 && (cost[z * ye + nx] >= INF || cost[nz * ye + x] >= INF || cost[z * ye + nx] > 1.5 || cost[nz * ye + x] > 1.5)) continue;
          let nv = v + c * (k >= 4 ? 1.414 : 1);
          nv < d[j] && ((d[j] = nv), push(j, nv));
        }
      }
      return ((this.dist = d), (this.cost = cost), (this.dirty = !1), d);
    }
    tileOf(x, z) {
      return { tx: Math.floor(x + ut) - _e, tz: Math.floor(z + ut) - Ze };
    }
    worldOf(tx, tz) {
      return { x: tx + _e - ut + 0.5, z: tz + Ze - ut + 0.5 };
    }

    /* ---------- the wave ---------- */
    hourly(newDay) {
      let s = this.st, w = this.world;
      if (!this.live()) return;
      if (this.active) return;
      if (!s.next) s.next = w.day + HW_RAID.grace;
      if (w.day > s.next) s.next = w.day;
      if (w.day !== s.next) return;
      let h = Math.floor(w.hour);
      if (!s.alerted && h >= HW_RAID.alertHour) {
        let dirs = ["n", "w", "e"].filter((k) => this.edge(k).length);
        ((s.dir = dirs.length ? dirs[Math.floor(Math.random() * dirs.length)] : "n"), (s.alerted = !0));
        let p = this.plan();
        (this.snd(() => Z.alarm()), ve(`الكشافة: ${M(p.list.length)} من غزاة الصحراء جايين ${HW_DIRS[s.dir].from} الساعة ٥ العصر`, "warn"), C.toast(`غزاة الصحراء جايين ${HW_DIRS[s.dir].from} الساعة ٥ العصر: جهّز أسوارك وأبراجك`, "warn"), (he = !0));
      }
      s.alerted && h >= HW_RAID.startHour && this.start();
    }
    // the tiles along the desert edge the raiders can set out from
    edge(dir) {
      this.dirty && this.field();
      let out = [], d = this.dist;
      if (dir === "n") for (let x = 0; x < ye; x++) d[x] < 1e8 && out.push([x, 0]);
      else if (dir === "w") for (let z = 0; z < cn; z++) d[z * ye] < 1e8 && out.push([0, z]);
      else for (let z = 0; z < cn; z++) d[z * ye + ye - 1] < 1e8 && out.push([ye - 1, z]);
      return out;
    }
    // start a wave now (also from the «test your defence» button)
    start(test = !1) {
      if (this.active) return !1;
      let s = this.st, w = this.world;
      ((this.dirty = !0), this.hp.clear(), this.cd.clear(), this.field());
      let edge = this.edge(s.dir);
      if (!edge.length) for (let k of ["n", "w", "e"]) if ((edge = this.edge(k)).length) { s.dir = k; break; }
      if (!edge.length) return !1;
      let goals = 0;
      for (let b of w.buildings.values()) this.goal(b) && goals++;
      if (!goals) return !1;
      let p = this.plan(), mid = edge[Math.floor(edge.length / 2)];
      edge.sort((a, b) => Math.hypot(a[0] - mid[0], a[1] - mid[1]) - Math.hypot(b[0] - mid[0], b[1] - mid[1]));
      let spots = edge.slice(0, Math.max(6, Math.min(edge.length, 14)));
      this.active = { n: p.n, t: 0, test, queue: p.list.map((k, i) => ({ k, at: i * 0.55 + Math.random() * 0.4, spot: spots[i % spots.length] })), total: p.list.length, killed: 0, lost: [], loot: 0, back: 0, bounty: 0 };
      for (let b of this.defs("barracks")) this.working(b) && this.muster(b);
      this.snd(() => Z.alarm());
      (ve(`بدأ الهجوم: ${M(p.list.length)} غازي ${HW_DIRS[s.dir].from}${test ? " (تجربة دفاع)" : ""}`, "warn"), C.toast(`⚔ الغزاة وصلوا ${HW_DIRS[s.dir].from}! المس الشريط فوق تشوفهم`, "warn"), (he = !0));
      return !0;
    }
    spawn(q) {
      let u = HW_UNITS[q.k], p = this.worldOf(q.spot[0], q.spot[1]), m = new ft(hwUnitGeo(q.k), Gt.plain);
      (m.position.set(p.x + (Math.random() - 0.5) * 0.4, 0.02, p.z + (Math.random() - 0.5) * 0.4), m.scale.setScalar(HW_SC), this.root.add(m));
      let k = (this.world.D().inc || 1) * (1 + 0.04 * Math.max(0, this.active.n - 1));
      this.units.push({ k: q.k, u, hp: u.hp * k, max: u.hp * k, x: m.position.x, z: m.position.z, mesh: m, state: "move", target: 0, loot: 0, cd: 0, bob: Math.random() * 6, dead: 0, foe: null });
    }
    muster(b) {
      let t = B[b.type].def, n = Math.min(8, t.knights + (b.lv || 1) - 1), c = this.world.center(b);
      for (let i = 0; i < n; i++) {
        let m = new ft(hwUnitGeo("knight"), Gt.plain);
        (m.position.set(c.x + (i % 3) * 0.22 - 0.22, 0.02, c.z + 0.9 + Math.floor(i / 3) * 0.2), m.scale.setScalar(HW_SC), this.root.add(m));
        let k = this.lvK(b);
        this.knights.push({ home: b.id, hx: c.x, hz: c.z + 0.8, hp: t.khp * k, max: t.khp * k, dmg: t.kdmg * k, x: m.position.x, z: m.position.z, mesh: m, foe: null, bob: Math.random() * 6, dead: 0 });
      }
    }
    alive() {
      return this.units.filter((u) => !u.dead);
    }
    update(dt) {
      let a = this.active;
      if (!a) return;
      if (!this.live()) return this.stop(!0);
      ((a.t += dt), (this.sndT -= dt));
      for (; a.queue.length && a.queue[0].at <= a.t;) this.spawn(a.queue.shift());
      ((a.fieldT = (a.fieldT || 0) - dt), a.fieldT <= 0 && ((a.fieldT = 2.5), (this.dirty = !0)), this.dirty && this.field());
      for (let u of this.units) this.stepUnit(u, dt);
      for (let k of this.knights) this.stepKnight(k, dt);
      this.shoot(dt);
      this.stepShots(dt);
      this.traps();
      ((this.units = this.units.filter((u) => !(u.dead && u.dead > 1.2 && (this.root.remove(u.mesh), !0)))), (this.knights = this.knights.filter((k) => !(k.dead && k.dead > 1.2 && (this.root.remove(k.mesh), !0)))));
      let left = a.queue.length + this.alive().length;
      (left === 0 ? this.end(!0) : a.t > HW_RAID.maxTime && this.end(!1));
    }
    // a sound never stops the fight
    snd(f) {
      try { f(); } catch (e) {}
    }
    face(m, dx, dz) {
      (dx || dz) && (m.rotation.y = Math.atan2(dx, dz));
    }
    stepUnit(u, dt) {
      if (u.dead) return ((u.dead += dt), u.mesh.scale.set(HW_SC, HW_SC * Math.max(0.05, 1 - u.dead), HW_SC), void (u.mesh.position.y = -0.02 * u.dead));
      ((u.bob += dt * 9), (u.cd -= dt));
      let w = this.world, m = u.mesh;
      // an archer stops to shoot a knight in reach
      if (u.k === "archer") {
        let best = null, bd = u.u.range;
        for (let k of this.knights) if (!k.dead) { let d = Math.hypot(k.x - u.x, k.z - u.z); d < bd && ((bd = d), (best = k)); }
        if (best) { this.face(m, best.x - u.x, best.z - u.z); u.cd <= 0 && ((u.cd = u.u.reload), this.arrow(u.x, u.z, 0.22, best, u.u.shot, !0)); return; }
      }
      // a knight in his way: they fight
      if (u.foe && (u.foe.dead || Math.hypot(u.foe.x - u.x, u.foe.z - u.z) > 0.45)) u.foe = null;
      if (!u.foe) for (let k of this.knights) if (!k.dead && Math.hypot(k.x - u.x, k.z - u.z) < 0.32) { u.foe = k; break; }
      if (u.foe) { (this.face(m, u.foe.x - u.x, u.foe.z - u.z), this.hitKnight(u.foe, u.u.dps * dt), (m.position.y = 0.02 + Math.abs(Math.sin(u.bob)) * 0.015)); return; }
      if (u.state === "attack") {
        let b = w.buildings.get(u.target);
        if (!b || b.removed || b.burnt || b.stage < 4) { ((u.state = "move"), (u.target = 0)); }
        else {
          let c = w.center(b);
          this.face(m, c.x - u.x, c.z - u.z);
          let hp = (this.hp.get(b.id) ?? this.hpOf(b)) - u.u.dps * dt * (this.active.test ? 1 : 1);
          (this.hp.set(b.id, hp), (m.position.y = 0.02 + Math.abs(Math.sin(u.bob * 1.3)) * 0.03));
          (this.flashT -= dt) <= 0 && ((this.flashT = 0.35), Ge.dust(u.x + (c.x - u.x) * 0.5, 0.12, u.z + (c.z - u.z) * 0.5));
          hp <= 0 && this.wreck(b, u);
          return;
        }
      }
      // walk down the map toward the nearest building they want
      let { tx, tz } = this.tileOf(u.x, u.z), d = this.dist, here = tx >= 0 && tz >= 0 && tx < ye && tz < cn ? d[tz * ye + tx] : 1e9;
      let bx = tx, bz = tz, bv = here;
      for (let k = 0; k < 8; k++) {
        let nx = tx + [1, -1, 0, 0, 1, 1, -1, -1][k], nz = tz + [0, 0, 1, -1, 1, -1, 1, -1][k];
        if (nx < 0 || nz < 0 || nx >= ye || nz >= cn) continue;
        let v = d[nz * ye + nx];
        if (k >= 4) v += 0.01;
        v < bv && ((bv = v), (bx = nx), (bz = nz));
      }
      if (bx === tx && bz === tz) {
        // lost (the city closed every way): ride at the nearest building they can see
        let best = null, bd = 1e9;
        for (let b of w.buildings.values()) if (this.goal(b)) { let c = w.center(b), dd = Math.hypot(c.x - u.x, c.z - u.z); dd < bd && ((bd = dd), (best = b)); }
        if (!best) return;
        let c = w.center(best);
        if (bd < Math.max(best.w, best.d) * 0.5 + 0.35) return ((u.state = "attack"), void (u.target = best.id));
        return this.move(u, c.x, c.z, dt);
      }
      let j = bz * ye + bx, occ = w.occ[j];
      if (occ > 0) {
        let b = w.buildings.get(occ);
        if (b && (this.goal(b) || (B[b.type].def && B[b.type].def.role === "wall" && !b.burnt))) {
          let p = this.worldOf(bx, bz);
          if (Math.hypot(p.x - u.x, p.z - u.z) < 0.85) return ((u.state = "attack"), void (u.target = b.id));
          return this.move(u, p.x, p.z, dt);
        }
      }
      let p = this.worldOf(bx, bz);
      this.move(u, p.x, p.z, dt);
    }
    move(u, x, z, dt) {
      let dx = x - u.x, dz = z - u.z, L = Math.hypot(dx, dz);
      if (L < 1e-4) return;
      let s = Math.min(L, u.u.speed * dt);
      ((u.x += (dx / L) * s), (u.z += (dz / L) * s), u.mesh.position.set(u.x, 0.02 + Math.abs(Math.sin(u.bob)) * 0.02, u.z), this.face(u.mesh, dx, dz));
    }
    stepKnight(k, dt) {
      if (k.dead) return ((k.dead += dt), k.mesh.scale.set(HW_SC, HW_SC * Math.max(0.05, 1 - k.dead), HW_SC));
      k.bob += dt * 9;
      let home = this.world.buildings.get(k.home);
      if (!home || home.burnt || home.removed) return this.hitKnight(k, 1e9);
      if (k.foe && k.foe.dead) k.foe = null;
      if (!k.foe) {
        let best = null, bd = 9;
        for (let u of this.units) if (!u.dead) { let d = Math.hypot(u.x - k.x, u.z - k.z) + 0.5 * Math.hypot(u.x - k.hx, u.z - k.hz); d < bd && ((bd = d), (best = u)); }
        k.foe = best;
      }
      let tx = k.foe ? k.foe.x : k.hx, tz = k.foe ? k.foe.z : k.hz, dx = tx - k.x, dz = tz - k.z, L = Math.hypot(dx, dz);
      if (k.foe && L < 0.3) return (this.face(k.mesh, dx, dz), this.hitUnit(k.foe, k.dmg * dt, !1), void (k.mesh.position.y = 0.02 + Math.abs(Math.sin(k.bob * 1.3)) * 0.03));
      if (L > 0.05) {
        let s = Math.min(L, 1.25 * dt);
        ((k.x += (dx / L) * s), (k.z += (dz / L) * s), k.mesh.position.set(k.x, 0.02 + Math.abs(Math.sin(k.bob)) * 0.02, k.z), this.face(k.mesh, dx, dz));
      }
    }
    hitKnight(k, v) {
      if (k.dead) return;
      ((k.hp -= v), k.hp <= 0 && ((k.dead = 1e-3), Ge.sparks(k.x, 0.15, k.z)));
    }
    hitUnit(u, v, show = !0) {
      if (u.dead) return;
      if (((u.hp -= v), show && Ge.sparks(u.x, 0.16, u.z), u.hp > 0)) return;
      let a = this.active;
      ((u.dead = 1e-3), a && ((a.killed += 1), (a.bounty += u.u.bounty), u.loot && ((a.back += u.loot), (a.loot -= u.loot), (u.loot = 0))), Ge.dust(u.x, 0.05, u.z));
    }
    // the towers, the catapults and the fort pick their targets
    shoot(dt) {
      let w = this.world, live = this.alive();
      if (!live.length) return;
      for (let b of w.buildings.values()) {
        let t = B[b.type], role = b.type === "fort" ? "fort" : t.def && t.def.role;
        if ((role !== "tower" && role !== "catapult" && role !== "fort") || !this.working(b)) continue;
        let cd = (this.cd.get(b.id) || 0) - dt;
        if (cd > 0) { this.cd.set(b.id, cd); continue; }
        let c = w.center(b), k = this.lvK(b),
          range = role === "fort" ? 5.2 : t.def.range + 0.3 * ((b.lv || 1) - 1), min = role === "catapult" ? t.def.min : 0;
        if (role === "catapult") {
          let best = null, bs = 0;
          for (let u of live) {
            let d = Math.hypot(u.x - c.x, u.z - c.z);
            if (d > range || d < min) continue;
            let n = 0;
            for (let v of live) Math.hypot(v.x - u.x, v.z - u.z) < t.def.splash && n++;
            n + (u.k === "chief" ? 2 : 0) > bs && ((bs = n), (best = u));
          }
          if (!best) { this.cd.set(b.id, 0.3); continue; }
          (this.cd.set(b.id, t.def.reload), this.stone(c.x, c.z, best.x + (Math.random() - 0.5) * 0.2, best.z + (Math.random() - 0.5) * 0.2, t.def.dmg * k, t.def.splash));
          continue;
        }
        let best = null, bd = range;
        for (let u of live) { let d = Math.hypot(u.x - c.x, u.z - c.z); d < bd && ((bd = d), (best = u)); }
        if (!best) { this.cd.set(b.id, 0.25); continue; }
        let dmg = role === "fort" ? 24 : t.def.dmg * k, rel = role === "fort" ? 0.8 : t.def.reload / (1 + 0.12 * ((b.lv || 1) - 1));
        (this.cd.set(b.id, rel), this.arrow(c.x, c.z, role === "fort" ? 1.0 : 0.95 + 0.12 * ((b.lv || 1) - 1), best, dmg, !1));
      }
    }
    arrow(x, z, y, foe, dmg, atKnight) {
      let m = new ft(hwUnitGeo("arrow"), Gt.plain);
      (m.position.set(x, y, z), this.root.add(m));
      let d = Math.hypot(foe.x - x, foe.z - z);
      (this.shots.push({ m, kind: "arrow", x0: x, z0: z, y0: y, foe, dmg, atKnight, t: 0, dur: Math.max(0.12, d / 9) }), this.sndT <= 0 && ((this.sndT = 0.12), this.snd(() => Z.noise(2200 + Math.random() * 600, 1.4, 0.07, 0.03))));
    }
    stone(x, z, tx, tz, dmg, r) {
      let m = new ft(hwUnitGeo("stone"), Gt.plain);
      (m.position.set(x, 0.7, z), this.root.add(m), this.shots.push({ m, kind: "stone", x0: x, z0: z, x1: tx, z1: tz, dmg, r, t: 0, dur: 1.1 }), this.snd(() => Z.cannon()));
    }
    stepShots(dt) {
      for (let s of this.shots) {
        s.t += dt;
        let f = Math.min(1, s.t / s.dur);
        if (s.kind === "arrow") {
          let tx = s.foe.x, tz = s.foe.z, x = s.x0 + (tx - s.x0) * f, z = s.z0 + (tz - s.z0) * f, y = s.y0 + (0.12 - s.y0) * f + Math.sin(f * Math.PI) * 0.25;
          (s.m.position.set(x, y, z), s.m.lookAt(tx, 0.12, tz));
          f >= 1 && ((s.done = !0), s.atKnight ? this.hitKnight(s.foe, s.dmg) : this.hitUnit(s.foe, s.dmg));
        } else {
          let x = s.x0 + (s.x1 - s.x0) * f, z = s.z0 + (s.z1 - s.z0) * f, y = 0.7 * (1 - f) + Math.sin(f * Math.PI) * 1.6;
          if ((s.m.position.set(x, y, z), f >= 1)) {
            s.done = !0;
            for (let u of this.units) if (!u.dead) { let d = Math.hypot(u.x - s.x1, u.z - s.z1); d < s.r && this.hitUnit(u, s.dmg * (1 - (0.5 * d) / s.r), !1); }
            (Ge.dust(s.x1, 0.05, s.z1), Ge.sparks(s.x1, 0.1, s.z1));
          }
        }
      }
      for (let s of this.shots) s.done && this.root.remove(s.m);
      this.shots = this.shots.filter((s) => !s.done);
    }
    traps() {
      let w = this.world;
      for (let b of this.defs("trap")) {
        if (b.sp || b.stage < 4) continue;
        let c = w.center(b), t = B[b.type].def, hit = !1;
        for (let u of this.units) if (!u.dead && Math.hypot(u.x - c.x, u.z - c.z) < 0.45) { hit = !0; break; }
        if (!hit) continue;
        b.sp = 1;
        for (let u of this.units) if (!u.dead && Math.hypot(u.x - c.x, u.z - c.z) < t.r) this.hitUnit(u, t.dmg * this.lvK(b), !1);
        (Ge.sparks(c.x, 0.08, c.z), Ge.dust(c.x, 0.05, c.z), this.snd(() => Z.cannon()));
      }
    }
    // a building brought down: gutted like after a fire, a shop or a storage looted, a wall left as rubble
    wreck(b, u) {
      let w = this.world, t = B[b.type], c = w.center(b), a = this.active;
      (this.hp.delete(b.id), (this.dirty = !0));
      ((b.burnt = 1), (b.raid = 1), (b.res = 0), (b.upg = null), (b.smokeUntil = w.simTime + 30));
      let loot = 0;
      if (t.kind === "com" || b.type === "storage" || b.type === "market" || b.type === "mall") loot = Math.min(Math.max(0, Math.floor(w.money)), Math.round((180 + 120 * (b.lv || 1)) * b.w * b.d));
      loot > 0 && ((w.money -= loot), (u.loot += loot), (a.loot += loot));
      (a.lost.push(b.id), w.buffs.push({ x: gl(c.x), z: gl(c.z), r: 3, pts: -5, until: Math.round(w.simTime + 24 * Ue), sad: 1 }), w.emit("burnt", b), Ge.dust(c.x, 0.2, c.z));
      t.def && t.def.role === "wall" ? ve("الغزاة كسروا قطعة من السور", "warn") : yi(b, loot ? `الغزاة خربوا ${t.name} ونهبوا ${M(loot)} ريال` : `الغزاة خربوا ${t.name}`, "bad");
      he = !0;
    }
    // the wave is over: either every raider is down, or the time ran out and the rest rode off with what they took
    end(won) {
      let a = this.active, s = this.st, w = this.world;
      if (!a) return;
      // they rode off having broken nothing and taken nothing: that is a wave held off too
      won = won || (a.lost.length === 0 && a.loot <= 0 && a.killed > 0);
      let fled = this.alive().length + a.queue.length, mul = 1 + 0.06 * (a.n - 1), bounty = Math.round(a.bounty * mul * (a.test ? 0.5 : 1)),
        gems = won ? (a.test ? 1 : 2 + Math.floor(a.n / 2) + (a.n % 5 === 0 ? 5 : 0)) : 0;
      ((w.money += bounty + a.back), (w.gems = (w.gems || 0) + gems));
      let rearm = 0;
      for (let b of this.defs("trap")) b.sp && ((rearm += Math.round(B[b.type].def.rearm * (b.lv || 1))), (b.sp = 0));
      ((w.money -= rearm), (s.kills += a.killed), (s.stolen += Math.max(0, a.loot)), (s.back += a.back), (s.bounty += bounty));
      a.test || ((s.wave = a.n), won ? s.won++ : s.lost++, (s.best = Math.max(s.best, won ? a.n : 0)), (s.next = w.day + HW_RAID.gap), (s.alerted = !1));
      s.last = { n: a.n, won: !!won, killed: a.killed, total: a.total, lost: a.lost.length, loot: Math.max(0, a.loot), back: a.back, bounty, gems, rearm, day: w.day, test: !!a.test };
      let msg = won
        ? `صدّيت الغزاة! ${M(a.killed)} غازي طاحوا · +${M(bounty)} ريال${gems ? ` و${gems === 1 ? "جوهرة" : M(gems) + " جواهر"}` : ""}${a.back ? ` · رجّعنا ${M(a.back)} من المنهوب` : ""}${a.lost.length ? ` · تخرّب ${M(a.lost.length)} مبنى` : ""}`
        : `انسحب ${M(fled)} من الغزاة${a.loot > 0 ? ` ومعهم ${M(a.loot)} ريال` : ""} · طاح منهم ${M(a.killed)}${a.lost.length ? ` · تخرّب ${M(a.lost.length)} مبنى رمّمه` : ""}`;
      (won ? (this.snd(() => Z.applause()), lt.addXp && lt.addXp(10 + 2 * a.n)) : this.snd(() => Z.error()), C.toast(msg, won ? "good" : "warn"), ve(msg, won ? "good" : "warn"), rearm && ve(`جهّزنا الفخاخ من جديد بـ ${M(rearm)} ريال`, "money"));
      won && !a.test && w.buffs.push({ x: 0, z: 0, r: 99, pts: 3, until: Math.round(w.simTime + 24 * Ue) });
      this.clear();
      he = !0;
    }
    stop(silent) {
      this.active && (silent || ve("انتهى الهجوم", "tip"), this.clear());
    }
    clear() {
      for (let o of [...this.units, ...this.knights, ...this.shots]) this.root.remove(o.mesh || o.m);
      ((this.units = []), (this.knights = []), (this.shots = []), (this.active = null), this.hp.clear(), this.cd.clear(), (this.dirty = !0));
    }
    // where the fight is, for the camera
    focus() {
      let l = this.alive();
      if (!l.length) return null;
      let x = 0, z = 0;
      for (let u of l) ((x += u.x), (z += u.z));
      return { x: x / l.length, z: z / l.length };
    }
    // the bar under the top row: the warning before, the fight during
    bar() {
      let s = this.st, a = this.active, w = this.world;
      if (!this.live()) return null;
      if (a) {
        let left = a.queue.length + this.alive().length, sec = Math.max(0, Math.ceil(HW_RAID.maxTime - a.t));
        return { fight: !0, text: `⚔ باقي ${M(left)} من ${M(a.total)} غازي · ${M(sec)} ث` };
      }
      if (s.alerted && w.day === s.next) return { fight: !1, text: `⚠ غزاة جايين ${HW_DIRS[s.dir].from} الساعة ٥ العصر` };
      return null;
    }
    // the section in «شؤون البلدية»
    view() {
      let s = this.st, w = this.world;
      if (!s.on) return '<div class="cv-sec"><h3>وضع الدفاع <span>مقفل</span></h3><p>شغّله من الإعدادات: غزاة الصحراء يهجمون كل كم يوم وتحصّن مدينتك بالأسوار والأبراج.</p></div>';
      let p = this.plan(), pw = this.power(), ratio = p.strength ? pw / p.strength : 9, cls = ratio >= 1.2 ? "ok" : ratio >= 0.7 ? "mid" : "low",
        days = Math.max(0, s.next - w.day), when = this.active ? "الهجوم شغّال الحين" : days === 0 ? (s.alerted ? "اليوم الساعة ٥ العصر" : "اليوم") : days === 1 ? "بكرة" : `بعد ${Dy(days)}`;
      let h = `<div class="cv-sec df"><h3>الدفاع <span>الموجة الجاية ${M(p.n)} · ${when}</span></h3>`;
      h += `<div class="df-vs ${cls}"><div><b>${M(pw)}</b><small>قوة دفاعك</small></div><i>ضد</i><div><b>${M(p.strength)}</b><small>قوة الغزاة الجايين (${M(p.list.length)})</small></div></div>`;
      h += `<p>${ratio >= 1.2 ? "دفاعك يكفي إن شاء الله." : ratio >= 0.7 ? "متقارب: زيد برج أو فخاخ عند مداخل المدينة." : "دفاعك ضعيف: ابنِ أبراج حراسة وأسوار من تبويب «دفاع»."}</p>`;
      let l = s.last;
      l && (h += `<p class="df-last">آخر هجوم${l.test ? " (تجربة)" : ""}: ${l.won ? "صدّيته" : "انسحبوا"} · طاح ${M(l.killed)} من ${M(l.total)}${l.lost ? ` · تخرّب ${M(l.lost)}` : ""}${l.loot ? ` · نهبوا ${M(l.loot)}` : ""}</p>`);
      h += `<p>صدّيت ${M(s.won)} وانسحبوا ${M(s.lost)} · غنائمك ${M(s.bounty)} ريال · طاح ${M(s.kills)} غازي</p>`;
      h += `<button type="button" class="btn wide" data-civ="raidtest" ${this.active ? "disabled" : ""}>جرّب دفاعك الحين بموجة تجربة</button></div>`;
      return h;
    }
    // the details in a defence building's sheet
    info(b) {
      let t = B[b.type], d = t.def, k = this.lvK(b), lv = b.lv || 1, row = (a, v) => `<dt>${a}</dt><dd>${v}</dd>`, h = '<dl class="kv">';
      d.role === "tower" && (h += row("المدى", `${vl.format(d.range + 0.3 * (lv - 1))} مربعات`) + row("قوة السهم", M(Math.round(d.dmg * k))) + row("سرعة الرمي", `سهم كل ${vl.format(d.reload / (1 + 0.12 * (lv - 1)))} ثانية`));
      d.role === "catapult" && (h += row("المدى", `من ${vl.format(d.min)} إلى ${vl.format(d.range + 0.3 * (lv - 1))} مربعات`) + row("قوة الحجر", `${M(Math.round(d.dmg * k))} على كل اللي حوله`));
      d.role === "barracks" && (h += row("الفرسان", M(Math.min(8, d.knights + lv - 1))) + row("قوة الفارس", M(Math.round(d.kdmg * k))));
      d.role === "trap" && (h += row("قوة الانفجار", M(Math.round(d.dmg * k))) + row("الحالة", b.sp ? "انفجر، ينجهز بعد الهجوم" : "جاهز"));
      d.hp && (h += row("الصمود", M(this.hpOf(b))));
      d.role !== "wall" && d.role !== "trap" && (h += row("وظائف", M(ii(b))) + row("مصاريف التشغيل", `${M(Zc(b))} ريال بالساعة`));
      return h + "</dl>" + (this.st.on ? "" : '<p class="hint">وضع الدفاع مقفل: شغّله من الإعدادات عشان يجون الغزاة.</p>');
    }
  }
