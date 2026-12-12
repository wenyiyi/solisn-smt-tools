<?php
/**
 * Plugin Name: Solisn SMT Tools
 * Description: Free SMT capacity and equipment inspection tools.
 * Version: 2.0.2
 * Author: Solisn
 * License: MIT
 */
if (!defined('ABSPATH')) exit;
add_action('wp_enqueue_scripts', function(){
 if (!is_singular('page')) return;
 $p=get_queried_object();
 if (!$p || (!has_shortcode($p->post_content,'solisn_capacity') && !has_shortcode($p->post_content,'solisn_inspection') && !has_shortcode($p->post_content,'solisn_hub'))) return;
 wp_enqueue_style('solisn-smt-tools',plugins_url('tools.css',__FILE__),array(),'2.0.2');
 wp_enqueue_script('solisn-smt-tools',plugins_url('tools.js',__FILE__),array(),'2.0.2',true);
});
add_shortcode('solisn_capacity',function(){return '<div class="solisn-tool">'.file_get_contents(__DIR__.'/capacity.html').'</div>';});
add_shortcode('solisn_inspection',function(){return '<div class="solisn-tool">'.file_get_contents(__DIR__.'/inspection.html').'</div>';});

add_shortcode('solisn_hub',function(){return '<div class="solisn-hub">'.file_get_contents(__DIR__.'/hub.html').'</div>';});

add_action('wp_head',function(){if(!is_page(array(2749,2750)))return;$id=get_queried_object_id();$data=array('@context'=>'https://schema.org','@type'=>'SoftwareApplication','name'=>get_the_title($id),'url'=>get_permalink($id),'applicationCategory'=>'BusinessApplication','operatingSystem'=>'Web browser','softwareVersion'=>'2.0.2','offers'=>array('@type'=>'Offer','price'=>'0','priceCurrency'=>'USD'),'publisher'=>array('@type'=>'Organization','name'=>'Solisn','url'=>home_url('/')));echo '<script type="application/ld+json">'.wp_json_encode($data,JSON_HEX_TAG|JSON_HEX_AMP).'</script>';});
