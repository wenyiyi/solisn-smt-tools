<?php
/**
 * Plugin Name: Solisn SMT Tools Export
 * Description: Read-only snapshot for the Solisn SMT Tools release workflow.
 * Version: 1.0.0
 */
namespace Solisn\ToolsExport;

use Google\Site_Kit_Dependencies\Firebase\JWT\JWK;
use Google\Site_Kit_Dependencies\Firebase\JWT\JWT;

defined('ABSPATH') || exit;

const ENDPOINT = 'https://smtmachinepro.com/wp-json/solisn-tools/v1/snapshot';
const REPO = 'wenyiyi/solisn-smt-tools';

add_action('rest_api_init', function () {
    register_rest_route('solisn-tools/v1', '/snapshot', [
        'methods' => 'POST',
        'permission_callback' => __NAMESPACE__ . '\\authorize',
        'callback' => __NAMESPACE__ . '\\snapshot',
    ]);
});

function authorize($request) {
    $token = $request->get_header('x-solisn-oidc');
    if (!$token || strlen($token) > 12000 || substr_count($token, '.') !== 2) {
        return false;
    }
    if (!class_exists(JWT::class) || !class_exists(JWK::class)) {
        return new \WP_Error('jwt_unavailable', 'JWT library unavailable.', ['status' => 503]);
    }
    $issuer = 'https://token.actions.githubusercontent.com';
    $keys = get_transient('solisn_tools_oidc_keys');
    if (!$keys) {
        $result = wp_remote_get($issuer . '/.well-known/jwks', ['timeout' => 8, 'redirection' => 0]);
        $keys = json_decode(wp_remote_retrieve_body($result), true);
        if (wp_remote_retrieve_response_code($result) !== 200 || empty($keys['keys'])) {
            return new \WP_Error('keys_unavailable', 'Signing keys unavailable.', ['status' => 503]);
        }
        set_transient('solisn_tools_oidc_keys', $keys, 300);
    }
    try {
        $claims = JWT::decode($token, JWK::parseKeySet($keys));
    } catch (\Throwable $e) {
        return false;
    }
    return ($claims->iss ?? '') === $issuer
        && ($claims->aud ?? '') === ENDPOINT
        && ($claims->exp ?? 0) > time()
        && ($claims->repository ?? '') === REPO
        && (string) ($claims->repository_id ?? '') === '1493478495'
        && (string) ($claims->repository_owner_id ?? '') === '18476924'
        && ($claims->ref ?? '') === 'refs/heads/main'
        && ($claims->workflow_ref ?? '') === REPO . '/.github/workflows/sync.yml@refs/heads/main'
        && in_array($claims->event_name ?? '', ['schedule', 'workflow_dispatch', 'push'], true);
}

function snapshot() {
    $pages = [];
    $files = [];
    $error = new \WP_Error('incomplete', 'Incomplete public SMT tools snapshot.', ['status' => 409]);
    foreach ([2748, 2749, 2865, 2750, 3267, 3270, 3266, 3271] as $id) {
        $post = get_post($id);
        if (!$post || $post->post_type !== 'page' || $post->post_status !== 'publish'
            || $post->post_password !== '' || ($id !== 2748 && (int) $post->post_parent !== 2748)) {
            return $error;
        }
        $meta = [];
        foreach (['rank_math_title', 'rank_math_description', 'rank_math_focus_keyword'] as $key) {
            $value = get_post_meta($id, $key, true);
            if (is_string($value) && $value !== '') {
                $meta[$key] = $value;
            }
        }
        $source = $id === 2748 ? 'solisn-smt-tools/hub.html' : 'pages/' . $post->post_name . '.html';
        $pages[] = [
            'id' => $id, 'slug' => $post->post_name, 'url' => get_permalink($post),
            'title' => $post->post_title, 'excerpt' => $post->post_excerpt,
            'source' => $source, 'rankMath' => (object) $meta,
        ];
        $html = $post->post_content;
        if ($id === 2748) {
            // Only the live directory block. Later blocks include private form settings.
            $end = '<!-- /wp:html -->';
            $pos = strpos($html, $end);
            if ($pos === false || strpos($html, '<!-- wp:html -->') !== 0) {
                return $error;
            }
            $html = substr($html, 0, $pos + strlen($end));
        }
        if (preg_match('~<!--\s*wp:(?!html\s)|solisn-inquiry-modal-style|\[(?:contact-form|wpforms|gravityform)~i', $html)) {
            return $error;
        }
        $files[$source] = $html;
    }
    $plugins = [
        'solisn-smt-tools' => [
            'capacity.html', 'feedback.js', 'inspection.html', 'line-builder.js', 'line-catalog.php',
            'placement-models.js', 'planner.html', 'planner.js', 'professional-report.js',
            'solisn-smt-tools.php', 'tool-handoff.js', 'tool-sheets.css', 'tools.css', 'tools.js',
        ],
        'solisn-tool-schema' => ['solisn-tool-schema.php'],
        'solisn-floating-contact' => ['contact.css', 'contact.js', 'solisn-floating-contact.php'],
    ];
    foreach ($plugins as $plugin => $names) {
        $dir = WP_PLUGIN_DIR . '/' . $plugin;
        if (is_link($dir)) {
            return $error;
        }
        foreach ($names as $name) {
            $path = $dir . '/' . $name;
            if (!is_file($path) || is_link($path) || !is_readable($path) || filesize($path) > 524288) {
                return $error;
            }
            $files[$plugin . '/' . $name] = file_get_contents($path);
        }
    }
    return new \WP_REST_Response(['pages' => $pages, 'files' => $files], 200, ['Cache-Control' => 'private, no-store']);
}
