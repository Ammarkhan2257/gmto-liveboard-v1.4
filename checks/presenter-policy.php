<?php
require $argv[1] ?? __DIR__.'/../BACKEND/app/Support/LiveBoardPresentation.php';
use App\Support\LiveBoardPresentation as P;
$session=['owner'=>1000000000001,'lease'=>'correct','delegated'=>true];$staff=['owner'=>1,'lease'=>'staff','delegated'=>false];
$cases=[
 ['staff may delegate','delegate',true,1,null,null,true],
 ['student cannot delegate','delegate',false,2,$session,'correct',false],
 ['guest cannot self-promote','start',false,1000000000001,null,null,false],
 ['staff may reclaim','start',true,1,$session,null,true],
 ['staff may revoke','revoke',true,1,$session,null,true],
 ['student cannot revoke','revoke',false,1000000000001,$session,'correct',false],
 ['delegated guest updates','update',false,1000000000001,$session,'correct',true],
 ['delegated guest stops','stop',false,1000000000001,$session,'correct',true],
 ['wrong guest denied','update',false,1000000000002,$session,'correct',false],
 ['wrong lease denied','update',false,1000000000001,$session,'wrong',false],
 ['expired session denied','update',false,1000000000001,null,'correct',false],
 ['former presenter denied after handoff','update',false,1000000000001,$staff,'correct',false],
 ['ungranted student denied','update',false,1,$staff,'staff',false],
 ['staff lease valid','update',true,1,$staff,'staff',true],
 ['unknown action denied','unknown',true,1,$staff,'staff',false]
];foreach($cases as [$name,$action,$staffFlag,$id,$old,$lease,$expected]){if(P::canAct($action,$staffFlag,$id,$old,$lease)!==$expected)throw new RuntimeException('FAIL '.$name);echo 'PASS '.$name.PHP_EOL;}
