/**
 * Plinth — Admin Shell JS.
 *
 * Handles tab switching, auto-save for every setting control, and toast
 * notifications.
 * Uses window.plinthAdmin for AJAX URL, nonce, slug, and i18n strings.
 *
 * The AJAX action name is {slug}_save_setting. The nonce name is
 * {slug}_plinth_nonce. These are separate from any domain-specific nonces
 * the consumer plugin uses for its own AJAX handlers.
 *
 * Exposes window.Plinth.showToast() and window.Plinth.ajaxPost() so the
 * consumer can reuse them for its own notifications and AJAX calls.
 */

( function () {
	'use strict';

	var config = window.plinthAdmin || {};
	var toastTimer = null;

	function ajaxPost( action, data ) {
		var formData = new FormData();
		formData.append( 'action', action );
		formData.append( '_ajax_nonce', config.nonce );

		Object.keys( data ).forEach( function ( key ) {
			formData.append( key, data[ key ] );
		} );

		return fetch( config.ajaxUrl, {
			method: 'POST',
			credentials: 'same-origin',
			body: formData,
		} ).then( function ( response ) {
			return response.json();
		} );
	}

	function showToast( message ) {
		var toast = document.getElementById( 'pln-toast' );
		var msgEl = document.getElementById( 'pln-toast__msg' );
		if ( ! toast ) {
			return;
		}

		if ( toastTimer ) {
			clearTimeout( toastTimer );
		}

		( msgEl || toast ).textContent = message;
		toast.classList.add( 'visible' );

		toastTimer = setTimeout( function () {
			toast.classList.remove( 'visible' );
			toastTimer = null;
		}, 3000 );
	}

	function initTabs() {
		var buttons = document.querySelectorAll( '.pln-nav__item[data-tab]' );
		var panels = document.querySelectorAll( '.pln-tab-panel' );

		function activateTab( name ) {
			buttons.forEach( function ( btn ) {
				btn.classList.toggle( 'active', btn.getAttribute( 'data-tab' ) === name );
			} );
			panels.forEach( function ( panel ) {
				panel.classList.toggle( 'active', panel.id === 'pln-tab-' + name );
			} );
		}

		buttons.forEach( function ( btn ) {
			btn.addEventListener( 'click', function () {
				var tab = btn.getAttribute( 'data-tab' );
				activateTab( tab );
				window.location.hash = '#' + tab;
			} );
		} );

		document.querySelectorAll( '[data-goto-tab]' ).forEach( function ( el ) {
			el.addEventListener( 'click', function () {
				var target = el.getAttribute( 'data-goto-tab' );
				activateTab( target );
				window.location.hash = '#' + target;
				window.scrollTo( 0, 0 );
			} );
		} );

		window.addEventListener( 'hashchange', function () {
			var hash = window.location.hash.replace( '#', '' );
			if ( hash && document.getElementById( 'pln-tab-' + hash ) ) {
				activateTab( hash );
				window.scrollTo( 0, 0 );
			}
		} );

		var wrap = document.querySelector( '.pln-wrap' );
		var defaultTab = wrap ? wrap.getAttribute( 'data-default-tab' ) : '';
		var hash = window.location.hash.replace( '#', '' );
		var tab = hash || defaultTab;

		if ( ! tab || ! document.getElementById( 'pln-tab-' + tab ) ) {
			tab = defaultTab;
		}

		if ( tab ) {
			activateTab( tab );
		}
	}

	function initToggles() {
		var saveAction = config.slug + '_save_setting';

		document.querySelectorAll( '.pln-setting .pln-toggle' ).forEach( function ( toggle ) {
			toggle.addEventListener( 'click', function () {
				if ( toggle.classList.contains( 'disabled' ) || toggle.disabled ) {
					return;
				}

				toggle.classList.toggle( 'on' );
				var isOn = toggle.classList.contains( 'on' );
				toggle.setAttribute( 'aria-checked', isOn ? 'true' : 'false' );

				var setting = toggle.getAttribute( 'data-setting' );

				ajaxPost( saveAction, { setting: setting, value: isOn ? 1 : 0 } )
					.then( function ( response ) {
						if ( ! response.success ) {
							toggle.classList.toggle( 'on' );
							toggle.setAttribute( 'aria-checked', ! isOn ? 'true' : 'false' );
							showToast( config.i18n.error );
							return;
						}
						showToast( config.i18n.saved );
					} )
					.catch( function () {
						toggle.classList.toggle( 'on' );
						toggle.setAttribute( 'aria-checked', ! isOn ? 'true' : 'false' );
						showToast( config.i18n.error );
					} );
			} );
		} );
	}

	function initSelects() {
		var saveAction = config.slug + '_save_setting';

		document.querySelectorAll( '.pln-setting__select[data-setting]' ).forEach( function ( select ) {
			select.addEventListener( 'change', function () {
				ajaxPost( saveAction, {
					setting: select.getAttribute( 'data-setting' ),
					value: select.value,
				} )
					.then( function ( response ) {
						if ( ! response.success ) {
							showToast( config.i18n.error );
							return;
						}
						showToast( config.i18n.saved );
					} )
					.catch( function () {
						showToast( config.i18n.error );
					} );
			} );
		} );
	}

	function saveSetting( setting, value ) {
		return ajaxPost( config.slug + '_save_setting', { setting: setting, value: value } )
			.then( function ( response ) {
				showToast( response.success ? config.i18n.saved : config.i18n.error );
				return response;
			} )
			.catch( function () {
				showToast( config.i18n.error );
				return { success: false };
			} );
	}

	function initTextInputs() {
		document.querySelectorAll( '.pln-setting__input[data-setting]' ).forEach( function ( input ) {
			var saved = input.value;

			// Enter saves without waiting for the field to lose focus.
			input.addEventListener( 'keydown', function ( event ) {
				if ( 'Enter' === event.key ) {
					event.preventDefault();
					input.blur();
				}
			} );

			input.addEventListener( 'change', function () {
				if ( input.readOnly || input.value === saved ) {
					return;
				}

				saveSetting( input.getAttribute( 'data-setting' ), input.value ).then( function ( response ) {
					if ( response.success ) {
						// Show the value as saved, e.g. a URL with https:// added.
						if ( response.data && 'string' === typeof response.data.value ) {
							input.value = response.data.value;
						}
						saved = input.value;
					} else {
						input.value = saved;
					}
				} );
			} );
		} );
	}

	function initColors() {
		document.querySelectorAll( '.pln-color' ).forEach( function ( wrap ) {
			var input = wrap.querySelector( '.pln-color__input' );
			var label = wrap.querySelector( '.pln-color__value' );
			var reset = wrap.querySelector( '.pln-color__reset' );
			var setting = input.getAttribute( 'data-setting' );
			var saved = input.value;

			function show( value ) {
				input.value = value;
				label.textContent = value;
			}

			// The picker fires input while dragging and change once it closes.
			input.addEventListener( 'input', function () {
				label.textContent = input.value;
			} );

			input.addEventListener( 'change', function () {
				saveSetting( setting, input.value ).then( function ( response ) {
					if ( response.success ) {
						saved = input.value;
						reset.hidden = false;
					} else {
						show( saved );
					}
				} );
			} );

			reset.addEventListener( 'click', function () {
				saveSetting( setting, '' ).then( function ( response ) {
					if ( response.success ) {
						// The server sends the default back, which may have changed since the page loaded.
						saved = ( response.data && response.data.value ) || wrap.getAttribute( 'data-default' ) || '#000000';
						show( saved );
						reset.hidden = true;
					}
				} );
			} );
		} );
	}

	function initImages() {
		document.querySelectorAll( '.pln-image' ).forEach( function ( wrap ) {
			var setting = wrap.getAttribute( 'data-setting' );
			var preview = wrap.querySelector( '.pln-image__preview' );
			var img = preview.querySelector( 'img' );
			var choose = wrap.querySelector( '.pln-image__choose' );
			var remove = wrap.querySelector( '.pln-image__remove' );
			var frame = null;

			function show( url ) {
				img.src = url || '';
				preview.hidden = ! url;
				remove.hidden = ! url;
				choose.textContent = url ? config.i18n.replace : config.i18n.chooseImage;
			}

			function save( value ) {
				saveSetting( setting, value ).then( function ( response ) {
					if ( response.success ) {
						show( response.data && response.data.url );
					}
				} );
			}

			choose.addEventListener( 'click', function () {
				if ( choose.disabled || ! window.wp || ! window.wp.media ) {
					return;
				}

				if ( ! frame ) {
					frame = window.wp.media( {
						title: wrap.getAttribute( 'data-title' ) || config.i18n.chooseImage,
						button: { text: config.i18n.useImage },
						library: { type: 'image' },
						multiple: false,
					} );

					frame.on( 'select', function () {
						save( frame.state().get( 'selection' ).first().get( 'id' ) );
					} );
				}

				frame.open();
			} );

			remove.addEventListener( 'click', function () {
				save( '' );
			} );
		} );
	}

	document.addEventListener( 'DOMContentLoaded', function () {
		initTabs();
		initToggles();
		initSelects();
		initTextInputs();
		initColors();
		initImages();
	} );

	window.Plinth = {
		ajaxPost: ajaxPost,
		showToast: showToast,
	};
} )();
