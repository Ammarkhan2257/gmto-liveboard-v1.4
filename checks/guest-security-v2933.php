<?php
// Execute against actual release helper with PHP 8.2+; no DB/student records needed.
require __DIR__.'/../BACKEND/app/Support/LiveBoardAccountPolicy.php';
require __DIR__.'/../BACKEND/app/Support/LiveBoardGuestSecurity.php';
require __DIR__.'/../BACKEND/app/Support/LiveBoardTurns.php';
use App\Support\LiveBoardGuestSecurity as P;
use App\Support\LiveBoardTurns as T;
$n=0;
function eq($a,$b){global $n;if($a!==$b)throw new RuntimeException('Assertion '.($n+1).' failed: '.json_encode([$a,$b]));$n++;}
$d=['guest_enabled'=>true,'tutor_invites'=>true,'max_role'=>'editor','invite_hours'=>720,'session_hours'=>4];
eq(P::normalise($d),$d);eq(P::fromRow((object)P::columns($d)),$d);
foreach([true,false] as $enabled)foreach([true,false] as $tutors)foreach(['admin','tutor','student','coordinator','unknown'] as $actor){
 $p=array_replace($d,['guest_enabled'=>$enabled,'tutor_invites'=>$tutors]);eq(P::canConfigure($p,$actor),$enabled&&($actor==='admin'||($actor==='tutor'&&$tutors)));
}
foreach(P::ROLES as $i=>$max)foreach(P::ROLES as $j=>$requested){
 $p=array_replace($d,['max_role'=>$max]);eq(P::permitsRole($p,$requested),$j<=$i);eq(P::capRole($p,$requested),$j<=$i?$requested:$max);
}
foreach(P::ROLES as $max){$p=array_replace($d,['max_role'=>$max]);eq(P::permitsRole($p,'unknown'),false);eq(P::capRole($p,'unknown'),'reader');eq(P::capRole($p,T::effective('reader','approved',999,500,true)),$max==='reader'?'reader':'reviewer');}
foreach([['guest_enabled'=>null],['tutor_invites'=>'true'],['max_role'=>'admin'],['invite_hours'=>0],['invite_hours'=>721],['invite_hours'=>1.5],['invite_hours'=>'1e2'],['session_hours'=>13],['session_hours'=>0],['session_hours'=>[]]] as $patch){
 try{P::normalise(array_replace($d,$patch));$failed=false;}catch(InvalidArgumentException){$failed=true;}eq($failed,true);
}
foreach(array_keys($d) as $key){$p=$d;unset($p[$key]);try{P::normalise($p);$failed=false;}catch(InvalidArgumentException){$failed=true;}eq($failed,true);}
eq(P::normalise(array_replace($d,['guest_enabled'=>'0','tutor_invites'=>'1','invite_hours'=>'1','session_hours'=>'12'])),['guest_enabled'=>false,'tutor_invites'=>true,'max_role'=>'editor','invite_hours'=>1,'session_hours'=>12]);
echo "$n/$n isolated guest security policy assertions passed\n";
