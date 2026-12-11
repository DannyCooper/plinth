# Plinth

A small framework for WordPress admin pages. Plinth gives a plugin or theme a full-page admin screen with sidebar navigation, tab panels, auto-saving settings toggles, toast notifications, and a set of UI components, without writing the scaffolding each time.

- **Requires:** WordPress 6.0+, PHP 7.0+
- **License:** GPL-2.0-or-later

## How bundling works

You copy Plinth into your plugin or theme. Many products can bundle it at once without conflicting, because the version is part of the namespace:

- Products on the **same** version (e.g. both `Plinth\V1_1_0`) share one set of classes. The second copy sees the classes already exist and skips declaring them. Both pages then load Plinth's CSS and JS from the first copy's folder, which is identical.
- Products on **different** versions (`Plinth\V1_1_0` and `Plinth\V1_2_0`) each load their own copy, side by side. Each product always runs the version it was tested with.

There's no bootstrap, no load-order rule and no build step. You never edit Plinth's files.

## Installation

1. Copy the contents of this repo into a folder in your plugin or theme, e.g. `lib/plinth/`.
2. Load it from your plugin's main file or your theme's `functions.php`:

   ```php
   require_once __DIR__ . '/lib/plinth/plinth.php';
   ```

3. At the top of each PHP file that uses Plinth, alias the version you bundled:

   ```php
   use Plinth\V1_1_0 as Plinth;
   ```

   From then on, refer to the classes as `Plinth\Shell`, `Plinth\Settings` and `Plinth\Components`.

## Quick start

```php
require_once __DIR__ . '/lib/plinth/plinth.php';

use Plinth\V1_1_0 as Plinth;

// Create Settings at load time, not when the page renders, so its AJAX
// save handler is registered on every admin request.
$acme_settings = new Plinth\Settings( 'acme', 'manage_options' );
$acme_settings->register(
	array(
		'acme_enable_cache' => array(
			'type'    => 'boolean',
			'default' => true,
			'label'   => __( 'Enable cache', 'acme' ),
			'desc'    => __( 'Cache results for faster page loads.', 'acme' ),
		),
		'acme_mode'         => array(
			'type'    => 'select',
			'default' => 'safe',
			'label'   => __( 'Mode', 'acme' ),
			'choices' => array(
				'safe' => __( 'Safe', 'acme' ),
				'fast' => __( 'Fast', 'acme' ),
			),
		),
	)
);

$acme_shell = new Plinth\Shell(
	array(
		'slug'     => 'acme',
		'title'    => __( 'Acme', 'acme' ),
		'version'  => ACME_VERSION,
		'settings' => $acme_settings,
		'tabs'     => array(
			'dashboard' => array(
				'label'    => __( 'Dashboard', 'acme' ),
				'icon'     => 'activity',
				'callback' => 'acme_render_dashboard',
			),
			'settings'  => array(
				'label'    => __( 'Settings', 'acme' ),
				'icon'     => 'settings',
				'type'     => 'settings',
				'title'    => __( 'Settings', 'acme' ),
				'desc'     => __( 'Choose how Acme behaves.', 'acme' ),
				'sections' => array(
					'general' => array(
						'label'    => __( 'General', 'acme' ),
						'settings' => array( 'acme_enable_cache', 'acme_mode' ),
					),
				),
			),
		),
	)
);

// Top-level menu page. Pass a parent slug, e.g. 'options-general.php', for a submenu.
$acme_shell->register_menu();

/**
 * Render the Dashboard tab.
 *
 * @param Plinth\Shell $shell Shell instance.
 */
function acme_render_dashboard( $shell ) {
	Plinth\Components::panel_header( __( 'Dashboard', 'acme' ), __( 'Everything at a glance.', 'acme' ) );

	Plinth\Components::stats_grid_open();
	Plinth\Components::stat_card( __( 'Items cached', 'acme' ), '1,204' );
	Plinth\Components::stats_grid_close();
}
```

Call `register_menu()` before the `admin_menu` action fires, e.g. at load time or on `init`.

## Shell configuration

| Key | Default | Description |
| --- | --- | --- |
| `slug` | `''` | Unique page slug. Also scopes the AJAX action, nonce, filters, asset handles and wrapper CSS class. **Required.** |
| `title` | `''` | Page and menu title. |
| `version` | `'1.0.0'` | Your product's version. Shown in the sidebar and used to cache-bust assets. |
| `icon` | `''` | Image URL shown in the sidebar header. Also used as the menu icon for top-level pages (a URL or a `dashicons-*` class). |
| `tabs` | `array()` | Tabs keyed by tab slug. See [Tabs](#tabs). |
| `default_tab` | first tab | Tab slug shown when the page opens. |
| `capability` | `'manage_options'` | Capability needed to see the page. |
| `nav_groups` | `null` | Optional grouped sidebar navigation. See [Grouped navigation](#grouped-navigation). |
| `help` | `null` | HTML shown at the bottom of the sidebar (passed through `wp_kses_post()`). |
| `after_tabs` | `null` | Callable that runs after the tab panels, e.g. to output a modal. Receives the Shell. |
| `settings` | new instance | A `Plinth\Settings` you created earlier. Pass one if the page has settings tabs. |

### Tabs

Each tab is either a **callback** tab that you render, or a **settings** tab that Plinth renders from your setting definitions.

```php
'tabs' => array(
	// You render this one. The callback receives the Shell.
	'dashboard' => array(
		'label'    => 'Dashboard',
		'icon'     => 'activity', // Optional. A built-in icon name.
		'count'    => 3,          // Optional. Badge shown in the sidebar.
		'callback' => 'acme_render_dashboard',
	),

	// Plinth renders this one.
	'settings'  => array(
		'label'    => 'Settings',
		'type'     => 'settings',
		'title'    => 'Settings',   // Optional panel heading.
		'desc'     => 'Intro text', // Optional panel description.
		'sections' => array(
			'general' => array(
				'label'    => 'General',
				'settings' => array( 'acme_enable_cache', 'acme_mode' ),
			),
		),
	),

	// A link in the sidebar, e.g. to your docs. Opens in a new tab and has no panel.
	'docs'      => array(
		'label' => 'Documentation',
		'icon'  => 'book',
		'url'   => 'https://example.com/docs',
	),
),
```

### Grouped navigation

By default the sidebar lists every tab in order. To group them under headings, pass `nav_groups`. Each item is `array( tab_slug, label, icon, count )`. A link tab's `url` is taken from its entry in `tabs`:

```php
'nav_groups' => array(
	array(
		'group' => 'Overview',
		'items' => array(
			array( 'dashboard', 'Dashboard', 'activity' ),
		),
	),
	array(
		'group' => 'Configure',
		'items' => array(
			array( 'settings', 'Settings', 'settings' ),
		),
	),
),
```

Each section heading on a settings tab has the id `pln-section-{section key}`, so you can link or scroll to it.

A group without a `group` label is separated from the one before it by a divider line.

## Settings

`Plinth\Settings` stores values, renders the controls on settings tabs, and saves changes over AJAX as soon as they're made.

```php
$settings = new Plinth\Settings( 'acme', 'manage_options' );
$settings->register( $definitions );

$settings->get( 'acme_mode' );         // Read a value, falling back to its default.
$settings->set( 'acme_mode', 'fast' ); // Write a value.
```

Create it at load time and pass it to the Shell through the `settings` key. If you only create it when the page renders, its AJAX handler won't exist when a save request arrives.

### Definition fields

| Field | Default | Description |
| --- | --- | --- |
| `type` | `'boolean'` | `'boolean'` (toggle), `'select'` (dropdown), `'text'`, `'url'`, `'color'` or `'image'`. See [Setting types](#setting-types). |
| `storage` | `'option'` | `'option'` stores with `update_option()`. `'theme_mod'` stores with `set_theme_mod()`. |
| `default` | `null` | Value returned when nothing is saved. |
| `label` | `''` | Setting name. |
| `desc` | `''` | Help text under the label. |
| `choices` | `array()` | For selects: `value => label`. Saved values must be one of these keys. |
| `disabled` | `false` | `true`, or a callable returning `true`, to show the control but block saving. |
| `placeholder` | `''` | For text and URL fields: hint text shown while the field is empty. |

The setting key is used as the option or theme mod name, so prefix it with your product's slug. You can also use a core option's name, such as `blogname`, to edit it from your page.

### Setting types

| Type | Control | Stored value |
| --- | --- | --- |
| `boolean` | Toggle switch. Saves on click. | `true` or `false` |
| `select` | Dropdown. Saves on change. | One of the `choices` keys |
| `text` | Text field. Saves when the field loses focus or on Enter. | Text, through `sanitize_text_field()` |
| `url` | URL field. Saves like `text`. `https://` is added when no scheme is given. | A URL, through `esc_url_raw()` |
| `color` | Color picker with a Reset button. Saves when the picker closes. | A hex color, e.g. `#1c82b8` |
| `image` | Media library picker with a preview and a Remove button. | An attachment ID |

Reset on a color, Remove on an image and emptying a URL field delete the stored value, so `get()` returns the default again. Plinth loads the media library on your page when any setting is an `image`.

### Changing setting markup

Two filters let you change a setting row without changing Plinth, e.g. to add a "Pro" badge. Both include your slug, so they only run for your page:

```php
// Filter the label HTML for one setting row.
add_filter( 'plinth_acme_setting_label', function ( $html, $key, $def ) {
	return $html;
}, 10, 3 );

// Filter the control HTML (toggle button or select).
add_filter( 'plinth_acme_setting_control', function ( $html, $key, $def ) {
	return $html;
}, 10, 3 );
```

## Components

Static helpers in `Plinth\Components` output consistent markup for use inside tab callbacks. Each one echoes HTML.

| Method | Output |
| --- | --- |
| `panel_header( $title, $description = '' )` | Tab heading and intro text. |
| `card( $title, $content = null, $options = '' )` | A card. `$content` is a callable or an HTML string. `$options` is header meta text, or an array of `header_meta`, `wrap_body` (default `true`) and `class`. |
| `card_close()` | Closes a card's markup when you output the body yourself. |
| `stats_grid_open()` / `stats_grid_close()` | Wrapper for a row of stat cards. |
| `stat_card( $label, $value, $meta = '' )` | A single statistic. |
| `recommendation_row( $severity, $icon, $title, $desc, $action = '', $badge_html = '' )` | A recommendation. `$severity` is `'low'`, `'medium'` or `'high'`. `$icon` is one of `check`, `package`, `zap`, `edit`, `type`, `clock` or `settings`, or empty to use the severity's default icon. |
| `diag_grid_open()` / `diag_grid_close()` | Wrapper for diagnostics rows. |
| `diagnostics_row( $key, $value )` | A label and value pair. |
| `diagnostics_status( $key, $label, $ok = true )` | A pass or fail status line. |
| `section_label( $label )` | A small heading inside a card. |
| `button( $label, $attrs = array() )` | A button. `$attrs` are HTML attributes. |

### Icons

Tabs and `$shell->icon()` accept names from the built-in set: `check`, `package`, `zap`, `clock`, `edit`, `upload`, `book`, `chevron-right`, `arrow-right`, `globe`, `trash`, `close`, `activity`, `type`, `adobe`, `settings`, `pulse`, `copy` and `life-buoy`.

Output one yourself with `$shell->icon( 'check', 16 )`, or add your own with `$shell->add_icon( 'star', '<path d="..."/>' )`, using the inner SVG elements only.

## Styling

Plinth's CSS only loads on your page. Your own stylesheet may load on other admin pages too, so scope every rule to your page's wrapper class, `pln-{slug}`. Otherwise you could restyle another product's Plinth page:

```css
/* Good: only affects the Acme page. */
.pln-acme .pln-card { border-radius: 12px; }

/* Bad: changes every Plinth page on the site. */
.pln-card { border-radius: 12px; }
```

To change colours, override Plinth's CSS custom properties on the same class:

```css
.pln-acme {
	--pln-brand: #bd3737;
	--pln-brand-hover: #a52f2f;
	--pln-brand-light: #f9eeee;
}
```

To load your own CSS or JS after Plinth's, depend on the handle `{slug}-plinth`:

```php
wp_enqueue_style( 'acme-admin', plugins_url( 'admin.css', __FILE__ ), array( 'acme-plinth' ), ACME_VERSION );
```

## JavaScript

Plinth exposes two helpers on your page:

```js
// Show a toast message.
window.Plinth.showToast( 'Saved' );

// POST to admin-ajax.php with Plinth's nonce. Resolves with the parsed JSON response.
window.Plinth.ajaxPost( 'acme_do_something', { id: 12 } ).then( function ( response ) {
	if ( response.success ) {
		window.Plinth.showToast( 'Done' );
	}
} );
```

`ajaxPost()` sends the `{slug}_plinth_nonce` nonce, so verify it in your handler:

```php
add_action( 'wp_ajax_acme_do_something', function () {
	check_ajax_referer( 'acme_plinth_nonce' );
	// ...
	wp_send_json_success();
} );
```

## Updating Plinth in your product

1. Copy the new release over your bundled copy.
2. Change the `use Plinth\V…` alias in each file that uses Plinth to the new version.
3. Test your admin page. Each version only changes when its namespace does, so a product is never upgraded by another product's copy.

## Releasing a new version of Plinth

**Any** code change needs a new version. If two different builds share one namespace, whichever copy loads first wins, and the other product silently runs code it wasn't built with.

1. Change the namespace line in `src/Components.php`, `src/Settings.php` and `src/Shell.php`, e.g. `namespace Plinth\V1_1_0;` → `namespace Plinth\V1_2_0;`. Keep all three the same.
2. Update the version examples in this README.
3. Tag the release, e.g. `git tag v1.2.0`.

Use underscores in the namespace (`V1_10_0`, not `V1100`), because a namespace part can't start with a number and underscores keep versions like 1.10.0 and 11.0.0 distinct.

## Known limitations

- Plinth's own strings ("Saved", "Something went wrong") use the `plinth` text domain, so your product's translations don't cover them.
- The JS globals `window.Plinth` and `window.plinthAdmin` are shared by every version. That's fine as long as only one Plinth page's assets load at a time, which is the default.
