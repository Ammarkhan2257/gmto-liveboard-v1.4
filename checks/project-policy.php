<?php
require __DIR__.'/../BACKEND/app/Support/LiveBoardAccountPolicy.php';require __DIR__.'/../BACKEND/app/Support/LiveBoardProjectPolicy.php';
use App\Support\LiveBoardProjectPolicy as P;
$n=0;function check($condition,$label){global $n;if(!$condition)throw new RuntimeException($label);echo 'PASS '.(++$n).' '.$label.PHP_EOL;}
foreach(['admin','tutor','student','coordinator'] as $role)foreach([true,false] as $enabled)check(P::permitted((object)compact('role','enabled'))===($role==='admin'&&$enabled),"role $role status ".(int)$enabled);
check(!P::permitted(null),'missing actor');foreach(['archive','restore','duplicate','delete'] as $a)foreach([true,false] as $archived)check(P::actionAllowed($a,$archived)===($archived?$a==='restore':in_array($a,['archive','duplicate'])),"action $a archived ".(int)$archived);
foreach([[20,100,33554432,true],[21,100,1,false],[1,101,1,false],[1,1,33554433,false],[0,0,0,true],[-1,0,0,false]] as [$b,$p,$s,$ok])check(P::fits($b,$p,$s)===$ok,"bounds $b/$p/$s");
check(P::archiveBoard(null),'unarchived board marked');check(!P::archiveBoard('2026-12-01'),'previous archive preserved');foreach([true,1,'1',false,0,'0',null] as $m)check(P::restoreBoard($m)===in_array($m,[true,1,'1'],true),'restore marker '.var_export($m,true));
$x=['id'=>1,'boards'=>[['id'=>2,'closed_at'=>null]],'pages'=>[['id'=>3,'revision'=>4]],'sharing_enabled'=>1];$y=$x;$y['pages'][0]['revision']=5;check(P::snapshot($x)===P::snapshot($x),'stable snapshot');check(P::snapshot($x)!==P::snapshot($y),'revision change detected');$y=$x;$y['sharing_enabled']=0;check(P::snapshot($x)!==P::snapshot($y),'sharing count change detected');echo "$n isolated policy assertions passed\n";
