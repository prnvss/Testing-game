<?php
/** The home page is the store itself. */

defined( 'ABSPATH' ) || exit;
store_studio_theme_core()->send_store( store_studio_theme_design(), 0, home_url( '/' ) );
