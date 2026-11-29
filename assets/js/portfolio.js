/*
	Portafolio de datos — interacciones propias.
	JavaScript sin dependencias. Todo el contenido es visible sin JS;
	las animaciones se omiten si la persona pide menos movimiento.
*/

(function() {

	'use strict';

	var REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
		HAS_IO = 'IntersectionObserver' in window,
		COUNTER_MS = 1400,
		ROTATE_MS = 2600,
		TOAST_MS = 2400;

	function $all(selector, root) {
		return Array.prototype.slice.call((root || document).querySelectorAll(selector));
	}

	/** Formatea un entero con espacio fino como separador de miles (es-CR). */
	function formatNumber(n) {
		return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
	}

	// 1. Aparicion progresiva al desplazarse.
		(function reveal() {

			var items = $all('.reveal');

			if (REDUCED_MOTION || !HAS_IO || !items.length)
				return;

			document.documentElement.classList.add('js-reveal');

			var io = new IntersectionObserver(function(entries) {
				entries.forEach(function(entry) {
					if (entry.isIntersecting) {
						entry.target.classList.add('is-in');
						io.unobserve(entry.target);
					}
				});
			}, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

			items.forEach(function(el) { io.observe(el); });

		})();

	// 2. Contadores de los indicadores del banner.
		(function counters() {

			var els = $all('.kpi-value[data-count]');

			if (REDUCED_MOTION || !HAS_IO || !els.length)
				return;

			function animate(el) {

				var target = parseInt(el.getAttribute('data-count'), 10),
					start = null;

				if (!isFinite(target))
					return;

				el.setAttribute('aria-label', formatNumber(target));

				function step(ts) {
					if (start === null)
						start = ts;

					var t = Math.min((ts - start) / COUNTER_MS, 1),
						eased = 1 - Math.pow(1 - t, 3);

					el.textContent = formatNumber(target * eased);

					if (t < 1)
						window.requestAnimationFrame(step);
				}

				window.requestAnimationFrame(step);

			}

			var io = new IntersectionObserver(function(entries) {
				entries.forEach(function(entry) {
					if (entry.isIntersecting) {
						animate(entry.target);
						io.unobserve(entry.target);
					}
				});
			}, { threshold: 0.6 });

			els.forEach(function(el) { io.observe(el); });

		})();

	// 3. Palabra rotativa del titular (los lectores de pantalla leen una sola version fija).
		(function rotator() {

			var el = document.querySelector('.hero-rotator[data-words]');

			if (!el)
				return;

			var words = el.getAttribute('data-words').split('|').filter(Boolean),
				sr = document.createElement('span'),
				i = 0;

			sr.className = 'sr-only';
			sr.textContent = words[0];
			el.parentNode.insertBefore(sr, el);
			el.setAttribute('aria-hidden', 'true');

			if (REDUCED_MOTION || words.length < 2)
				return;

			window.setInterval(function() {

				if (document.hidden)
					return;

				el.classList.add('is-out');

				window.setTimeout(function() {
					i = (i + 1) % words.length;
					el.textContent = words[i];
					el.classList.remove('is-out');
				}, 320);

			}, ROTATE_MS);

		})();

	// 4. Filtro de proyectos por herramienta (chips y matriz).
		var applyFilter = (function projectFilter() {

			var chips = $all('.filter-bar .chip'),
				cols = $all('.project-col[data-tools]'),
				status = document.getElementById('filter-status'),
				matrixBtns = $all('.matrix-filter');

			function labelFor(filter) {
				var chip = chips.filter(function(c) { return c.getAttribute('data-filter') === filter; })[0];
				if (chip)
					return chip.textContent.trim();
				var btn = matrixBtns.filter(function(b) { return b.getAttribute('data-filter') === filter; })[0];
				return btn ? btn.textContent.trim() : filter;
			}

			function apply(filter) {

				var shown = 0;

				cols.forEach(function(col) {
					var tools = col.getAttribute('data-tools').split(/\s+/),
						match = filter === 'all' || tools.indexOf(filter) !== -1;

					col.hidden = !match;
					col.classList.toggle('is-filtered-in', match && filter !== 'all');

					if (match)
						shown++;
				});

				chips.forEach(function(c) {
					c.setAttribute('aria-pressed', c.getAttribute('data-filter') === filter ? 'true' : 'false');
				});

				matrixBtns.forEach(function(b) {
					b.classList.toggle('is-current', b.getAttribute('data-filter') === filter);
				});

				if (status)
					status.textContent = 'Mostrando ' + shown + ' de ' + cols.length + ' proyectos' +
						(filter === 'all' ? '' : ' · ' + labelFor(filter));

			}

			chips.forEach(function(chip) {
				chip.addEventListener('click', function() {
					apply(chip.getAttribute('data-filter'));
				});
			});

			matrixBtns.forEach(function(btn) {
				btn.addEventListener('click', function() {
					apply(btn.getAttribute('data-filter'));
					var target = document.getElementById('proyectos');
					if (target)
						target.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'start' });
				});
			});

			return apply;

		})();

	// 5. Matriz: resaltar fila y columna activas.
		(function matrixHighlight() {

			var table = document.getElementById('skill-matrix');

			if (!table)
				return;

			function clear() {
				$all('.is-hl-row, .is-hl-col', table).forEach(function(el) {
					el.classList.remove('is-hl-row', 'is-hl-col');
				});
			}

			function highlight(cell) {

				var row = cell.parentNode,
					index = Array.prototype.indexOf.call(row.children, cell);

				clear();

				if (row.parentNode.tagName === 'TBODY')
					row.classList.add('is-hl-row');

				if (index > 0)
					$all('tr', table).forEach(function(tr) {
						if (tr.children[index])
							tr.children[index].classList.add('is-hl-col');
					});

			}

			function onEnter(event) {
				var cell = event.target.closest ? event.target.closest('td, th') : null;
				if (cell && table.contains(cell))
					highlight(cell);
			}

			table.addEventListener('mouseover', onEnter);
			table.addEventListener('focusin', onEnter);
			table.addEventListener('mouseleave', clear);
			table.addEventListener('focusout', function(event) {
				if (!table.contains(event.relatedTarget))
					clear();
			});

			// Enlaces de columna: mostrar todos los proyectos para que el caso sea visible.
			$all('thead a', table).forEach(function(a) {
				a.addEventListener('click', function() {
					applyFilter('all');
				});
			});

		})();

	// 6. Pestañas del metodo de trabajo (patron WAI-ARIA tabs).
		(function tabs() {

			var list = document.querySelector('.process-steps[role="tablist"]');

			if (!list)
				return;

			var tabsEls = $all('[role="tab"]', list);

			function select(tab, focus) {

				tabsEls.forEach(function(t) {
					var on = t === tab,
						panel = document.getElementById(t.getAttribute('aria-controls'));

					t.setAttribute('aria-selected', on ? 'true' : 'false');
					t.tabIndex = on ? 0 : -1;

					if (panel)
						panel.hidden = !on;
				});

				list.style.setProperty('--step', tabsEls.indexOf(tab));

				if (focus)
					tab.focus();

			}

			tabsEls.forEach(function(tab) {
				tab.addEventListener('click', function() { select(tab, false); });
			});

			list.addEventListener('keydown', function(event) {

				var i = tabsEls.indexOf(document.activeElement),
					next = null;

				if (i === -1)
					return;

				switch (event.key) {
					case 'ArrowRight': case 'ArrowDown': next = tabsEls[(i + 1) % tabsEls.length]; break;
					case 'ArrowLeft': case 'ArrowUp': next = tabsEls[(i - 1 + tabsEls.length) % tabsEls.length]; break;
					case 'Home': next = tabsEls[0]; break;
					case 'End': next = tabsEls[tabsEls.length - 1]; break;
				}

				if (next) {
					event.preventDefault();
					select(next, true);
				}

			});

		})();

	// 7. Copiar correo con aviso.
		(function copyEmail() {

			var toast = document.getElementById('toast'),
				timer = null;

			function notify(msg) {
				if (!toast)
					return;
				toast.textContent = msg;
				toast.classList.add('is-visible');
				window.clearTimeout(timer);
				timer = window.setTimeout(function() { toast.classList.remove('is-visible'); }, TOAST_MS);
			}

			function fallbackCopy(text) {
				var ta = document.createElement('textarea');
				ta.value = text;
				ta.setAttribute('readonly', '');
				ta.style.position = 'fixed';
				ta.style.opacity = '0';
				document.body.appendChild(ta);
				ta.select();
				var ok = false;
				try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
				document.body.removeChild(ta);
				return ok;
			}

			$all('.copy-btn[data-copy]').forEach(function(btn) {

				btn.addEventListener('click', function() {

					var text = btn.getAttribute('data-copy'),
						done = function() { notify('Correo copiado al portapapeles'); btn.textContent = 'Copiado'; window.setTimeout(function() { btn.textContent = 'Copiar'; }, TOAST_MS); },
						fail = function() { notify('No se pudo copiar. Correo: ' + text); };

					if (navigator.clipboard && window.isSecureContext)
						navigator.clipboard.writeText(text).then(done, function() { if (fallbackCopy(text)) done(); else fail(); });
					else if (fallbackCopy(text))
						done();
					else
						fail();

				});

			});

		})();

	// 8. Barra de progreso de lectura.
		(function progress() {

			var bar = document.querySelector('.read-progress span'),
				ticking = false;

			if (!bar)
				return;

			function update() {
				var max = document.documentElement.scrollHeight - window.innerHeight,
					p = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
				bar.style.transform = 'scaleX(' + p + ')';
				ticking = false;
			}

			window.addEventListener('scroll', function() {
				if (!ticking) {
					ticking = true;
					window.requestAnimationFrame(update);
				}
			}, { passive: true });

			window.addEventListener('resize', update);
			update();

		})();

})();
