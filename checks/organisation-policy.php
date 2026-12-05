<?php
require __DIR__.'/../BACKEND/app/Support/LiveBoardAccountPolicy.php';
require __DIR__.'/../BACKEND/app/Support/LiveBoardOrganisation.php';
use App\Support\LiveBoardOrganisation as O;
$n=0;function ok($name,$v){global $n;if(!$v)throw new RuntimeException($name);echo 'PASS '.$name.PHP_EOL;$n++;}
$d=O::DEFAULTS;ok('defaults normalise',O::normalise($d)==$d);ok('trim name',O::normalise(array_replace($d,['name'=>' GMTO ']))['name']==='GMTO');
foreach(['name'=>' ','mark'=>'LONG','accent'=>'#ffffff','welcome'=>str_repeat('x',241),'help'=>str_repeat('x',401)] as $k=>$v){try{O::normalise(array_replace($d,[$k=>$v]));$bad=false;}catch(InvalidArgumentException){$bad=true;}ok('reject '.$k,$bad);}
foreach([['name'=>"name\nnew"],['welcome'=>"a\u{202e}b"],['mark'=>'a'],['name'=>null],['accent'=>['x']],['help'=>"\xff"],['mark'=>'<G>']] as $i=>$v){try{O::normalise(array_replace($d,$v));$bad=false;}catch(InvalidArgumentException){$bad=true;}ok('reject malformed '.$i,$bad);}
foreach(O::COLOURS as $c)ok('approved '.$c,O::normalise(array_replace($d,['accent'=>$c]))['accent']===$c);
ok('UTF8 length',O::normalise(array_replace($d,['name'=>str_repeat('é',80)]))['name']===str_repeat('é',80));
$row=(object)($d+['version'=>3,'id'=>1,'updated_at'=>'x']);ok('guest allowlist',array_keys(O::branding($row))===['name','mark','accent','welcome']);ok('no staff help to guest',!isset(O::branding($row)['help']));ok('staff version',O::staff($row)['version']===3);ok('null branding defaults',O::branding(null)['name']===$d['name']);
foreach([['admin',true,true],['admin',false,false],['tutor',true,false],['student',true,false],['admin','1',true],['admin','true',false]] as [$role,$enabled,$expected])ok('role '.$role.' '.json_encode($enabled),O::canManage((object)compact('role','enabled'))===$expected);ok('anonymous denied',!O::canManage(null));echo "$n assertions passed\n";
