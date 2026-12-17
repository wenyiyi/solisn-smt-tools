<?php
/**
 * Plugin Name: Solisn Tool Schema
 * Description: Structured data for the three public SMT engineering tools.
 * Version: 1.0.2
 */
defined('ABSPATH') || exit;
add_filter('rank_math/json_ld', function($data) {
    if (!is_page() || !is_array($data)) return $data;
    $url = get_permalink(get_queried_object_id());
    $tools = array(
        '/smt-tools/capacity-calculator/' => array('SMT Capacity Calculator','Estimate SMT production line throughput and identify bottlenecks. Planning estimates are not guaranteed production rates.'),
        '/smt-tools/smt-line-configuration-planner/' => array('SMT Line Configuration Planner','Configure a preliminary SMT assembly line using production requirements and published catalog models. Compare nominal placement capacity, check listed PCB dimensions and export a preliminary equipment plan. Does not establish actual throughput or installation suitability.'),
        '/smt-tools/used-smt-inspection-checklist/' => array('Used SMT Equipment Inspection Checklist','Document machine identity, condition, safety checks, operating evidence and commercial terms before purchase. Does not replace OEM procedures or buyer acceptance.')
    );
    $path = wp_parse_url($url, PHP_URL_PATH);
    if (!isset($tools[$path])) return $data;
    foreach ($data as $node) {
        if (is_array($node) && array_intersect((array)($node['@type'] ?? array()), array('WebApplication','SoftwareApplication','WebPage'))) return $data;
    }
    list($name,$description) = $tools[$path];
    $org = home_url('/#organization');
    $data['solisn_tool'] = array('@type'=>'WebApplication','@id'=>$url.'#application','name'=>$name,'url'=>$url,'description'=>$description,'applicationCategory'=>'UtilitiesApplication','operatingSystem'=>'Web browser','publisher'=>array('@id'=>$org),'inLanguage'=>'en');
    $data['solisn_tool_page'] = array('@type'=>'WebPage','@id'=>$url.'#webpage','name'=>$name,'url'=>$url,'isPartOf'=>array('@id'=>home_url('/#website')),'publisher'=>array('@id'=>$org),'breadcrumb'=>array('@id'=>$url.'#breadcrumb'),'mainEntity'=>array('@id'=>$url.'#application'));
    return $data;
},99);
