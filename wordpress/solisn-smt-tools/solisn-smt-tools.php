<?php
/**
 * Plugin Name: Solisn SMT Tools
 * Description: Free SMT capacity and equipment inspection tools.
 * Version: 2.2.4
 * Author: Solisn
 * License: MIT
 */
if (!defined('ABSPATH')) exit;
add_action('wp_enqueue_scripts', function(){
 if (!is_singular('page')) return;
 $p=get_queried_object();
 if (!$p || (!has_shortcode($p->post_content,'solisn_capacity') && !has_shortcode($p->post_content,'solisn_inspection') && !has_shortcode($p->post_content,'solisn_hub'))) return;
 wp_enqueue_style('solisn-smt-tools',plugins_url('tools.css',__FILE__),array(),'2.2.1');
 wp_enqueue_script('solisn-smt-tools',plugins_url('tools.js',__FILE__),array(),'2.2.4',true);
});
add_shortcode('solisn_capacity',function(){return '<div class="solisn-tool">'.file_get_contents(__DIR__.'/capacity.html').'</div>';});
add_shortcode('solisn_inspection',function(){return '<div class="solisn-tool">'.file_get_contents(__DIR__.'/inspection.html').'</div>';});

add_shortcode('solisn_hub',function(){return '<div class="solisn-hub">'.file_get_contents(__DIR__.'/hub.html').'</div>';});

add_action('wp_head',function(){if(!is_page(array(2749,2750)))return;$id=get_queried_object_id();$data=array('@context'=>'https://schema.org','@type'=>'SoftwareApplication','name'=>get_the_title($id),'url'=>get_permalink($id),'applicationCategory'=>'BusinessApplication','operatingSystem'=>'Web browser','softwareVersion'=>'2.2.1','offers'=>array('@type'=>'Offer','price'=>'0','priceCurrency'=>'USD'),'publisher'=>array('@type'=>'Organization','name'=>'Solisn','url'=>home_url('/')));echo '<script type="application/ld+json">'.wp_json_encode($data,JSON_HEX_TAG|JSON_HEX_AMP).'</script>';});

add_action('init',function(){
 register_post_type('solisn_feedback',array('labels'=>array('name'=>'SMT Feedback','singular_name'=>'Tool Feedback'),'public'=>false,'show_ui'=>true,'show_in_menu'=>true,'menu_icon'=>'dashicons-feedback','supports'=>array('title','editor'),'capability_type'=>'post','capabilities'=>array('edit_posts'=>'manage_options','edit_others_posts'=>'manage_options','publish_posts'=>'manage_options','read_private_posts'=>'manage_options','edit_post'=>'manage_options','delete_post'=>'manage_options','read_post'=>'manage_options','create_posts'=>'do_not_allow'),'map_meta_cap'=>false));
});
add_action('rest_api_init',function(){
 register_rest_route('solisn/v1','/feedback',array('methods'=>'POST','permission_callback'=>'__return_true','callback'=>function($r){
 $origin=$r->get_header('origin');if($origin && untrailingslashit($origin)!==untrailingslashit(home_url()))return new WP_Error('origin','Invalid origin.',array('status'=>403));
 $v=$r->get_json_params();if(!is_array($v)||strlen($r->get_body())>12000)return new WP_Error('invalid','Invalid submission.',array('status'=>400));
 foreach(array('tool','kind','message','email','website') as $k){if(isset($v[$k])&&!is_string($v[$k]))return new WP_Error('invalid','Invalid field.',array('status'=>400));}
 if(!empty($v['website']))return new WP_Error('spam','Submission rejected.',array('status'=>400));
 $tool=$v['tool']??'';$kind=$v['kind']??'';$msg=sanitize_textarea_field($v['message']??'');$email=sanitize_email($v['email']??'');
 if(!in_array($tool,array('capacity','inspection','hub'),true)||!in_array($kind,array('helpful','not_helpful','bug','accuracy','usability','feature','new_tool','other'),true)||strlen($msg)>4000||(!in_array($kind,array('helpful','not_helpful'),true)&&strlen(trim($msg))<3)||(!empty($v['email'])&&!is_email($email)))return new WP_Error('invalid','Please check your feedback.',array('status'=>400));
 $key='solisn_fb_'.substr(hash_hmac('sha256',$_SERVER['REMOTE_ADDR']??'unknown',wp_salt('nonce')),0,32);$count=(int)get_transient($key);if($count>=8)return new WP_Error('limit','Too many submissions. Try again later.',array('status'=>429));set_transient($key,$count+1,HOUR_IN_SECONDS);
 $id=wp_insert_post(array('post_type'=>'solisn_feedback','post_status'=>'private','post_title'=>$tool.' / '.$kind,'post_content'=>$msg),true);if(is_wp_error($id)||!$id)return new WP_Error('save','Unable to save feedback.',array('status'=>500));
 foreach(array('tool'=>$tool,'kind'=>$kind,'email'=>$email,'workflow'=>'New','version'=>'2.2.1') as $k=>$val)update_post_meta($id,'_solisn_'.$k,$val);
 if(!in_array($kind,array('helpful','not_helpful'),true)){$sent=wp_mail(array('ewen.liu@smtmachinepro.com','sales@smtmachinepro.com'),'Solisn SMT Tools feedback: '.$tool.' / '.$kind,$msg."\nEmail: ".$email."\nReview: ".admin_url('post.php?post='.$id.'&action=edit'));update_post_meta($id,'_solisn_mail', $sent?'accepted':'failed');}
 return new WP_REST_Response(array('saved'=>true),201);
 }));
});
add_action('add_meta_boxes_solisn_feedback',function(){add_meta_box('solisn_feedback_details','Feedback details',function($post){wp_nonce_field('solisn_feedback_status','solisn_feedback_nonce');foreach(array('tool','kind','email','version','mail') as $k)echo '<p>'.esc_html(ucfirst($k)).': '.esc_html(get_post_meta($post->ID,'_solisn_'.$k,true)).'</p>';echo '<label>Status <select name="solisn_workflow">';foreach(array('New','In Progress','Resolved') as $s)echo '<option '.selected(get_post_meta($post->ID,'_solisn_workflow',true),$s,false).'>'.esc_html($s).'</option>';echo '</select></label>';},'solisn_feedback','side');});
add_action('save_post_solisn_feedback',function($id){if(!current_user_can('manage_options')||!isset($_POST['solisn_feedback_nonce'])||!wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['solisn_feedback_nonce'])),'solisn_feedback_status'))return;$s=sanitize_text_field(wp_unslash($_POST['solisn_workflow']??''));if(in_array($s,array('New','In Progress','Resolved'),true))update_post_meta($id,'_solisn_workflow',$s);});
add_action('wp_enqueue_scripts',function(){if(!wp_script_is('solisn-smt-tools','enqueued'))return;wp_enqueue_script('solisn-feedback',plugins_url('feedback.js',__FILE__),array(),'2.2.4',true);wp_localize_script('solisn-feedback','solisnFeedback',array('endpoint'=>rest_url('solisn/v1/feedback')));},20);

// Load the shared analytics helper first when enabled; tools remain independent for excluded users.
add_action('wp_enqueue_scripts', function () {
    if (!wp_script_is('solisn-analytics','enqueued')) return;
    $scripts = wp_scripts();
    foreach (array('solisn-smt-tools','solisn-feedback') as $handle) {
        if (isset($scripts->registered[$handle]) && !in_array('solisn-analytics', $scripts->registered[$handle]->deps, true)) {
            $scripts->registered[$handle]->deps[] = 'solisn-analytics';
        }
    }
}, 30);
