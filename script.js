(() => {
	const root = document.documentElement;
	const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

	// Apparitions au défilement : sans script, tout reste visible.
	if ('IntersectionObserver' in window && !reduced) {
		root.classList.add('js');
		const seen = new IntersectionObserver((entries) => {
			for (const e of entries) {
				if (!e.isIntersecting) continue;
				e.target.classList.add('in');
				seen.unobserve(e.target);
			}
		}, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });

		const groups = '.about-text > *, .about-contact, .section-title, .section-title + .muted, .timeline-item, .skill-group, .project-card';
		document.querySelectorAll(groups).forEach((el) => {
			const i = [...el.parentElement.children].indexOf(el);
			el.style.setProperty('--d', Math.min(i, 5) * 80 + 'ms');
			el.classList.add('reveal');
			seen.observe(el);
		});
		document.querySelectorAll('.timeline').forEach((el) => seen.observe(el));
	}

	// Rubrique active dans le menu
	const links = [...document.querySelectorAll('.nav-list a')];
	const targets = links.map((a) => document.querySelector(a.getAttribute('href')));
	let queued = false;
	const mark = () => {
		queued = false;
		let current = -1;
		targets.forEach((t, i) => {
			if (t.id !== 'contact' && t.getBoundingClientRect().top < innerHeight * 0.4) current = i;
		});
		links.forEach((a, i) => i === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
	};
	addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
	mark();

	// Fenêtres : Échap ou clic à côté pour fermer
	const overlays = [...document.querySelectorAll('.overlay')];
	const sync = () => overlays.forEach((o) => o.setAttribute('aria-hidden', String('#' + o.id !== location.hash)));
	const close = () => { if (overlays.some((o) => '#' + o.id === location.hash)) location.hash = 'projects'; };
	addEventListener('hashchange', sync);
	addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
	overlays.forEach((o) => o.addEventListener('click', (e) => { if (e.target === o) close(); }));
	sync();
})();
