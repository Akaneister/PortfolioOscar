/* Lys araignées en ASCII 3D, dessinés en direct derrière l'accueil.
   Le défilement fait s'évaporer les caractères un par un. */
(() => {
	const canvas = document.querySelector('.hero-ascii');
	if (!canvas) return;
	const hero = canvas.parentElement;
	const title = hero.querySelector('.hero-title');
	const sub = hero.querySelector('.hero-sub');
	const ctx = canvas.getContext('2d');
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

	const RAMP = "`.':,-~;=+*<>?|)ltfjrxnuvczXYUJCLQ0OZmwqpdbkhao#MW&8%B@$";
	const PETAL = ['#ffc68a', '#ffb263', '#ff9d3d', '#ff8a1f', '#fb7606', '#e86200'];
	const STEM = ['#bccb94', '#a3b472', '#8b9f57', '#70843c'];
	const TIP = ['#c94a00'];
	const INK = [...PETAL, ...STEM, ...TIP];

	const rand = (seed) => () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
	const smooth = (v) => v * v * (3 - 2 * v);
	const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
	const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

	// ---- Géométrie : quelques étapes du bouton à la fleur ouverte
	const STEPS = 6, NU = 58, NV = 7, NS = 84, LIGHT = norm([-0.35, 0.6, 0.72]);
	function model(seed) {
		const r = rand(seed), petals = [];
		for (let j = 0; j < 6; j++) {
			const az = Math.PI * 2 * j / 6 + (r() - .5) * .4, el = .35 + r() * .4;
			const a = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
			const e1 = norm(cross(a, [0, 1, 0])), e2 = cross(e1, a);
			for (let k = 0; k < 6; k++) {
				const t = Math.PI * k / 3 + (r() - .5) * .36, c = Math.cos(t), s = Math.sin(t);
				petals.push({ a, r: [0, 1, 2].map((i) => c * e1[i] + s * e2[i]), q: [r(), r(), r(), r()], fil: k % 2 === 0 });
			}
		}
		const count = petals.length * NU * NV + petals.length / 2 * (NS + 5);
		const lum = new Float32Array(count), kind = new Uint8Array(count), keys = [];
		for (let step = 0; step < STEPS; step++) {
			const b = step / (STEPS - 1), size = .3 + .7 * b, P = new Float32Array(count * 3);
			let n = 0;
			const put = (x, y, z, l, k) => { P[n * 3] = x; P[n * 3 + 1] = y; P[n * 3 + 2] = z; if (b === 1) { lum[n] = l; kind[n] = k; } n++; };
			for (const { a, r: d, q, fil } of petals) {
				const side = norm(cross(a, d));
				let c = a.map((v) => v * .2 * size);
				const len = (1.12 + .3 * q[2]) * size / NU;
				for (let i = 0; i < NU; i++) {
					const u = i / (NU - 1), th = .12 + b * (.42 + (.75 + .35 * q[0]) * u + (1.7 + .9 * q[0]) * u ** 4);
					const ct = Math.cos(th), st = Math.sin(th), T = a.map((v, m) => ct * v + st * d[m]);
					c = c.map((v, m) => v + T[m] * len);
					const N = cross(T, side), w = .074 * size * Math.sin(Math.PI * Math.max(u, .02) ** .62) ** .8;
					for (let m = 0; m < NV; m++) {
						const v = m / (NV - 1) * 2 - 1, wave = .026 * size * Math.sin(u * 17 + q[3] * 6) * v * Math.abs(v);
						const nn = norm([0, 1, 2].map((o) => N[o] + side[o] * v * .55));
						const l = (.3 + .85 * Math.abs(nn[0] * LIGHT[0] + nn[1] * LIGHT[1] + nn[2] * LIGHT[2]) ** 1.8 + .2 * Math.abs(v) ** 3) * (.7 + .4 * u);
						put(c[0] + side[0] * v * w + N[0] * wave, c[1] + side[1] * v * w + N[1] * wave, c[2] + side[2] * v * w + N[2] * wave, l, 0);
					}
				}
				if (!fil) continue;
				const o1 = norm([a[0] * .75 + d[0] * .62, a[1] * .75 + d[1] * .31, a[2] * .75 + d[2] * .62]);
				const o2 = norm([a[0] * .5 + d[0] * .28, 1.25 + a[1] * .5 + d[1] * .28, a[2] * .5 + d[2] * .28]);
				let p = a.map((v) => v * .2 * size);
				const ls = (1.35 + .35 * q[3]) * size * b / NS;
				for (let i = 0; i < NS; i++) {
					const m = (i / (NS - 1)) ** 1.25, D = norm(o1.map((v, o) => v * (1 - m) + o2[o] * m));
					p = p.map((v, o) => v + D[o] * ls);
					put(p[0], p[1], p[2], .62 + .25 * i / NS, 0);
				}
				for (let i = -2; i <= 2; i++) put(p[0] + i * .016, p[1], p[2], 1, 2);
			}
			keys.push(P);
		}
		return { count, lum, kind, keys };
	}
	const MODELS = [model(101), model(207), model(318)];

	// x (part de la largeur), hauteur totale visée, plan, modèle, départ
	const WIDE = [
		[.095, .64, 3, 0, .1], [.235, .42, 2, 1, .5], [.375, .36, 3, 2, .7], [.5, .3, 2, 1, 1.1],
		[.63, .36, 3, 0, .9], [.765, .36, 2, 2, 1.3], [.905, .47, 3, 1, 1.1],
	];
	const NARROW = [[.17, .38, 3, 0, .1], [.52, .3, 2, 2, .5], [.85, .37, 3, 1, .8]];

	let W, H, CW, CH, GW, GH, SW, SH, dpr, atlas, flowers, zb, lb, kb, R1, R2, R3, dust;
	function layout() {
		W = hero.clientWidth; H = hero.clientHeight;
		const small = W < 700;
		dpr = Math.min(devicePixelRatio || 1, 2);
		CW = small ? 4 : 5; CH = small ? 7 : 8;
		canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
		GW = Math.ceil(W / CW); GH = Math.ceil(H / CH); SW = GW * 2; SH = GH * 2;
		zb = new Float32Array(SW * SH); lb = new Float32Array(SW * SH); kb = new Uint8Array(SW * SH);
		const r = rand(5), cells = GW * GH;
		R1 = Float32Array.from({ length: cells }, r); R2 = Float32Array.from({ length: cells }, r); R3 = Float32Array.from({ length: cells }, r);
		dust = Array.from({ length: small ? 14 : 34 }, () => [r(), r(), r(), r()]);

		// Planche de caractères : une ligne par couleur
		atlas = document.createElement('canvas');
		const aw = Math.ceil(CW * dpr) + 2, ah = Math.ceil(CH * dpr) + 2;
		atlas.width = aw * RAMP.length; atlas.height = ah * INK.length; atlas.cw = aw; atlas.ch = ah;
		const g = atlas.getContext('2d');
		g.font = `700 ${CH * .98 * dpr}px Menlo, Consolas, "DejaVu Sans Mono", monospace`;
		g.textAlign = 'center'; g.textBaseline = 'middle';
		INK.forEach((c, y) => { g.fillStyle = c; [...RAMP].forEach((s, x) => g.fillText(s, (x + .5) * aw, (y + .5) * ah)); });

		// Aucune fleur ne passe sur le nom ni sur le sous-titre
		const box = (el) => { let x = 0, y = 0, n = el; while (n && n !== hero) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };
		const t = box(title), s = box(sub), range = document.createRange();
		range.selectNodeContents(title);
		const tw = Math.min(t.w, range.getBoundingClientRect().width * 1.08), left = W / 2 - tw / 2, right = W / 2 + tw / 2;
		const free = H - (s.y + s.h) - 14;
		flowers = (small ? NARROW : WIDE).map(([x, h, layer, m, t0], i) => {
			let total = h * H, S = total / 3;
			if (x * W + S * 1.15 > left && x * W - S * 1.15 < right) total = Math.min(total, free * (.72 + .28 * (layer / 3)));
			S = Math.min(total / 3, W * (small ? .19 : .1));
			return { x: x * W, S, head: total - S * 1.6, layer, m: MODELS[m], t0, ph: i * 1.7, yaw: i * 2.1 };
		}).sort((a, b) => a.layer - b.layer);
	}

	function plot(x, y, z, l, k) {
		const i = (x / CW * 2) | 0, j = (y / CH * 2) | 0;
		if (x < 0 || y < 0 || i >= SW || j >= SH) return;
		const n = j * SW + i;
		if (z > zb[n]) { zb[n] = z; lb[n] = l; kb[n] = k; }
	}

	function draw(t, p) {
		zb.fill(-1e9); lb.fill(0);
		for (const f of flowers) {
			const grow = still ? 1 : 1 - (1 - clamp((t - f.t0) / 2)) ** 3;
			const open = still ? 1 : smooth(clamp((t - f.t0 - .9) / 3));
			if (grow <= 0) continue;
			const fog = [0, .5, .85, 1][f.layer], zf = f.layer * 1e4, S = f.S;
			const wind = still ? 0 : (.05 * Math.sin(.9 * t + f.ph) + .022 * Math.sin(2.1 * t + f.ph * 2)) * S;
			const lean = Math.sin(f.ph * 3) * .16 * S;
			const hx = f.x + lean * grow + wind * 2.2 * grow, hy = H - f.head * grow;
			const tw = Math.max(CW * .55, S * .024), n = Math.ceil(f.head * grow / (CH / 2));
			for (let i = 0; i <= n; i++) {
				const q = i / n, x = f.x + (lean * Math.sin(q * 1.57) + wind * 2.2 * q * q) * grow;
				for (let o = -1; o <= 1; o++) plot(x + o * tw * .5, H - q * f.head * grow, zf - S * .3, (.5 + o * .22) * fog, 1);
			}
			if (open <= 0) continue;
			const pos = open * (STEPS - 1), k0 = Math.min(pos | 0, STEPS - 2), mix = pos - k0;
			const A = f.m.keys[k0], B = f.m.keys[k0 + 1], yaw = f.yaw + (still ? 0 : .5 * Math.sin(.16 * t + f.ph)), c = Math.cos(yaw), s = Math.sin(yaw);
			const { lum, kind, count } = f.m;
			for (let i = 0, j = 0; i < count; i++, j += 3) {
				const x = A[j] + (B[j] - A[j]) * mix, y = A[j + 1] + (B[j + 1] - A[j + 1]) * mix, z = A[j + 2] + (B[j + 2] - A[j + 2]) * mix;
				const rz = z * c - x * s, d = .7 + .55 * rz;
				plot(hx + (x * c + z * s) * S + wind * y * .6, hy - (y - rz * .16) * S, zf + rz * S, lum[i] * (d < .2 ? .2 : d > 1.1 ? 1.1 : d) * fog, kind[i]);
			}
		}

		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		const edge = W < 700 ? 6 : 9;
		const { cw, ch } = atlas, last = RAMP.length - 1, tick = still ? 0 : (t * 5) | 0;
		const stamp = (ink, glyph, x, y, alpha, scale) => {
			ctx.globalAlpha = alpha;
			ctx.drawImage(atlas, glyph * cw, ink * ch, cw, ch, x * dpr, y * dpr, cw * scale, ch * scale);
		};
		for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
			const cell = gy * GW + gx;
			let cover = 0, sum = 0, peak = 0, k = 0, gap = 0;
			for (let o = 0; o < 4; o++) {
				const n = (gy * 2 + (o >> 1)) * SW + gx * 2 + (o & 1);
				if (zb[n] < -1e8) continue;
				let l = lb[n];
				// un pétale passe devant : on éclaircit celui de derrière pour les détacher
				const near = Math.max(zb[n - 1] ?? -1e9, zb[n + 1] ?? -1e9, zb[n - SW] ?? -1e9, zb[n + SW] ?? -1e9);
				if (near - zb[n] > edge) { gap++; l *= .5; }
				cover++; sum += l; if (l > peak) { peak = l; k = kb[n]; }
			}
			let g, ink;
			if (cover) {
				if (gap > 2) continue;
				g = clamp((sum / cover * .65 + peak * .35) * (.7 + .3 * Math.sqrt(cover / 4)) * 1.12);
				ink = k === 2 ? INK.length - 1 : k === 1 ? 6 + Math.min(3, (g * 5) | 0) : Math.min(5, (g * 7.6) | 0);
			} else {
				// terre clairsemée au pied des tiges
				const depth = (gy - GH + 6) / 6;
				if (depth <= 0 || R1[cell] > depth * .42 * (still ? 1 : clamp(t * 1.2 - Math.abs(gx / GW - .5) * 1.5))) continue;
				g = .12 + R2[cell] * .3; ink = (R3[cell] * 3) | 0;
			}
			const flick = ((R3[cell] * 97 + tick * (R1[cell] < .16 ? 1 : 0)) % 7 | 0) - 3;
			let glyph = clamp((cover ? 14 + g ** .8 * (last - 17) + flick : 3 + g * last * .7 + flick) | 0, 0, last), x = gx * CW, y = gy * CH, alpha = 1, scale = 1;
			if (p > 0) {
				// évaporation : le sol et les tiges d'abord, puis les fleurs, chacun à son rythme
				const low = clamp((H - y) / (H * .5));
				const from = !cover ? .05 * R2[cell] : k === 1 ? .01 + .12 * low + .05 * R1[cell] : .03 + .07 * gy / GH + .13 * R1[cell];
				const q = clamp((p - from) / (!cover ? .07 : k === 1 ? .12 : .21));
				if (q >= 1) continue;
				// fondu qui remonte depuis le bas : aucune coupure nette sous les fleurs
				alpha = smooth(clamp((H - y - CH) / Math.min(H * .34, p * H * 1.5)));
				if (alpha < .02) continue;
				if (q > 0) {
					const e = q * q * (1.6 - .6 * q), up = 90 + 210 * R2[cell];
					y -= e * up;
					x += e * (46 * Math.sin(y * .017 + t * .7 + R3[cell] * 2.4) + 70 * (R3[cell] - .5));
					alpha *= (1 - q) ** 1.2; scale = 1 - .35 * q;
					glyph = (glyph * (1 - q * .85)) | 0;
				}
			}
			stamp(ink, glyph, x, y, alpha, scale);
		}
		if (!still) for (const [a, b, c, d] of dust) {
			const life = (b + t * (.02 + .03 * c)) % 1, y = H - life * H * .55;
			const alpha = Math.sin(Math.PI * life) * .75 * clamp(t / 3 - 1) * clamp(1 - p * 3);
			if (alpha > .02) stamp(2 + (d * 4 | 0), 8 + (c * 40 | 0), a * W + 26 * Math.sin(t * .5 + d * 9), y, alpha, 1);
		}
		ctx.globalAlpha = 1;
	}

	const target = () => still ? 0 : clamp(scrollY / (hero.offsetHeight || 1));
	let p = target(), start = 0, prev = 0, raf = 0, visible = true, gap = 32, cost = 0;
	function loop(now) {
		raf = requestAnimationFrame(loop);
		if (now - prev < gap) return;
		start ||= now;
		p += (target() - p) * (1 - Math.exp(-(now - (prev || now)) / 130));
		if (Math.abs(target() - p) < .0005) p = target();
		prev = now;
		const a = performance.now();
		draw((now - start) / 1000, p);
		cost += (performance.now() - a - cost) * .1;
		gap = cost > 30 ? 80 : cost > 20 ? 48 : 32; // allège sur les appareils lents
	}
	const run = () => {
		cancelAnimationFrame(raf); raf = 0;
		if (still) draw(9, 0);
		else if (visible && !document.hidden) raf = requestAnimationFrame(loop);
	};
	layout(); run();
	document.fonts?.ready.then(() => { layout(); if (still) run(); });
	let wait;
	addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (hero.clientWidth !== W || Math.abs(hero.clientHeight - H) > 90) { layout(); run(); } }, 150); });
	document.addEventListener('visibilitychange', run);
	new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(hero);
})();
