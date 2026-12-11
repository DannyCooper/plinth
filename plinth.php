<?php
/**
 * Plinth — WordPress admin page framework.
 *
 * Several plugins and themes can bundle Plinth. The namespace holds the
 * version, so copies on the same version share one set of classes and
 * copies on different versions load side by side without clashing.
 *
 * Usage:
 *   1. Copy Plinth into a folder in your plugin or theme, unchanged (e.g.
 *      lib/plinth/), and require_once its plinth.php.
 *   2. Alias the version at the top of each file that uses Plinth:
 *      `use Plinth\V1_1_0 as Plinth;`, then write `new Plinth\Shell( ... )`.
 *      To update Plinth, copy the new release over it and change that alias.
 *   3. Create a Shell with your config (slug, title, tabs, etc.).
 *   4. Call register_menu() to add the page to the WordPress admin menu.
 *   5. Define tabs as 'callback' (you render) or 'type' => 'settings'
 *      (Plinth renders from your definitions).
 *
 * Releasing Plinth: any code change needs a new version in the namespace
 * line of src/Components.php, src/Settings.php, and src/Shell.php. Bump all
 * three together. Two different builds under one namespace share whichever
 * copy loads first, and the other copy's changes are silently ignored.
 *
 * CSS class names follow BEM: block, block__element, block--modifier.
 * All classes use the "pln-" prefix.
 *
 * The wrapper also gets a "pln-{slug}" class. Scope every consumer CSS rule
 * to it (e.g. `.pln-acme .pln-card`), so a stylesheet that loads on other
 * admin pages cannot restyle another product's Plinth page.
 *
 * See README.md for full documentation.
 *
 * @package Plinth
 */

require_once __DIR__ . '/src/Components.php';
require_once __DIR__ . '/src/Settings.php';
require_once __DIR__ . '/src/Shell.php';
