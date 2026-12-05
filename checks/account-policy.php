<?php
require __DIR__.'/../BACKEND/app/Support/LiveBoardAccountPolicy.php';
use App\Support\LiveBoardAccountPolicy as P;
$n=0;function check($v,$label){global $n;if(!$v)throw new RuntimeException($label);$n++;echo "PASS $label\n";}
function u($id,$role,$enabled,$version=1){return (object)['id'=>$id,'role'=>$role,'enabled'=>$enabled,'lb_session_version'=>$version];}
$a=u(1,'admin',true);$t=u(2,'tutor',true);$d=u(2,'tutor',false,2);$r=u(2,'tutor',true,3);$s=u(3,'student',true);
foreach([true,1,'1'] as $v)check(P::enabled($v),'enabled '.var_export($v,true));
foreach([false,0,'0',null,'false',2] as $v)check(!P::enabled($v),'not enabled '.var_export($v,true));
check(P::sessionAllowed($t,1),'current version');check(P::sessionAllowed($t,'1'),'numeric string version');check(!P::sessionAllowed($t,null),'missing legacy stamp');check(!P::sessionAllowed($t,0),'stale version');check(!P::sessionAllowed($d,2),'disabled with matching stamp');check(!P::sessionAllowed($r,1),'reactivation rejects old session');check(P::sessionAllowed($r,3),'reactivated new session');check(!P::sessionAllowed(null,1),'missing account');check(!P::sessionAllowed($t,'01'),'noncanonical version');check(!P::sessionAllowed($t,true),'boolean version');
check(P::changeAllowed($a,$t),'admin can suspend tutor');check(P::changeAllowed($a,$d),'admin can reactivate tutor');check(!P::changeAllowed($t,$d),'tutor cannot change account');check(!P::changeAllowed($a,$a),'self protected');check(!P::changeAllowed($a,u(4,'admin',true)),'other admin protected');check(!P::changeAllowed($a,$s),'student protected');check(!P::changeAllowed(u(1,'admin',false),$t),'disabled admin denied');check(!P::changeAllowed($a,null),'missing target denied');
check(P::leaseAllowed($t,1,true),'member lease');check(!P::leaseAllowed($t,1,false),'removed membership');check(P::leaseAllowed($a,1,false),'admin lease');check(!P::leaseAllowed($d,2,true),'disabled lease');check(!P::leaseAllowed($r,1,true),'old lease after reactivation');echo "$n checks passed\n";
