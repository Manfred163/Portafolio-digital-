/*
	Halcyonic by HTML5 UP
	html5up.net | @ajlkn
	Free for personal and commercial use under the CCA 3.0 license (html5up.net/license)
*/

(function($) {

	var $window = $(window),
		$body = $('body');

	// Breakpoints.
		breakpoints({
			xlarge:  [ '1281px',  '1680px' ],
			large:   [ '981px',   '1280px' ],
			medium:  [ '737px',   '980px'  ],
			small:   [ null,      '736px'  ]
		});

	// Nav.

		// Se insertan justo despues del enlace "Saltar al contenido" para un orden de Tab coherente.
			var $skip = $('.skip-link').first();

		// Title Bar.
			$(
				'<div id="titleBar">' +
					'<a href="#navPanel" class="toggle"></a>' +
					'<span class="title">' + $('#logo').html() + '</span>' +
				'</div>'
			)
				.insertAfter($skip.length ? $skip : $body.children().first());

			$body.addClass('has-titlebar');

		// Panel.
			$(
				'<div id="navPanel">' +
					'<nav aria-label="Men\u00fa principal">' +
						$('#nav').navList() +
					'</nav>' +
				'</div>'
			)
				.insertAfter($('#titleBar'))
				.panel({
					delay: 500,
					hideOnClick: true,
					hideOnEscape: true,
					hideOnSwipe: true,
					resetScroll: true,
					resetForms: true,
					side: 'left',
					target: $body,
					visibleClass: 'navPanel-visible'
				});

	// Mejoras de navegacion, accesibilidad y usabilidad.
	// JavaScript propio, sin dependencias nuevas.

		// Menu movil: nombre accesible y estado del boton.
			var $toggle = $('#titleBar .toggle').attr({
				'role': 'button',
				'aria-label': 'Menú',
				'aria-controls': 'navPanel',
				'aria-expanded': 'false'
			});

			// Los role="button" deben abrirse tambien con la barra espaciadora.
			$toggle.on('keydown', function(event) {

				if (event.key === ' ' || event.keyCode === 32) {
					event.preventDefault();
					this.click();
				}

			});

			var panelWasOpen = false;

			function syncPanelState() {

				var open = $body.hasClass('navPanel-visible'),
					active = document.activeElement;

				if (open === panelWasOpen)
					return;

				panelWasOpen = open;

				$toggle.attr('aria-expanded', open ? 'true' : 'false');

				if (open) {
					var first = document.querySelector('#navPanel .link');
					if (first)
						first.focus({ preventScroll: true });
				}
				else if (active && active.closest && active.closest('#navPanel'))
					$toggle.get(0).focus({ preventScroll: true });

			}

			if (window.MutationObserver)
				new MutationObserver(syncPanelState).observe(document.body, { attributes: true, attributeFilter: ['class'] });

		// Los enlaces vacios ("#") no deben saltar al inicio de la pagina.
			document.addEventListener('click', function(event) {

				var a = event.target.closest ? event.target.closest('a[href="#"]') : null;

				if (a)
					event.preventDefault();

			});

		// Seccion activa en el menu (IntersectionObserver).
			(function() {

				var items = [
						{ id: 'inicio',      el: document.getElementById('header') },
						{ id: 'habilidades', el: document.getElementById('habilidades') },
						{ id: 'proyectos',   el: document.getElementById('proyectos') },
						{ id: 'metodo',      el: document.getElementById('metodo') },
						{ id: 'sobre-mi',    el: document.getElementById('sobre-mi') },
						{ id: 'contacto',    el: document.getElementById('footer') }
					].filter(function(item) { return item.el; }),
					inView = {},
					atBottom = false,
					current = null,
					pinned = null,
					spy = null,
					navH = -1,
					timer = null;

				if (!('IntersectionObserver' in window) || !items.length)
					return;

				function setActive(id) {

					current = id;

					Array.prototype.forEach.call(document.querySelectorAll('#nav a, #navPanel .link'), function(a) {

						var on = (a.getAttribute('href') === '#' + id);

						a.classList.toggle('is-active', on);

						if (on)
							a.setAttribute('aria-current', 'true');
						else
							a.removeAttribute('aria-current');

					});

				}

				function update() {

					var id = pinned || (window.scrollY <= 0 ? 'inicio' : (atBottom ? 'contacto' : null));

					if (!id)
						items.forEach(function(item) {
							if (inView[item.id])
								id = item.id;
						});

					if (id && id !== current)
						setActive(id);

				}

				function build() {

					// Altura de la barra fija (cambia entre escritorio y movil).
						var h = parseInt(getComputedStyle(document.body).getPropertyValue('--nav-h'), 10) || 0;

						if (spy && h === navH)
							return;

						navH = h;

						if (spy)
							spy.disconnect();

						inView = {};

					// Franja de deteccion: justo debajo de la barra, hasta el 40 % de la ventana.
						spy = new IntersectionObserver(function(entries) {

							entries.forEach(function(entry) {
								items.forEach(function(item) {
									if (item.el === entry.target)
										inView[item.id] = entry.isIntersecting;
								});
							});

							update();

						}, { rootMargin: '-' + h + 'px 0px -60% 0px', threshold: 0 });

						items.forEach(function(item) {
							spy.observe(item.el);
						});

				}

				build();

				// Al hacer clic en un enlace interno, esa seccion queda activa hasta que la persona vuelva a desplazarse.
					document.addEventListener('click', function(event) {

						var a = event.target.closest ? event.target.closest('a[href^="#"]') : null,
							href = a ? a.getAttribute('href') : null,
							id = href ? href.slice(1) : '';

						if (!id || id === 'navPanel')
							return;

						pinned = items.some(function(item) { return item.id === id; }) ? id : null;
						update();

					}, true);

					function unpin() {

						if (pinned) {
							pinned = null;
							update();
						}

					}

					window.addEventListener('wheel', unpin, { passive: true });
					window.addEventListener('touchmove', unpin, { passive: true });

					window.addEventListener('keydown', function(event) {

						if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].indexOf(event.key) !== -1)
							unpin();

					});

					// Clic en la barra de desplazamiento (el destino es el elemento <html>).
					window.addEventListener('mousedown', function(event) {

						if (event.target === document.documentElement)
							unpin();

					});

				// Al final de la pagina, "Contacto" queda activo (se recalcula al desplazarse, sin depender de umbrales exactos).
					var ticking = false;

					function checkBottom() {

						var now = window.scrollY > 0 && (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2);

						ticking = false;

						if (now !== atBottom || window.scrollY <= 0) {
							atBottom = now;
							update();
						}

					}

					window.addEventListener('scroll', function() {

						if (!ticking) {
							ticking = true;
							window.requestAnimationFrame(checkBottom);
						}

					}, { passive: true });

					checkBottom();

				$window.on('resize', function() {
					window.clearTimeout(timer);
					timer = window.setTimeout(build, 150);
				});

			})();

		// Boton "Volver arriba".
			(function() {

				var btn = document.getElementById('back-to-top'),
					banner = document.getElementById('header');

				if (!btn || !banner || !('IntersectionObserver' in window))
					return;

				new IntersectionObserver(function(entries) {

					var e = entries[entries.length - 1];

					btn.classList.toggle('is-visible', !e.isIntersecting && e.boundingClientRect.bottom <= 0);

				}, { threshold: 0 }).observe(banner);

			})();

		// Visor de imagenes (lightbox).
			(function() {

				var imgRe = /\.(png|jpe?g|gif|webp|avif|svg)(\?.*)?$/i,
					links = [],
					root, imgEl, capEl, zoomBtn, closeBtn,
					opener = null,
					inertIds = ['page-wrapper', 'titleBar', 'navPanel', 'back-to-top'];

				// Enlaces que apuntan a una imagen dentro de los proyectos.
					Array.prototype.forEach.call(document.querySelectorAll('#proyectos a[href]'), function(a) {

						var href = a.getAttribute('href');

						if (href.charAt(0) === '#' || a.target === '_blank' || !imgRe.test(href))
							return;

						a.classList.add('has-lightbox');
						a.setAttribute('aria-haspopup', 'dialog');
						links.push(a);

					});

				if (!links.length)
					return;

				function captionFor(a) {

					var custom = a.getAttribute('data-caption'),
						img = a.querySelector('img'),
						section = a.closest('section'),
						title = section ? section.querySelector('h2') : null,
						label = (a.textContent || '').replace(/\s+/g, ' ').trim();

					if (custom)
						return custom;

					if (img && img.alt)
						return img.alt;

					return (title ? title.textContent.trim() + ' — ' : '') + label;

				}

				function setInert(on) {

					inertIds.forEach(function(id) {

						var el = document.getElementById(id);

						if (!el)
							return;

						if (on)
							el.setAttribute('inert', '');
						else
							el.removeAttribute('inert');

					});

				}

				function setZoom(on) {

					var scroller = root.querySelector('.lightbox-scroll');

					root.classList.toggle('is-zoomed', on);

					if (on) {
						scroller.setAttribute('tabindex', '0');
						scroller.setAttribute('role', 'region');
						scroller.setAttribute('aria-label', 'Imagen ampliada');
					}
					else {
						scroller.removeAttribute('tabindex');
						scroller.removeAttribute('role');
						scroller.removeAttribute('aria-label');
					}

					zoomBtn.textContent = on ? 'Ajustar' : 'Ampliar';
					zoomBtn.setAttribute('aria-label', on ? 'Ajustar la imagen a la pantalla' : 'Ampliar la imagen a tamaño real');

					if (!on) {
						root.querySelector('.lightbox-scroll').scrollTop = 0;
						root.querySelector('.lightbox-scroll').scrollLeft = 0;
					}

				}

				function build() {

					root = document.createElement('div');
					root.className = 'lightbox';
					root.id = 'lightbox';
					root.hidden = true;
					root.setAttribute('role', 'dialog');
					root.setAttribute('aria-modal', 'true');
					root.setAttribute('aria-label', 'Visor de imagen');
					root.innerHTML =
						'<div class="lightbox-bar">' +
							'<button type="button" class="lightbox-btn" data-lb="zoom"></button>' +
							'<button type="button" class="lightbox-btn" data-lb="close" aria-label="Cerrar visor de imagen">Cerrar</button>' +
						'</div>' +
						'<figure class="lightbox-figure">' +
							'<div class="lightbox-scroll"><img alt="" /></div>' +
							'<figcaption></figcaption>' +
						'</figure>';

					document.body.appendChild(root);

					imgEl = root.querySelector('img');
					capEl = root.querySelector('figcaption');
					zoomBtn = root.querySelector('[data-lb="zoom"]');
					closeBtn = root.querySelector('[data-lb="close"]');

					zoomBtn.addEventListener('click', function() { setZoom(!root.classList.contains('is-zoomed')); });
					closeBtn.addEventListener('click', close);
					imgEl.addEventListener('click', function() { setZoom(!root.classList.contains('is-zoomed')); });

					// Clic fuera de la imagen: cerrar.
						root.addEventListener('click', function(event) {

							var t = event.target;

							if (t === root || t.classList.contains('lightbox-bar') || t.classList.contains('lightbox-figure'))
								close();

						});

				}

				function open(a) {

					if (!root)
						build();

					opener = a;

					var caption = captionFor(a);

					imgEl.alt = '';
					imgEl.src = a.getAttribute('href');
					capEl.textContent = caption;
					setZoom(false);

					root.hidden = false;
					document.documentElement.classList.add('lightbox-open');
					setInert(true);
					closeBtn.focus();

				}

				function close() {

					if (!root || root.hidden)
						return;

					root.hidden = true;
					imgEl.removeAttribute('src');
					document.documentElement.classList.remove('lightbox-open');
					setInert(false);

					if (opener && document.body.contains(opener))
						opener.focus();

					opener = null;

				}

				document.addEventListener('click', function(event) {

					if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
						return;

					var a = event.target.closest ? event.target.closest('a.has-lightbox') : null;

					if (!a)
						return;

					event.preventDefault();
					open(a);

				});

				document.addEventListener('keydown', function(event) {

					if (!root || root.hidden)
						return;

					if (event.key === 'Escape' || event.keyCode === 27) {
						event.preventDefault();
						close();
						return;
					}

					// Mantener el foco dentro del visor.
						if (event.key === 'Tab' || event.keyCode === 9) {

							var items = [zoomBtn, closeBtn, root.querySelector('.lightbox-scroll')].filter(function(el) {
									return el === zoomBtn || el === closeBtn || el.hasAttribute('tabindex');
								}),
								first = items[0], last = items[items.length - 1], active = document.activeElement;

							if (!root.contains(active)) {
								event.preventDefault();
								first.focus();
							}
							else if (event.shiftKey && active === first) {
								event.preventDefault();
								last.focus();
							}
							else if (!event.shiftKey && active === last) {
								event.preventDefault();
								first.focus();
							}

						}

				});

			})();

})(jQuery);