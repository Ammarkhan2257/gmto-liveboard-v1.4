<?php
require __DIR__.'/../BACKEND/app/Support/LiveBoardParticipantView.php';
use App\Support\LiveBoardParticipantView as V;
function check($name,$v){if(!$v)throw new RuntimeException($name);echo "PASS $name\n";}
$valid=['page'=>1,'bounds'=>[0,-20,400,300],'zoom'=>1.5,'cursor'=>['x'=>3,'y'=>4]];
check('valid viewport and cursor',V::normalize($valid)===$valid);
foreach(['invalid page'=>['page'=>0],'inverted bounds'=>['bounds'=>[100,100,0,0]],'unbounded coordinates'=>['bounds'=>[0,0,1e9,100]],'invalid zoom'=>['zoom'=>0],'string coordinate'=>['bounds'=>['0',0,400,300]],'nonfinite'=>['bounds'=>[0,0,INF,300]],'invalid shape'=>['bounds'=>[0,0,400]]] as $name=>$bad)check($name,V::normalize(array_replace($valid,$bad))===null);
check('invalid cursor discarded',!isset(V::normalize(array_replace($valid,['cursor'=>['x'=>INF,'y'=>0]]))['cursor']));
