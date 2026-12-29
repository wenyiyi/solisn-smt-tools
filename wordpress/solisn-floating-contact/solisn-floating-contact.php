<?php
/**
 * Plugin Name: Solisn Floating Contact
 * Description: Standalone floating Email and WhatsApp buttons.
 * Version: 1.0.2
 */
defined('ABSPATH') || exit;
add_action('wp_enqueue_scripts', function () {
    wp_enqueue_style('solisn-floating-contact', plugins_url('contact.css', __FILE__), [], '1.0.3');
    wp_enqueue_script('solisn-floating-contact', plugins_url('contact.js', __FILE__), [], '1.0.4', true);
});
add_action('wp_footer', function () {
    ?>
    <div class="solisn-floating-stack">
<a class="solisn-floating-email" href="<?php echo esc_url(home_url('/contact/#fffe8a25')); ?>" aria-label="Email Us"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg><span aria-hidden="true">Email Us</span></a>
<a class="solisn-si-trigger" href="https://wa.me/8613509672600" target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp">
      <svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.198.297-.767.966-.94 1.164-.174.199-.347.223-.644.075-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.199-.298.298-.496.099-.199.05-.372-.025-.52-.074-.15-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.508-.173-.009-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.693.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.29.173-1.413-.074-.124-.272-.199-.569-.348M12 21.8a9.8 9.8 0 0 1-5-1.37l-.36-.214-3.72.976.993-3.624-.234-.373A9.8 9.8 0 1 1 12 21.8M12 0A12 12 0 0 0 1.64 18.02L0 24l6.14-1.61A12 12 0 1 0 12 0"/></svg>
    <span class="solisn-wa-tooltip" aria-hidden="true">Chat on WhatsApp</span>
    </a>
    </div>
    <?php
});

